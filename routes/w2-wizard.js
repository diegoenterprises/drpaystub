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
const subscriptionEntitlement = require("../services/subscription-entitlement");
const disputeEvidence = require("../services/dispute-evidence");

// Reviewed routes only (see middlewares/taxCertificationContainment.js).
// The 2026 paper Form W-2 and the 2026 EFW2 e-file (POST /efile) are open.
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
  const a = crypto.createHash("sha256").update(code.trim().toUpperCase()).digest();
  const b = crypto.createHash("sha256").update(expected.trim().toUpperCase()).digest();
  return crypto.timingSafeEqual(a, b);
}

async function verifyEntitlement(record, userId, { consume = false } = {}) {
  if (record.paymentStatus === "success") return { ok: true, via: record.paidVia || "paid" };
  if (record.freeAccess && record.freeAccess.granted === true) return { ok: true, via: record.freeAccess.reason || "free" };
  if (record.subscriptionUse) return { ok: true, via: "subscription" };
  if (await isAdminUser(userId)) return { ok: true, via: "admin" };

  // A subscriber's own W-2 is covered by the plan (Professional: 2 a month, Unlimited),
  // counted once when the final W-2 is first produced.
  const owner = record.userId ? String(record.userId) : null;
  if (userId && (!owner || owner === String(userId))) {
    const { User } = require("../models/user");
    if (consume) {
      const used = await subscriptionEntitlement.consume(User, userId, "w2s", 1);
      if (used.ok) {
        record.subscriptionUse = { userId: String(userId), plan: used.plan, at: new Date() };
        if (!owner) record.userId = userId;
        await record.save();
        return { ok: true, via: "subscription" };
      }
    } else {
      const user = await User.findById(userId).select("subscription monthlyUsage").lean();
      if (subscriptionEntitlement.coverage(user, "w2s", 1).ok) return { ok: true, via: "subscription" };
    }
  }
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
      // Dispute evidence: the terms are accepted at the start of the wizard.
      record = await W2Record.create({ ...fields, userId: userId || undefined, paymentStatus: "draft", evidence: { terms: disputeEvidence.requestFacts(req) } });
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
    const covered = await verifyEntitlement(record, optionalUserId(req));
    if (covered.ok) return res.json({ secret: null, free: true, via: covered.via, amount: 0 });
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
      // Chargeback protection: request 3D Secure on every card payment.
      payment_method_options: disputeEvidence.CARD_PAYMENT_OPTIONS,
      description: "Form W-2 (2026), payroll document software",
      metadata: { w2Id: String(record._id), product: "w2-2026" },
    });
    record.paymentIntentId = intent.id;
    record.evidence = { ...(record.evidence || {}), checkout: disputeEvidence.requestFacts(req) };
    await record.save();
    return res.json({ secret: intent.client_secret, free: false, amount: PRICE_CENTS / 100 });
  } catch (err) {
    console.error("[W2 Wizard] Payment intent error:", err.message);
    return problem(res, 500, "Payment service temporarily unavailable. Please try again.", { secret: null });
  }
});

// ─── Promo code (checked on the server only) ────────────────────────────────
router.post("/redeem-coupon", async (req, res) => {
  try {
    const record = await findDraft(req.body && req.body.w2Id);
    if (!record) return problem(res, 404, "W-2 request not found.");
    if (!couponMatches(req.body && req.body.code)) return res.status(403).json({ free: false, message: "That code is not valid." });
    record.freeAccess = { granted: true, reason: "coupon", at: new Date() };
    await record.save();
    return res.json({ free: true });
  } catch (err) {
    console.error("[W2 Wizard] Coupon error:", err.message);
    return res.status(500).json({ free: false, message: "The code could not be checked. Please try again." });
  }
});

// Renders the final W-2 from the stored, validated request (never from the
// browser), writes the PDF and ZIP and marks the record paid. Used by /generate
// and by the Stripe webhook when a payment succeeds after the browser closed.
async function produceFinalW2(record, via, userId) {
  const stored = record.formData || {};
  const { errors, normalized } = validateW2(stored);
  if (errors.length) return { ok: false, errors };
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
  record.paidVia = via;
  record.pdfFile = pdfName;
  record.zipFile = zipName;
  record.filename = `W-2_${TAX_YEAR}_${lastName}.pdf`;
  if (userId && !record.userId) record.userId = userId;
  await record.save();
  return { ok: true, pdfName, zipName };
}

