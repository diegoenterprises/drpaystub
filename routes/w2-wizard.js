const express = require("express");
const router = express.Router();
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const AdmZip = require("adm-zip");

const W2Record = require("../models/W2Record");
const { createTaxProductGate } = require("../middlewares/taxCertificationContainment");
const { validateW2 } = require("../services/w2/validation");
const { buildFillData, renderW2 } = require("../services/w2/form");
const { TAX_YEAR, SOCIAL_SECURITY } = require("../services/w2/rules-2026");

// Reviewed routes only (see middlewares/taxCertificationContainment.js).
// The 2026 paper Form W-2 is open; the EFW2 e-file export stays closed.
router.use(createTaxProductGate("w2Wizard"));

// ─── Stripe Setup ────────────────────────────────────────────────────────────
const { STRIPE_LIVE_KEY, STRIPE_TEST_KEY, STRIPE_MODE } = process.env;
const stripeKey = STRIPE_MODE === "dev" ? STRIPE_TEST_KEY : STRIPE_LIVE_KEY;
const stripe = require("stripe")(stripeKey);

function optionalUserId(req) {
  try {
    const token = (req.headers.authorization || "").split(" ")[1];
    if (!token) return null;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded?.payload?.user || null;
  } catch {
    return null;
  }
}

// ─── Storage ─────────────────────────────────────────────────────────────────
// A W-2 carries a full Social Security number, so its files are kept outside
// the public folder and released only through /file/:token to the request
// that paid for them.
const W2_DIRECTORY = path.resolve(process.env.W2_FILE_DIR || path.join(__dirname, "..", "storage", "w2"));
const PREVIEW_LIFETIME_MS = 10 * 60 * 1000;
const PRICE_CENTS = 2000; // $20.00 per W-2, set here and never by the browser

function randomToken() {
  return crypto.randomBytes(16).toString("hex");
}

function writeW2File(name, bytes) {
  fs.mkdirSync(W2_DIRECTORY, { recursive: true });
  fs.writeFileSync(path.join(W2_DIRECTORY, name), bytes, { mode: 0o600 });
}

async function findDraft(w2Id) {
  if (!w2Id || !mongoose.Types.ObjectId.isValid(String(w2Id))) return null;
  return W2Record.findById(w2Id);
}

async function isAdminUser(userId) {
  if (!userId) return false;
  try {
    const { User } = require("../models/user");
    const user = await User.findById(userId).select("role").lean();
    return Boolean(user && user.role === "admin");
  } catch (_) {
    return false;
  }
}

function couponMatches(code) {
  const expected = process.env.W2_COUPON_CODE || process.env.PAYSTUB_COUPON_CODE || "";
  if (!expected || typeof code !== "string") return false;
  const a = crypto.createHash("sha256").update(code.trim()).digest();
  const b = crypto.createHash("sha256").update(expected.trim()).digest();
  return crypto.timingSafeEqual(a, b);
}

async function verifyEntitlement(record, userId) {
  if (record.paymentStatus === "success") return { ok: true, via: record.paidVia || "paid" };
  if (record.freeAccess && record.freeAccess.granted === true) return { ok: true, via: record.freeAccess.reason || "free" };
  if (await isAdminUser(userId)) return { ok: true, via: "admin" };
  if (record.paymentIntentId) {
    const intent = await stripe.paymentIntents.retrieve(record.paymentIntentId);
    const paid =
      intent &&
      intent.status === "succeeded" &&
      Number(intent.amount_received || 0) >= PRICE_CENTS &&
      intent.metadata &&
      intent.metadata.w2Id === String(record._id);
    if (paid) return { ok: true, via: "stripe" };
  }
  return { ok: false };
}

function problem(res, status, message, extra) {
  return res.status(status).json({ success: false, message, ...(extra || {}) });
}

// ─── Preview: validate, store the draft, render a watermarked copy ──────────
router.post("/preview", async (req, res) => {
  try {
    const data = req.body && typeof req.body === "object" ? req.body : {};
    const { errors, warnings, normalized } = validateW2(data);
    if (errors.length) return problem(res, 400, errors[0], { errors, warnings });

    const userId = optionalUserId(req);
    const fields = {
      employerName: data.employerName,
      employerEIN: normalized.employerEIN,
      employeeFirstName: data.employeeFirstName,
      employeeLastName: data.employeeLastName,
      employeeSSN: normalized.employeeSSN,
      taxYear: String(TAX_YEAR),
      box1: normalized.box1,
      box2: normalized.box2,
      state1: normalized.state1,
      formData: { ...data, ...normalized },
    };

    // Re-previewing an unpaid draft updates it; a paid record is never changed.
    let record = await findDraft(data.w2Id);
    if (record && record.paymentStatus === "draft") {
      Object.assign(record, fields);
      if (userId) record.userId = userId;
      await record.save();
    } else {
      record = await W2Record.create({ ...fields, userId: userId || undefined, paymentStatus: "draft" });
    }

    const bytes = await renderW2(buildFillData(data, normalized), { preview: true });
    const previewName = `w2-preview-${randomToken()}.pdf`;
    writeW2File(previewName, bytes);
    record.previewFile = previewName;
    await record.save();
    setTimeout(() => {
      fs.rm(path.join(W2_DIRECTORY, previewName), { force: true }, () => {});
    }, PREVIEW_LIFETIME_MS).unref();

    return res.json({
      success: true,
      w2Id: String(record._id),
      previewFile: `api/w2-wizard/file/${previewName}`,
      warnings,
      amount: PRICE_CENTS / 100,
    });
  } catch (err) {
    console.error("[W2 Wizard] Preview error:", err);
    return problem(res, 500, "The W-2 preview could not be prepared. Please try again.");
  }
});

// ─── Payment intent (server-priced, tied to the stored draft) ────────────────
router.get("/payment-intent", async (req, res) => {
  try {
    const record = await findDraft(req.query.w2Id);
    if (!record) return problem(res, 404, "W-2 request not found. Please preview the W-2 first.", { secret: null });
    if (record.paymentStatus === "success" || (record.freeAccess && record.freeAccess.granted)) {
      return res.json({ secret: null, free: true, amount: 0 });
    }
    if (record.paymentIntentId) {
      const existing = await stripe.paymentIntents.retrieve(record.paymentIntentId);
      const reusable = ["requires_payment_method", "requires_confirmation", "requires_action"];
      if (existing && existing.amount === PRICE_CENTS && reusable.includes(existing.status)) {
        return res.json({ secret: existing.client_secret, free: false, amount: PRICE_CENTS / 100 });
      }
    }
    const intent = await stripe.paymentIntents.create({
      amount: PRICE_CENTS,
      currency: "usd",
      payment_method_types: ["card"],
      statement_descriptor_suffix: "Saurellius W2",
      metadata: { w2Id: String(record._id), product: "w2-2026" },
    });
    record.paymentIntentId = intent.id;
    await record.save();
    return res.json({ secret: intent.client_secret, free: false, amount: PRICE_CENTS / 100 });
  } catch (err) {
    console.error("[W2 Wizard] Payment intent error:", err.message);
    return problem(res, 500, "Payment service temporarily unavailable. Please try again.", { secret: null });
  }
});

// ─── Promo code (checked on the server only) ────────────────────────────────
router.post("/redeem-coupon", async (req, res) => {
  const record = await findDraft(req.body && req.body.w2Id);
  if (!record) return problem(res, 404, "W-2 request not found.");
  if (!couponMatches(req.body && req.body.code)) return res.status(403).json({ free: false, message: "That code is not valid." });
  record.freeAccess = { granted: true, reason: "coupon", at: new Date() };
  await record.save();
  return res.json({ free: true });
});