/**
 * Stripe webhook entry: a W-2 payment succeeded. Produces the W-2 if it was not
 * produced yet, so it appears in My W-2s even when the buyer closed the page.
 */
async function finalizePaidW2(intent) {
  const id = intent && intent.metadata && intent.metadata.w2Id;
  if (!id || !mongoose.Types.ObjectId.isValid(String(id))) return { handled: false };
  const record = await W2Record.findById(id);
  if (!record) return { handled: false };
  if (record.paymentStatus === "success") return { handled: true, already: true };
  if (record.paymentIntentId !== intent.id || Number(intent.amount_received || 0) < PRICE_CENTS) {
    return { handled: false, reason: "intent does not match the W-2" };
  }
  const made = await produceFinalW2(record, "stripe", null);
  return { handled: made.ok, errors: made.errors };
}

// ─── Generate the final W-2 (only after payment) ────────────────────────────
router.post("/generate", async (req, res) => {
  try {
    const record = await findDraft(req.body && req.body.w2Id);
    if (!record) return problem(res, 404, "W-2 request not found.");
    const userId = optionalUserId(req);
    // Already produced: hand back the same files instead of making new ones.
    if (record.paymentStatus === "success" && record.pdfFile && record.zipFile && fs.existsSync(path.join(W2_DIRECTORY, record.zipFile))) {
      return res.json({
        success: true,
        zipFile: `api/w2-wizard/file/${record.zipFile}`,
        pdfFile: `api/w2-wizard/file/${record.pdfFile}`,
        filename: record.filename,
      });
    }
    const entitlement = await verifyEntitlement(record, userId, { consume: true });
    if (!entitlement.ok) return problem(res, 402, "Payment has not been completed for this W-2.", { code: "PAYMENT_REQUIRED" });

    record.evidence = disputeEvidence.withDownload(record.evidence, req, "Form W-2 produced");
    const made = await produceFinalW2(record, entitlement.via, userId);
    if (!made.ok) return problem(res, 400, made.errors[0], { errors: made.errors });
    const { zipName, pdfName } = made;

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
  try {
    return await sendW2File(req, res);
  } catch (err) {
    console.error("[W2 Wizard] File error:", err.message);
    return res.status(500).end();
  }
});

async function sendW2File(req, res) {
  const name = String(req.params.name || "");
  if (!FILE_NAME.test(name)) return res.status(404).end();
  const record = await W2Record.findOne(
    name.startsWith("w2-preview-") ? { previewFile: name } : { $or: [{ pdfFile: name }, { zipFile: name }] }
  ).lean();
  if (!record) return res.status(404).end();
  if (!name.startsWith("w2-preview-") && record.paymentStatus !== "success") return res.status(404).end();
  if (!name.startsWith("w2-preview-")) {
    // Dispute evidence: every download of the paid W-2.
    W2Record.updateOne({ _id: record._id }, { $set: { evidence: disputeEvidence.withDownload(record.evidence, req, name.endsWith(".zip") ? "W-2 ZIP" : "W-2 PDF") } }).catch(() => {});
  }
  const filePath = path.join(W2_DIRECTORY, name);
  if (!fs.existsSync(filePath)) return res.status(404).end();
  res.set("Cache-Control", "no-store");
  res.set("X-Content-Type-Options", "nosniff");
  if (name.endsWith(".zip")) {
    return res.download(filePath, `W-2_${TAX_YEAR}_${String(record.employeeLastName || "employee").replace(/[^a-zA-Z0-9]/g, "")}.zip`);
  }
  res.type("application/pdf");
  return res.sendFile(filePath);
}

// ─── EFW2 e-file (SSA Business Services Online) ─────────────────────────────
// Builds the tax year 2026 EFW2 wage file (SSA Pub. 42-007) from the user's own
// paid W-2s. The employer uploads it at SSA BSO instead of paper Copy A.
const { buildEfw2File } = require("../services/w2/efw2");
const EFILE_MAX_W2S = 500;

router.post("/efile", async (req, res) => {
  try {
    const userId = optionalUserId(req);
    if (!userId) return res.status(401).json({ success: false, errors: ["Sign in to prepare an e-file."] });

    const body = req.body || {};
    const ids = Array.isArray(body.ids) ? body.ids.map(String) : [];
    if (ids.length === 0) return res.status(400).json({ success: false, errors: ["Choose at least one paid 2026 W-2."] });
    if (ids.length > EFILE_MAX_W2S) return res.status(400).json({ success: false, errors: [`Choose ${EFILE_MAX_W2S} W-2s or fewer per file.`] });
    if (!ids.every((id) => mongoose.Types.ObjectId.isValid(id))) {
      return res.status(400).json({ success: false, errors: ["One of the selected W-2s was not found."] });
    }

    const records = await W2Record.find({ _id: { $in: ids }, userId }).lean();
    if (records.length !== new Set(ids).size) {
      return res.status(404).json({ success: false, errors: ["One of the selected W-2s was not found."] });
    }
    const unpaid = records.filter((r) => r.paymentStatus !== "success");
    if (unpaid.length) {
      return res.status(402).json({ success: false, errors: ["Only paid W-2s can be e-filed. Finish payment for each selected W-2 first."] });
    }
    const wrongYear = records.filter((r) => String((r.formData && r.formData.taxYear) || r.taxYear) !== String(TAX_YEAR));
    if (wrongYear.length) {
      return res.status(400).json({ success: false, errors: [`This e-file is for tax year ${TAX_YEAR} W-2s only.`] });
    }

    const box11Types = body.box11Types && typeof body.box11Types === "object" ? body.box11Types : {};
    const w2s = records.map((r) => {
      const formData = { ...(r.formData || {}) };
      const override = box11Types[String(r._id)];
      if (override === "457" || override === "non457") formData.box11Type = override;
      const name = [formData.employeeFirstName, formData.employeeLastName].filter(Boolean).join(" ") || "W-2";
      return { label: name, formData };
    });

    const result = buildEfw2File({ submitter: body.submitter, w2s, employers: body.employers || {} });
    if (!result.ok) return res.status(400).json({ success: false, errors: result.errors });

    const filename = `W2REPORT_TY${TAX_YEAR}_${crypto.randomBytes(3).toString("hex").toUpperCase()}.txt`;
    res.setHeader("Content-Type", "text/plain; charset=us-ascii");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-EFW2-Summary", JSON.stringify({ employees: result.summary.employees, employers: result.summary.employers.length }));
    return res.send(result.text);
  } catch (err) {
    console.error("[W2 Wizard] E-file error:", err && err.message);
    return res.status(500).json({ success: false, errors: ["The e-file could not be prepared. Try again."] });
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
      .select("-employeeSSN")
      .sort({ createdAt: -1 })
      .lean();
    return res.json(
      records.map(({ formData, ...record }) => {
        const d = formData || {};
        const box11 = Number(String(d.box11 || "").replace(/[$,]/g, "")) || 0;
        const ssnDigits = String(d.employeeSSN || "").replace(/\D/g, "");
        return {
          ...record,
          taxYear: String(d.taxYear || record.taxYear || ""),
          ssnLast4: ssnDigits.slice(-4),
          // What the e-file form needs, without the full form data.
          efile: {
            needsBox11Type: box11 > 0 && d.box11Type !== "457" && d.box11Type !== "non457",
            employerAddress1: d.employerAddress1 || "",
            employerAddress2: d.employerAddress2 || "",
            employerCity: d.employerCity || "",
            employerState: d.employerState || "",
            employerZip: d.employerZip || "",
          },
          zipFile: record.zipFile ? `api/w2-wizard/file/${record.zipFile}` : null,
          pdfFile: record.pdfFile ? `api/w2-wizard/file/${record.pdfFile}` : null,
        };
      })
    );
  } catch (err) {
    console.error("[W2 Wizard] my-w2s error:", err.message);
    return res.status(500).json({ error: "W-2 history could not be read." });
  }
});

module.exports = router;
module.exports.finalizePaidW2 = finalizePaidW2;

/** Order and evidence for a disputed W-2 payment (used by the webhook). */
async function w2DisputeFacts(paymentIntentId) {
  const record = await W2Record.findOne({ paymentIntentId }).lean();
  if (!record) return null;
  return {
    product: "Form W-2 (2026) document",
    evidence: record.evidence || {},
    customerName: record.employerName || undefined,
    serviceDate: record.createdAt ? new Date(record.createdAt).toISOString().slice(0, 10) : undefined,
  };
}
module.exports.w2DisputeFacts = w2DisputeFacts;