// ─── Generate the final W-2 (only after payment) ────────────────────────────
router.post("/generate", async (req, res) => {
  try {
    const record = await findDraft(req.body && req.body.w2Id);
    if (!record) return problem(res, 404, "W-2 request not found.");
    const userId = optionalUserId(req);
    const entitlement = await verifyEntitlement(record, userId);
    if (!entitlement.ok) return problem(res, 402, "Payment has not been completed for this W-2.", { code: "PAYMENT_REQUIRED" });

    // Always rendered from the stored, validated request, never from the browser.
    const stored = record.formData || {};
    const { errors, normalized } = validateW2(stored);
    if (errors.length) return problem(res, 400, errors[0], { errors });
    const bytes = await renderW2(buildFillData(stored, normalized), { preview: false });

    const token = randomToken();
    const pdfName = `w2-${TAX_YEAR}-${token}.pdf`;
    const zipName = `w2-${TAX_YEAR}-${token}.zip`;
    const lastName = String(stored.employeeLastName || "employee").replace(/[^a-zA-Z0-9]/g, "") || "employee";
    writeW2File(pdfName, bytes);
    const zip = new AdmZip();
    zip.addFile(`W-2_${TAX_YEAR}_${lastName}.pdf`, Buffer.from(bytes));
    writeW2File(zipName, zip.toBuffer());

    record.paymentStatus = "success";
    record.paidVia = entitlement.via;
    record.pdfFile = pdfName;
    record.zipFile = zipName;
    record.filename = `W-2_${TAX_YEAR}_${lastName}.pdf`;
    if (userId && !record.userId) record.userId = userId;
    await record.save();

    return res.json({
      success: true,
      zipFile: `api/w2-wizard/file/${zipName}`,
      pdfFile: `api/w2-wizard/file/${pdfName}`,
      filename: record.filename,
    });
  } catch (err) {
    console.error("[W2 Wizard] Generate error:", err);
    return problem(res, 500, "The W-2 could not be created. If you were charged, please contact support.");
  }
});

// ─── Files: previews, and final files of a paid request ─────────────────────
const FILE_NAME = /^w2-(?:preview-[0-9a-f]{32}\.pdf|\d{4}-[0-9a-f]{32}\.(?:pdf|zip))$/;

router.get("/file/:name", async (req, res) => {
  const name = String(req.params.name || "");
  if (!FILE_NAME.test(name)) return res.status(404).end();
  const record = await W2Record.findOne(
    name.startsWith("w2-preview-") ? { previewFile: name } : { $or: [{ pdfFile: name }, { zipFile: name }] }
  ).lean();
  if (!record) return res.status(404).end();
  if (!name.startsWith("w2-preview-") && record.paymentStatus !== "success") return res.status(404).end();
  const filePath = path.join(W2_DIRECTORY, name);
  if (!fs.existsSync(filePath)) return res.status(404).end();
  res.set("Cache-Control", "no-store");
  res.set("X-Content-Type-Options", "nosniff");
  if (name.endsWith(".zip")) {
    return res.download(filePath, `W-2_${TAX_YEAR}_${String(record.employeeLastName || "employee").replace(/[^a-zA-Z0-9]/g, "")}.zip`);
  }
  res.type("application/pdf");
  return res.sendFile(filePath);
});

// ─── EFW2 E-File Download ────────────────────────────────────────────────────
// Generates an EFW2-format text file (SSA specification) from a saved W-2 record.
// User can upload this file to SSA's Business Services Online (BSO) portal.

function pad(str, len, char = " ", right = false) {
  const s = String(str || "").substring(0, len);
  return right ? s.padEnd(len, char) : s.padStart(len, char);
}
function rpad(str, len) { return pad(str, len, " ", true); }
function lpad(str, len, char = "0") { return pad(str, len, char, false); }
function moneyField(val, len) {
  const cents = Math.round(parseFloat(val || 0) * 100);
  return lpad(String(cents), len, "0");
}
function cleanSSN(ssn) { return (ssn || "").replace(/\D/g, "").substring(0, 9).padEnd(9, "0"); }
function cleanEIN(ein) { return (ein || "").replace(/\D/g, "").substring(0, 9).padEnd(9, "0"); }

function buildEFW2(record, submitterInfo) {
  const d = record.formData || record;
  const taxYear = (d.taxYear || record.taxYear || new Date().getFullYear()).toString().substring(0, 4);
  const lines = [];

  // ─── RA Record: Submitter ───
  let ra = "RA";
  ra += cleanEIN(submitterInfo.ein || d.employerEIN);             // 3-11: Submitter EIN
  ra += rpad("", 8);                                               // 12-19: User ID (blank if not assigned)
  ra += rpad("", 4);                                               // 20-23: Software vendor code
  ra += rpad("", 5);                                               // 24-28: Blanks
  ra += "0";                                                       // 29: Resub indicator (0=original)
  ra += rpad("", 6);                                               // 30-35: Resub WFID
  ra += rpad("", 2);                                               // 36-37: Software code
  ra += rpad(submitterInfo.name || d.employerName, 57);            // 38-94: Submitter name
  ra += rpad(submitterInfo.address || d.employerAddress1 || "", 22); // 95-116: Street address
  ra += rpad(submitterInfo.city || d.employerCity || "", 22);      // 117-138: City
  ra += rpad(submitterInfo.state || d.employerState || "", 2);     // 139-140: State
  ra += rpad(submitterInfo.zip || d.employerZip || "", 5);         // 141-145: ZIP
  ra += rpad("", 4);                                               // 146-149: ZIP ext
  ra += rpad("", 23);                                              // 150-172: Blanks
  ra += rpad(submitterInfo.name || d.employerName, 57);            // 173-229: Contact name
  ra += rpad(submitterInfo.phone || "", 15);                       // 230-244: Contact phone
  ra += rpad(submitterInfo.phoneExt || "", 5);                     // 245-249: Phone ext
  ra += rpad("", 3);                                               // 250-252: Blanks
  ra += rpad(submitterInfo.email || "", 40);                       // 253-292: Contact email
  ra += rpad("", 3);                                               // 293-295: Blanks
  ra += rpad("", 10);                                              // 296-305: Contact fax
  ra += rpad("", 1);                                               // 306: Blanks
  ra += "L";                                                       // 307: Preparer code (L=self-prepared)
  ra += rpad("", 205);                                             // 308-512: Blanks
  lines.push(ra);

  // ─── RE Record: Employer ───
  let re = "RE";
  re += taxYear;                                                   // 3-6: Tax year
  re += " ";                                                       // 7: Agent indicator
  re += cleanEIN(d.employerEIN);                                   // 8-16: Employer EIN
  re += rpad("", 9);                                               // 17-25: Agent EIN
  re += " ";                                                       // 26: Terminating business
  re += rpad("", 4);                                               // 27-30: Establishment number
  re += rpad("", 9);                                               // 31-39: Other EIN
  re += rpad(d.employerName || "", 57);                            // 40-96: Employer name
  re += rpad("", 57);                                              // 97-153: Location address
  re += rpad(d.employerAddress1 || "", 22);                        // 154-175: Delivery address
  re += rpad(d.employerCity || "", 22);                            // 176-197: City
  re += rpad(d.employerState || "", 2);                            // 198-199: State
  re += rpad(d.employerZip || "", 5);                              // 200-204: ZIP
  re += rpad("", 4);                                               // 205-208: ZIP ext
  re += rpad("K", 1);                                              // 209: Kind of employer (K=none apply)
  re += rpad("", 4);                                               // 210-213: Blanks
  re += rpad("", 9);                                               // 214-222: Foreign zip/postal
  re += rpad("", 2);                                               // 223-224: Country code
  re += rpad("", 1);                                               // 225: Employment code (R=regular)
  re += "0";                                                       // 226: Tax jurisdiction (0=all)
  re += " ";                                                       // 227: Third party sick pay
  re += rpad("", 285);                                             // 228-512: Blanks
  lines.push(re);

  // ─── RW Record: Employee Wage ───
  let rw = "RW";
  rw += cleanSSN(d.employeeSSN);                                   // 3-11: SSN
  rw += rpad(d.employeeFirstName || "", 15);                       // 12-26: First name
  rw += rpad("", 15);                                              // 27-41: Middle name
  rw += rpad(d.employeeLastName || "", 20);                        // 42-61: Last name
  rw += rpad(d.employeeSuffix || "", 4);                           // 62-65: Suffix
  rw += rpad(d.employeeAddress1 || "", 22);                        // 66-87: Location address
  rw += rpad(d.employeeAddress1 || "", 22);                        // 88-109: Delivery address
  rw += rpad(d.employeeCity || "", 22);                            // 110-131: City
  rw += rpad(d.employeeState || "", 2);                            // 132-133: State
  rw += rpad(d.employeeZip || "", 5);                              // 134-138: ZIP
  rw += rpad("", 4);                                               // 139-142: ZIP ext
  rw += rpad("", 5);                                               // 143-147: Blanks
  rw += rpad("", 23);                                              // 148-170: Foreign state/province, zip, country
  rw += moneyField(d.box1, 11);                                   // 171-181: Wages (Box 1)
  rw += moneyField(d.box2, 11);                                   // 182-192: Federal tax (Box 2)
  rw += moneyField(d.box3, 11);                                   // 193-203: SS wages (Box 3)
  rw += moneyField(d.box4, 11);                                   // 204-214: SS tax (Box 4)
  rw += moneyField(d.box5, 11);                                   // 215-225: Medicare wages (Box 5)
  rw += moneyField(d.box6, 11);                                   // 226-236: Medicare tax (Box 6)
  rw += moneyField(d.box7, 11);                                   // 237-247: SS tips (Box 7)
  rw += moneyField(0, 11);                                        // 248-258: Advance EIC
  rw += moneyField(d.box10, 11);                                  // 259-269: Dependent care (Box 10)
  rw += moneyField(0, 11);                                        // 270-280: Deferred comp 401k
  rw += moneyField(0, 11);                                        // 281-291: Deferred comp 403b
  rw += moneyField(0, 11);                                        // 292-302: Deferred comp 408k
  rw += moneyField(0, 11);                                        // 303-313: Deferred comp 457b
  rw += moneyField(0, 11);                                        // 314-324: Deferred comp 501c
  rw += rpad("", 1);                                               // 325: Blank
  rw += moneyField(d.box11, 11);                                  // 326-336: Nonqualified plans (Box 11)
  rw += moneyField(0, 11);                                        // 337-347: HSA
  rw += moneyField(0, 11);                                        // 348-358: Non-qual 457
  rw += moneyField(0, 11);                                        // 359-369: Non-qual NOT 457
  rw += moneyField(0, 11);                                        // 370-380: Nontaxable combat pay
  rw += rpad("", 12);                                              // 381-392: Blanks
  rw += moneyField(0, 11);                                        // 393-403: Roth 401k
  rw += moneyField(0, 11);                                        // 404-414: Roth 403b
  rw += moneyField(d.box8, 11);                                   // 415-425: Allocated tips (Box 8)
  rw += rpad("", 1);                                               // 426: Blank
  // Box 13 checkboxes
  rw += d.statutoryEmployee ? "1" : "0";                           // 427: Statutory employee
  rw += "0";                                                       // 428: Deceased (not tracked)
  rw += "0";                                                       // 429: Pension plan (not tracked)
  rw += "0";                                                       // 430: Legal rep (not tracked)
  rw += d.retirementPlan ? "1" : "0";                              // 431: Retirement plan
  rw += d.thirdPartySickPay ? "1" : "0";                           // 432: Third party sick pay
  rw += rpad("", 80);                                              // 433-512: Blanks
  lines.push(rw);

  // ─── RS Record: State Wage (if state data present) ───
  if (d.state1) {
    let rs = "RS";
    rs += rpad(d.state1 || "", 2);                                  // 3-4: State code (alpha)
    rs += rpad("", 2);                                              // 5-6: Tax entity code
    rs += cleanSSN(d.employeeSSN);                                  // 7-15: SSN
    rs += rpad(d.employeeFirstName || "", 15);                      // 16-30: First name
    rs += rpad("", 15);                                             // 31-45: Middle name
    rs += rpad(d.employeeLastName || "", 20);                       // 46-65: Last name
    rs += rpad(d.employeeSuffix || "", 4);                          // 66-69: Suffix
    rs += rpad(d.employeeAddress1 || "", 22);                       // 70-91: Location address
    rs += rpad(d.employeeAddress1 || "", 22);                       // 92-113: Delivery address
    rs += rpad(d.employeeCity || "", 22);                           // 114-135: City
    rs += rpad(d.employeeState || "", 2);                           // 136-137: State
    rs += rpad(d.employeeZip || "", 5);                             // 138-142: ZIP
    rs += rpad("", 4);                                              // 143-146: ZIP ext
    rs += rpad("", 5);                                              // 147-151: Blanks
    rs += rpad("", 23);                                             // 152-174: Foreign data
    rs += rpad("", 2);                                              // 175-176: Optional code
    rs += rpad("", 6);                                              // 177-182: Reporting period
    rs += moneyField(d.stateWages1, 11);                           // 183-193: State wages
    rs += moneyField(d.stateTax1, 11);                             // 194-204: State tax
    rs += rpad("", 10);                                             // 205-214: Other state data
    rs += rpad("", 1);                                              // 215: Tax type code
    rs += moneyField(d.localWages1, 11);                           // 216-226: Local wages
    rs += moneyField(d.localTax1, 11);                             // 227-237: Local tax
    rs += rpad(d.employerStateId1 || "", 20);                       // 238-257: State control number
    rs += rpad("", 255);                                            // 258-512: Blanks
    lines.push(rs);
  }

  // ─── RT Record: Total (one employee) ───
  let rt = "RT";
  rt += lpad("1", 7, "0");                                        // 3-9: Number of RW records
  rt += moneyField(d.box1, 15);                                   // 10-24: Total wages
  rt += moneyField(d.box2, 15);                                   // 25-39: Total fed tax
  rt += moneyField(d.box3, 15);                                   // 40-54: Total SS wages
  rt += moneyField(d.box4, 15);                                   // 55-69: Total SS tax
  rt += moneyField(d.box5, 15);                                   // 70-84: Total Medicare wages
  rt += moneyField(d.box6, 15);                                   // 85-99: Total Medicare tax
  rt += moneyField(d.box7, 15);                                   // 100-114: Total SS tips
  rt += moneyField(0, 15);                                        // 115-129: Advance EIC
  rt += moneyField(d.box10, 15);                                  // 130-144: Dependent care
  rt += moneyField(0, 15);                                        // 145-159: 401k
  rt += moneyField(0, 15);                                        // 160-174: 403b
  rt += moneyField(0, 15);                                        // 175-189: 408k
  rt += moneyField(0, 15);                                        // 190-204: 457b
  rt += moneyField(0, 15);                                        // 205-219: 501c
  rt += rpad("", 15);                                              // 220-234: Blanks
  rt += moneyField(d.box11, 15);                                  // 235-249: Nonqualified
  rt += moneyField(0, 15);                                        // 250-264: HSA
  rt += moneyField(0, 15);                                        // 265-279: Non-qual 457
  rt += moneyField(0, 15);                                        // 280-294: Non-qual NOT 457
  rt += moneyField(0, 15);                                        // 295-309: Combat pay
  rt += rpad("", 15);                                              // 310-324: Blanks
  rt += moneyField(0, 15);                                        // 325-339: Roth 401k
  rt += moneyField(0, 15);                                        // 340-354: Roth 403b
  rt += rpad("", 158);                                             // 355-512: Blanks
  lines.push(rt);

  // ─── RU Record: State Total (if state data present) ───
  if (d.state1) {
    let ru = "RU";
    ru += lpad("1", 7, "0");                                       // 3-9: Number of RS records
    ru += rpad("", 15);                                             // 10-24: Blanks
    ru += rpad("", 15);                                             // 25-39: Blanks
    ru += rpad("", 15);                                             // 40-54: Blanks
    ru += rpad("", 15);                                             // 55-69: Blanks
    ru += moneyField(d.stateWages1, 15);                           // 70-84: Total state wages
    ru += moneyField(d.stateTax1, 15);                             // 85-99: Total state tax
    ru += rpad("", 413);                                            // 100-512: Blanks
    lines.push(ru);
  }

  // ─── RF Record: Final ───
  let rf = "RF";
  rf += lpad("1", 9, "0");                                        // 3-11: Number of RW records total
  rf += rpad("", 501);                                             // 12-512: Blanks
  lines.push(rf);

  return lines.join("\r\n") + "\r\n";
}

router.get("/efile/:id", async (req, res) => {
  try {
    // Support token via query param (for window.open) or Authorization header
    let userId = optionalUserId(req);
    if (!userId && req.query.token) {
      try {
        const decoded = jwt.verify(req.query.token, process.env.JWT_SECRET);
        userId = decoded?.payload?.user || null;
      } catch (_) {}
    }
    if (!userId) return res.status(401).json({ error: "Not authenticated" });

    const record = await W2Record.findOne({ _id: req.params.id, userId }).lean();
    if (!record) return res.status(404).json({ error: "W-2 record not found" });

    const d = record.formData || record;
    const submitterInfo = {
      ein: d.employerEIN || record.employerEIN,
      name: d.employerName || record.employerName,
      address: d.employerAddress1 || "",
      city: d.employerCity || "",
      state: d.employerState || "",
      zip: d.employerZip || "",
      phone: "",
      email: "",
    };

    const efw2Content = buildEFW2(record, submitterInfo);
    const safeName = (record.employeeLastName || "W2").replace(/[^a-zA-Z0-9]/g, "");
    const filename = `W2_EFILE_${safeName}_${record.taxYear || "2025"}.txt`;

    res.setHeader("Content-Type", "text/plain");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    return res.send(efw2Content);
  } catch (err) {
    console.error("[W2 Wizard] E-file error:", err);
    return res.status(500).json({ error: err.message });
  }
});

// ─── Pre-fill W-2 from Paystub History ───────────────────────────────────────
// Uses the same engine as the pay stubs: for each employer and employee, the
// year-to-date figures on the last paid stub dated in the tax year.
router.get("/prefill-from-paystubs", async (req, res) => {
  try {
    const userId = optionalUserId(req);
    if (!userId) return res.status(401).json({ error: "Not authenticated" });

    const Paystub = require("../models/Paystub");
    const { buildPaystubSeries } = require("../services/paystub.service");
    const STATE_TAX = require("../config/state-tax.json");
    const taxYear = String(req.query.year || TAX_YEAR);

    const stubs = await Paystub.find({
      "params.userId": userId.toString(),
      "params.paymentStatus": "success",
    }).lean();

    // Latest paid stub in the tax year, per employer and employee.
    const latest = new Map();
    for (const stub of stubs) {
      const p = stub.params || {};
      if (String(p.worker_type || "").toLowerCase() === "contractor") continue; // contractors get a 1099, not a W-2
      let series;
      try {
        series = buildPaystubSeries(p);
      } catch (_) {
        continue;
      }
      const key = `${String(p.company_name || "").trim().toLowerCase()}|||${String(p.employee_name || "").trim().toLowerCase()}`;
      series.forEach((out) => {
        const summary = out.tax_summary;
        if (!summary || summary.paymentDate.slice(0, 4) !== taxYear) return;
        const current = latest.get(key);
        if (!current || summary.paymentDate > current.summary.paymentDate) latest.set(key, { params: p, summary, out });
      });
    }

    const money = (cents) => (cents / 100).toFixed(2);
    const profiles = [];
    for (const [key, { params: p, summary, out }] of latest) {
      const ytd = summary.ytd;
      const stateCode = (STATE_TAX[p.employee_state] && STATE_TAX[p.employee_state].stateCode) || "";
      const nameParts = String(p.employee_name || "").trim().split(/\s+/);
      const ssWages = Math.min(ytd.grossCents, SOCIAL_SECURITY.wageBase * 100);
      profiles.push({
        profileKey: key,
        employerEIN: String(p.company_ein || "").replace(/-/g, ""),
        employerName: p.company_name || "",
        employerAddress1: [p.company_address, p.company_address_2].filter(Boolean).join(" "),
        employerCity: p.company_city || "",
        employerState: stateCode,
        employerZip: p.companyZipCode || "",
        // The stub shows only the last four digits; the full number must be entered.
        employeeSSN: "",
        employeeFirstName: nameParts.slice(0, -1).join(" ") || nameParts[0] || "",
        employeeLastName: nameParts.length > 1 ? nameParts[nameParts.length - 1] : "",
        employeeAddress1: [p.employee_address, p.employee_address_2].filter(Boolean).join(" "),
        employeeCity: p.employee_city || "",
        employeeState: stateCode,
        employeeZip: p.employeeZipCode || "",
        box1: money(ytd.grossCents),
        box2: money(ytd.federalIncomeTaxCents),
        box3: money(ssWages),
        box4: money(ytd.socialSecurityCents),
        box5: money(ytd.grossCents),
        box6: money(ytd.medicareCents),
        state1: stateCode,
        stateWages1: ytd.stateIncomeTaxCents > 0 ? money(ytd.grossCents) : "",
        stateTax1: ytd.stateIncomeTaxCents > 0 ? money(ytd.stateIncomeTaxCents) : "",
        taxYear,
        throughPaymentDate: summary.paymentDate,
        payFrequency: p.pay_frequency || "",
        totalGross: out.ytd_gross,
        assumptions: [
          `Year-to-date figures as of the stub paid ${summary.paymentDate}. Pay after that date is not included.`,
          "Deductions entered on the stubs are treated as after-tax; pre-tax deductions (for example 401(k), section 125) would lower boxes 1, 3, 5 and 16 and belong in box 12 or 14a.",
          "Pay periods before the first stub you bought are counted as regular pay at the same rate.",
        ],
      });
    }
    profiles.sort((a, b) => (a.throughPaymentDate < b.throughPaymentDate ? 1 : -1));
    return res.json({ profiles });
  } catch (err) {
    console.error("[W2 Prefill] Error:", err);
    return res.status(500).json({ error: "Pay stub history could not be read." });
  }
});

// ─── Get user's W-2 records ──────────────────────────────────────────────────
router.get("/my-w2s", async (req, res) => {
  try {
    const userId = optionalUserId(req);
    if (!userId) return res.status(401).json({ error: "Not authenticated" });
    const records = await W2Record.find({ userId, paymentStatus: "success" })
      .select("-formData -employeeSSN")
      .sort({ createdAt: -1 })
      .lean();
    return res.json(
      records.map((record) => ({
        ...record,
        zipFile: record.zipFile ? `api/w2-wizard/file/${record.zipFile}` : null,
        pdfFile: record.pdfFile ? `api/w2-wizard/file/${record.pdfFile}` : null,
      }))
    );
  } catch (err) {
    console.error("[W2 Wizard] my-w2s error:", err.message);
    return res.status(500).json({ error: "W-2 history could not be read." });
  }
});

module.exports = router;
