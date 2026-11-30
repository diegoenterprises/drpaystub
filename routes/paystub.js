const express = require("express");
const router = express.Router();
const moment = require("moment");
const ejs = require("ejs");
require("dotenv").config();
const { STRIPE_LIVE_KEY, STRIPE_TEST_KEY, STRIPE_MODE } = process.env;
const stripeKey = STRIPE_MODE === "dev" ? STRIPE_TEST_KEY : STRIPE_LIVE_KEY;
const stripe = require("stripe")(stripeKey);
const { logo: watermark } = require("../config/logo");
const path = require("path");
const fs = require("fs");
const PDFDocument = require("pdfkit");
const { zipFiles } = require("../utils");
const { safeImageUpload } = require("../middlewares/safeImageUpload");
const { COMPANY_LOGO_DIRECTORY, companyLogoPath } = require("../services/company-logo");
const StubVerification = require("../models/StubVerification");
const { newVerificationCode, sha256Hex, maskedName } = require("../services/verification");
const { normalizeLayout } = require("../services/pdf-generator-pdfkit");
const subscriptionEntitlement = require("../services/subscription-entitlement");
const { ensureStripeCustomer } = require("../services/stripe-customer");
const disputeEvidence = require("../services/dispute-evidence");

// Company logo for the stub: PNG or JPEG only, stored outside the public folder.
const companyLogoUpload = safeImageUpload({
  field: "company_image",
  directory: COMPANY_LOGO_DIRECTORY,
  prefix: "company-logo",
  maxBytes: 2 * 1024 * 1024,
  types: ["png", "jpeg"],
});
const {
  createHighResImage,
  generateSecurePDF,
  injectSecurityCSS,
  fixFontReferences,
  generateDocumentHash,
} = require("../services/pdf-generator-pdfkit");
const {
  getComputedString,
  generateParams,
  buildPaystubSeries,
  convertDate,
  areDatesEqual,
  PAY_FREQUENCY,
  getPaystubDTO,
  EMPLOYMENT_STATUS,
  formatNumber,
} = require("../services/paystub.service");

const { sendEmail, sendPaystubPDFs } = require("../services/email.service");
const jwt = require("jsonwebtoken");

const crypto = require("crypto");
const mongoose = require("mongoose");
const Paystub = require("../models/Paystub");
const { User } = require("../models/user");
const auth = require("../middlewares/auth");
const roleCheck = require("../middlewares/roleCheck");
const {
  createTaxProductGate,
} = require("../middlewares/taxCertificationContainment");

// Default-deny every paystub operation while 2026 payroll calculations are
// uncertified. The only allowlisted surface is authenticated, read-only
// history metadata at GET /ytd-profiles.
router.use(createTaxProductGate("paystub"));

const TOTAL_TEMPLATES = 21;

// Helper: extract userId from JWT if present (no auth required)
function optionalUserId(req) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return null;
    const token = authHeader.split(" ")[1];
    if (!token) return null;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded?.payload?.user || null;
  } catch { return null; }
}

// ─── Purchase rules (server-authoritative) ───────────────────────────────────
// The price is fixed here, never taken from the browser: $20.00 per pay stub.
const PRICE_PER_DOCUMENT_CENTS = 2000;

function expectedAmountCents(paystub) {
  const payDates = (paystub && paystub.params && paystub.params.pay_dates) || [];
  return PRICE_PER_DOCUMENT_CENTS * Math.max(1, Array.isArray(payDates) ? payDates.length : 1);
}

async function findPaystub(paystubId) {
  if (!paystubId || !mongoose.Types.ObjectId.isValid(String(paystubId))) return null;
  return Paystub.findById(paystubId);
}

async function isAdminUser(userId) {
  if (!userId) return false;
  try {
    const user = await User.findById(userId).select("role").lean();
    return Boolean(user && user.role === "admin");
  } catch (err) {
    return false;
  }
}

function couponMatches(code) {
  const expected = process.env.PAYSTUB_COUPON_CODE || "";
  if (!expected || typeof code !== "string") return false;
  const a = crypto.createHash("sha256").update(code.trim().toUpperCase()).digest();
  const b = crypto.createHash("sha256").update(expected.trim().toUpperCase()).digest();
  return crypto.timingSafeEqual(a, b);
}

/**
 * Decides whether the final documents for a paystub may be produced:
 * already paid, granted free by an administrator or coupon, or a Stripe
 * payment that succeeded for at least the server-computed price.
 */
async function verifyEntitlement(paystub, userId, { consume = false } = {}) {
  const params = paystub.params || {};
  if (params.paymentStatus === "success") return { ok: true, via: params.paidVia || "paid" };
  if (params.freeAccess && params.freeAccess.granted === true) {
    return { ok: true, via: params.freeAccess.reason || "free" };
  }
  if (params.subscriptionUse) return { ok: true, via: "subscription" };
  if (await isAdminUser(userId)) return { ok: true, via: "admin" };

  // A subscriber's own order is covered by the plan, counted once when the final
  // documents are first produced.
  const owner = params.userId ? String(params.userId) : null;
  if (userId && (!owner || owner === String(userId))) {
    const periods = Math.max(1, Array.isArray(params.pay_dates) ? params.pay_dates.length : 1);
    if (consume) {
      const used = await subscriptionEntitlement.consume(User, userId, "paystubs", periods);
      if (used.ok) {
        await Paystub.findByIdAndUpdate(paystub._id, {
          "params.subscriptionUse": { userId: String(userId), plan: used.plan, at: new Date().toISOString() },
          ...(owner ? {} : { "params.userId": String(userId) }),
        });
        return { ok: true, via: "subscription" };
      }
    } else {
      const user = await User.findById(userId).select("subscription monthlyUsage").lean();
      if (subscriptionEntitlement.coverage(user, "paystubs", periods).ok) return { ok: true, via: "subscription" };
    }
  }
  if (params.paymentIntentId) {
    const intent = await stripe.paymentIntents.retrieve(params.paymentIntentId);
    const paidEnough =
      intent &&
      intent.status === "succeeded" &&
      Number(intent.amount_received || 0) >= expectedAmountCents(paystub) &&
      intent.metadata &&
      intent.metadata.paystubId === String(paystub._id);
    if (paidEnough) return { ok: true, via: "stripe", paymentIntentId: intent.id };
  }
  return { ok: false };
}

function unguessableToken() {
  return crypto.randomBytes(16).toString("hex");
}

const createImage = async (imageFilePath, paramsOrHtml, template, layout) => {
  const outputPath = `./public/${imageFilePath}`;
  await createHighResImage(outputPath, paramsOrHtml, template, layout);
};

/** Format chosen on the preview screen: "standard", or "mailer" with or without printed tear lines. */
function layoutFromRequest(body) {
  const b = body || {};
  return normalizeLayout({ format: b.format, printGuides: b.printGuides });
}

/** One verification record per final PDF (see routes/verify.js). */
async function recordVerification({ code, paystubId, stubIndex, template, layout, filePath, params }) {
  const summary = params.tax_summary || {};
  const fields = {
    code,
    paystubId,
    stubIndex,
    template,
    format: layout.format,
    documentSha256: sha256Hex(fs.readFileSync(filePath)),
    summary: {
      employerName: params.company_name || "",
      employeeName: maskedName(params.employee_name),
      workState: params.state || "",
      periodStart: params.startDate || "",
      periodEnd: params.endDate || "",
      payDate: params.actualPayDate || "",
      grossPay: String(params.currentTotal || ""),
      netPay: String(params.net_pay || ""),
      ytdGross: String(params.ytd_gross || ""),
      ytdNet: String(params.ytd_netPay || ""),
      workerType: summary.workerType || "employee",
      taxRulesYear: summary.rules && summary.rules.federal ? summary.rules.federal.taxYear : undefined,
    },
  };
  return StubVerification.create(fields);
}

router.post("/getZip", async (req, res, next) => {
  try {
    const { paystubId } = req.body;
    const template = Number.parseInt(req.body.template, 10);
    if (!Number.isInteger(template) || template < 1 || template > TOTAL_TEMPLATES) {
      return res.status(400).json({ success: false, message: "Unknown template." });
    }

    const paystub = await findPaystub(paystubId);
    if (!paystub) {
      return res.status(404).json({ success: false, message: "Pay stub request not found." });
    }
    const params_old = paystub.params;

    // The final documents are produced only for a paid (or explicitly free) request.
    const jwtUserId = optionalUserId(req);
    const entitlement = await verifyEntitlement(paystub, jwtUserId, { consume: true });
    if (!entitlement.ok) {
      return res.status(402).json({
        success: false,
        code: "PAYMENT_REQUIRED",
        message: "Payment has not been completed for this request.",
      });
    }

    // Link userId from JWT if paystub doesn't have one yet
    const updateFields = {
      "params.paymentStatus": "success",
      "params.template": template,
      "params.paidVia": entitlement.via,
      "params.evidence": disputeEvidence.withDownload(paystub.params && paystub.params.evidence, req, `pay stub PDFs (template ${template})`),
    };
    if (jwtUserId && !paystub.params?.userId) {
      updateFields["params.userId"] = jwtUserId;
    }

    const pay = await Paystub.findByIdAndUpdate(
      { _id: paystubId },
      updateFields,
      { new: true }
    );

    const {
      ssid,
      emailAddress,
      maritial_status,
      employee_Id,
      employment_status,
      employee_name,
      employee_address,
      employee_address_2,
      employee_city,
      employee_state,
      employeeZipCode,
      hourly_rate,
      hours_worked,
      annual_salary,
      pay_frequency,
      EmployeeHiredIn2021,
      company_name,
      company_phone,
      company_ein,
      company_address,
      company_address_2,
      company_city,
      company_state,
      companyZipCode,
      hire_date,
      pay_dates,
      check_numbers,
      additions,
      deductions,
      company_notes,
      bankNumber,
      routingNumber,
      manager,
      otherBenefits,
      sign,
      bank_name,
      bank_street_address,
      bank_city,
      bank_state,
      bank_zip,
      company_image,
      startDate,
      actual_pay_dates,
      company_website,
      company_address_verified,
    } = params_old;

    let days = PAY_FREQUENCY[pay_frequency];

    let params = {
      watermark,
      state: employee_state,
      ssid,
      employee_Id,
      employee_name,
      employee_address: getComputedString({
        address: employee_address,
        address2: employee_address_2,
        state: employee_state,
        city: employee_city,
        zipCode: employeeZipCode,
      }),
      company_name,
      company_address: getComputedString({
        address: company_address,
        address2: company_address_2,
        state: company_state,
        city: company_city,
        zipCode: companyZipCode,
      }),
      // The old HTML templates took a logo URL; the page is drawn directly now.
      company_image: null,
      company_logo_path: companyLogoPath(company_image),
      company_phone,
      company_ein,
      hourly_rate,
      hours_worked,
      date: moment().format("MMMM D, YYYY"),
      net_pay_english: "",
      earnings_labels: [],
      income: [],
      deduction_labels: [],
      deductions_current: [],
      deduction_ytd: [],
      ytd_gross: 0,
      ytd_deductions: 0,
      ytd_netPay: 0,
      currentTotal: 0,
      currentDeductions: 0,
      template: pay.template,
      net_pay: 0,
      company_notes,
      company_ein,
      bankNumber,
      routingNumber,
      manager,
      sign,
      bank_name,
      bank_street_address,
      bank_city,
      bank_state,
      bank_zip,
      startDate,
      actual_pay_dates,
      company_website,
      company_address_verified,
    };

    let ejsTempalte = `paystub-${template}.ejs`;
    let fileContent = fs.readFileSync(
      path.join(__dirname, "../", "views", ejsTempalte),
      {
        encoding: "utf-8",
      }
    );

    let response = [];
    let index = 0;
    const passwordDetails = [];
    const verifications = [];
    const layout = layoutFromRequest(req.body);
    const series = buildPaystubSeries(params_old);

    // loop start from here
    var filename = "";
    for await (const payDate of pay_dates) {
      // Taxes, net pay and year-to-date figures for this pay date (computed for
      // the whole request at once so year-to-date limits carry across stubs).
      params = {
        ...params,
        ...series[index],
      };
      let start_date = startDate;
      if (index !== 0) {
        // A period starts the day after the previous one ended.
        start_date = moment(pay_dates[index - 1], "DD/MM/YYYY").add(1, "day").format(
          "MM/DD/YYYY"
        );
      }
      params.startDate = start_date;
      params.actualPayDate = moment(
        actual_pay_dates[index],
        "DD/MM/YYYY"
      ).format("MM/DD/YYYY");
      params.hourly_rate = null;
      params.hours_worked = null;
      if (employment_status === EMPLOYMENT_STATUS.Hourly) {
        params.hourly_rate = hourly_rate;
        params.hours_worked = hours_worked[index];
      }

      // ── Compute per-stub password: LASTNAME + LAST4SSN + MMDDYYYY ──
      const nameParts = (employee_name || "").trim().split(/\s+/);
      const lastName = (nameParts[nameParts.length - 1] || "").toUpperCase();
      const ssnDigits = (ssid || "").replace(/\D/g, "");
      const last4SSN = ssnDigits.slice(-4);
      const dateForPwd = (params.startDate || "").replace(/\//g, "");
      const stubPassword = lastName + last4SSN + dateForPwd;

      // Plain awaits so any failure reaches the route's catch and returns an error
      // (an async Promise executor would swallow it and crash the process).
      let name = company_name.split(" ").join("-").toLowerCase();
      const date = new Date();
      // The download name must not be guessable: it is the only thing
      // standing between the public folder and someone else's document.
      const unique = unguessableToken();
      filename = `${name.replace(/[^a-z0-9-]+/g, "") || "employer"}-payroll-${
        date.getMonth() + 1
      }-${date.getFullYear()}-${unique}`;

      let pdfFilename = `${filename}-${template}.pdf`;
      let pdfFilePath = `public/${pdfFilename}`;

      // Final document: same visible statement as the preview, password-protected,
      // with metadata that names Saurellius as the software that produced it,
      // and its own verification code (QR code on the check).
      const pdfParams = {
        ...params,
        _generationTimestamp: Date.now(),
      };
      const code = newVerificationCode();
      await generateSecurePDF(null, pdfFilePath, pdfParams, {
        template: template,
        userPassword: stubPassword,
        format: layout.format,
        printGuides: layout.printGuides,
        verification: { code },
      });
      const verification = await recordVerification({
        code,
        paystubId: paystub._id,
        stubIndex: index,
        template,
        layout,
        filePath: pdfFilePath,
        params: pdfParams,
      });
      verifications.push({ payDate: params.actualPayDate, code: verification.code });
      const temp = pdfFilename;

      // Collect password detail for this stub (for email)
      passwordDetails.push({
        payPeriodStart: params.startDate,
        actualPayDate: params.actualPayDate,
        password: stubPassword,
      });

      index++;

      response.push(temp);
    }
    const paths = response.map((i) => `public/${i}`);
    const zipSrc = await zipFiles({
      pathNames: paths,
      zipFileName: `public/${filename}.zip`,
    });

    // Email PDFs as attachments via Azure Communication Services (with password info)
    sendPaystubPDFs(emailAddress, employee_name, paths, passwordDetails);

    res.json({
      zipSrc: zipSrc,
      format: layout.format,
      verifications,
      success: true,
    });
  } catch (error) {
    console.error("[getZip] Error:", error.message);
    return res.status(error.status || 500).json({
      success: false,
      code: error.code,
      message: error.message,
    });
  }
});

// ─── Test Email Endpoint (administrators only) ───────────────────────────────
router.get("/test-email", auth(), roleCheck("admin"), async (req, res) => {
  const testTo = req.query.to;
  if (!testTo) return res.json({ error: "Provide ?to=email@example.com" });
  try {
    const { EmailClient } = require("@azure/communication-email");
    const connStr = process.env.AZURE_EMAIL_CONNECTION_STRING || "";
    const fromEmail = process.env.FROM_EMAIL || "noreply@drpaystub.net";

    if (!connStr) return res.json({ success: false, error: "No AZURE_EMAIL_CONNECTION_STRING" });

    const client = new EmailClient(connStr);
    const message = {
      senderAddress: fromEmail,
      content: {
        subject: "Saurellius Email Test",
        html: "<h1>Test</h1><p>If you see this, email delivery works from <b>" + fromEmail + "</b>.</p>",
        plainText: "Test email from " + fromEmail,
      },
      recipients: { to: [{ address: testTo }] },
    };

    console.log("[Email Test] Sending from:", fromEmail, "to:", testTo);
    const poller = await client.beginSend(message);
    const result = await poller.pollUntilDone();
    console.log("[Email Test] Full result:", JSON.stringify(result));

    res.json({
      success: result.status === "Succeeded",
      from: fromEmail,
      to: testTo,
      status: result.status,
      id: result.id,
      error: result.error || null,
    });
  } catch (err) {
    console.error("[Email Test] Exception:", err);
    res.json({
      success: false,
      error: err.message,
      code: err.code,
      statusCode: err.statusCode,
      details: err.details,
    });
  }
});

// ─── YTD Continuity Engine ───────────────────────────────────────────────
// Returns the user's paystub history grouped by employee+company so the
// frontend can offer "Continue from where you left off" with full pre-fill.
router.get("/ytd-profiles", async (req, res) => {
  try {
    const userId = optionalUserId(req);
    if (!userId) return res.status(401).json({ error: "Auth required" });

    const stubs = await Paystub.find({
      "params.userId": userId.toString(),
      "params.paymentStatus": "success",
    }).lean();

    // Sort in memory (Cosmos DB may not have sort index on createdAt)
    stubs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    if (!stubs.length) return res.json({ profiles: [] });

    // Helper: safely parse a date string trying multiple formats
    const safeParse = (d) => {
      if (!d || typeof d !== "string") return moment.invalid();
      return moment(d, ["MM/DD/YYYY", "DD/MM/YYYY", "YYYY-MM-DD"], true);
    };

    // Helper: safely extract pay_dates array from params
    const getPayDates = (p) => {
      if (!p) return [];
      const pd = p.pay_dates;
      if (Array.isArray(pd)) return pd.filter((d) => typeof d === "string" && d.length > 0);
      if (typeof pd === "string" && pd.length > 0) return [pd];
      return [];
    };

    // Group by normalized (employee_name + company_name) key
    const groups = {};
    for (const stub of stubs) {
      const p = stub.params || {};
      const empName = (p.employee_name || "").trim().toLowerCase();
      const compName = (p.company_name || "").trim().toLowerCase();
      const key = `${empName}|||${compName}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(stub);
    }

    const profiles = [];
    for (const [key, groupStubs] of Object.entries(groups)) {
      try {
        // Sort by latest pay_date descending within group
        groupStubs.sort((a, b) => {
          const aDates = getPayDates(a.params);
          const bDates = getPayDates(b.params);
          const aLast = aDates.length ? aDates[aDates.length - 1] : "";
          const bLast = bDates.length ? bDates[bDates.length - 1] : "";
          return safeParse(bLast).valueOf() - safeParse(aLast).valueOf();
        });

        const latest = groupStubs[0];
        const p = latest.params || {};
        const allPayDates = [];
        for (const s of groupStubs) {
          for (const pd of getPayDates(s.params)) {
            allPayDates.push({ date: pd, paystubId: s._id.toString() });
          }
        }
        // Sort all dates chronologically
        allPayDates.sort((a, b) => safeParse(a.date).valueOf() - safeParse(b.date).valueOf());

        const lastPayDate = allPayDates.length
          ? allPayDates[allPayDates.length - 1].date
          : null;
        const totalPeriods = allPayDates.length;

        // Compute next logical start date
        let nextStartDate = null;
        if (lastPayDate) {
          const lastMoment = safeParse(lastPayDate);
          if (lastMoment.isValid()) {
            nextStartDate = lastMoment.clone().add(1, "day").format("MM/DD/YYYY");
          }
        }

        profiles.push({
          profileKey: key,
          paystubId: latest._id.toString(),
          company_name: p.company_name || "",
          company_address: p.company_address || "",
          company_address_2: p.company_address_2 || "",
          company_city: p.company_city || "",
          company_state: p.company_state || "",
          companyZipCode: p.companyZipCode || "",
          company_phone: p.company_phone || "",
          company_ein: p.company_ein || "",
          company_website: p.company_website || "",
          company_address_verified: p.company_address_verified || "",
          emailAddress: p.emailAddress || "",
          bankNumber: p.bankNumber || "",
          routingNumber: p.routingNumber || "",
          bank_name: p.bank_name || "",
          bank_street_address: p.bank_street_address || "",
          bank_city: p.bank_city || "",
          bank_state: p.bank_state || "",
          bank_zip: p.bank_zip || "",
          manager: p.manager || "",
          employee_name: p.employee_name || "",
          ssid: p.ssid || "",
          employee_address: p.employee_address || "",
          employee_address_2: p.employee_address_2 || "",
          employee_city: p.employee_city || "",
          employee_state: p.employee_state || "",
          employeeZipCode: p.employeeZipCode || "",
          employee_Id: p.employee_Id || "",
          maritial_status: p.maritial_status || "",
          noOfDependants: p.noOfDependants || "",
          blindExemptions: p.blindExemptions || "",
          employment_status: p.employment_status || "",
          annual_salary: p.annual_salary || "",
          hourly_rate: p.hourly_rate || "",
          pay_frequency: p.pay_frequency || "",
          hire_date: p.hire_date || "",
          totalPeriods,
          lastPayDate,
          nextStartDate,
          payDates: allPayDates.map((d) => {
            const parsed = safeParse(d.date);
            return {
              date: parsed.isValid() ? parsed.format("MM/DD/YYYY") : d.date,
              paystubId: d.paystubId,
            };
          }),
          batchCount: groupStubs.length,
          createdAt: latest.createdAt,
        });
      } catch (groupErr) {
        console.error("[YTD] Error processing group:", key, groupErr.message);
      }
    }

    // Sort profiles: most recently used first
    profiles.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    return res.json({ profiles });
  } catch (err) {
    console.error("[YTD] ytd-profiles error:", err);
    return res.status(500).json({ error: err.message });
  }
});

router.post("/save-stub", companyLogoUpload, async (req, res) => {
  try {
    let parsedRequestBody;
    try {
      parsedRequestBody = JSON.parse(req.body.params);
    } catch (parseError) {
      return res.status(400).json({ status: false, message: "The request could not be read. Please go back and try again." });
    }
    if (!parsedRequestBody || typeof parsedRequestBody !== "object" || Array.isArray(parsedRequestBody)) {
      return res.status(400).json({ status: false, message: "The request could not be read. Please go back and try again." });
    }

    // Link paystub to authenticated user (JWT is authoritative, localStorage fallback)
    const jwtUserId = optionalUserId(req);
    if (jwtUserId) {
      parsedRequestBody.userId = jwtUserId;
    } else if (!parsedRequestBody.userId) {
      parsedRequestBody.userId = null;
    }

    // Purchase state is decided by the server only.
    parsedRequestBody.paymentStatus = "draft";
    delete parsedRequestBody.paymentIntentId;
    delete parsedRequestBody.freeAccess;
    delete parsedRequestBody.paidVia;
    delete parsedRequestBody.subscriptionUse;
    // Dispute evidence: the terms were accepted on the step that sends this request.
    parsedRequestBody.evidence = { terms: disputeEvidence.requestFacts(req) };

    // Only the stored file name is kept with the request (never a server path,
    // never anything the browser sent about the file).
    const company_image = req.file
      ? { filename: req.file.filename, mimetype: req.file.mimetype, size: req.file.size }
      : null;
    parsedRequestBody.company_image = company_image;

    let errors = getPaystubDTO(parsedRequestBody);

    if (Object.keys(errors).length) {
      return res.json({
        message: errors,
        status: false,
      });
    }

    // Run the full calculation once so a bad pay date, pay frequency or a
    // negative net pay is reported now instead of on the preview screen.
    try {
      buildPaystubSeries(parsedRequestBody);
    } catch (calcError) {
      return res.json({ status: false, message: calcError.message });
    }

    const paystub = await Paystub.create({
      params: parsedRequestBody
    });

    return res.json({ status: true, paystub });
  } catch (error) {
    console.error("[save-stub] Error:", error.message);
    return res.status(500).json({ status: false, message: "The pay stub could not be saved. Please try again." });
  }
});

router.post("/templates", async (req, res) => {
  let template;
  try {
    const { paystubId } = req.body;
    template = Number.parseInt(req.body.template, 10);
    if (!Number.isInteger(template) || template < 1 || template > TOTAL_TEMPLATES) {
      return res.status(400).json({ success: false, message: "Unknown template." });
    }

    const paystub = await findPaystub(paystubId);
    if (!paystub) {
      return res.status(404).json({ success: false, message: "Pay stub request not found." });
    }
    const params_old = paystub.params;

    const {
      ssid,
      maritial_status,
      employee_Id,
      employment_status,
      employee_name,
      employee_address,
      employee_address_2,
      employee_city,
      employee_state,
      employeeZipCode,
      hourly_rate,
      hours_worked,
      annual_salary,
      pay_frequency,
      EmployeeHiredIn2021,
      company_name,
      company_phone,
      company_ein,
      company_address,
      company_address_2,
      company_city,
      company_state,
      companyZipCode,
      hire_date,
      pay_dates,
      actual_pay_dates,
      check_numbers,
      additions,
      deductions,
      company_notes,
      bankNumber,
      routingNumber,
      manager,
      otherBenefits,
      sign,
      bank_name,
      bank_street_address,
      bank_city,
      bank_state,
      bank_zip,
      company_image,
      startDate,
      company_website,
      company_address_verified,
    } = params_old;

    let days = PAY_FREQUENCY[pay_frequency];

    let params = {
      watermark,
      state: employee_state,
      ssid,
      employee_Id,
      employee_name,
      employee_address: getComputedString({
        address: employee_address,
        address2: employee_address_2,
        state: employee_state,
        city: employee_city,
        zipCode: employeeZipCode,
      }),
      company_name,
      company_address: getComputedString({
        address: company_address,
        address2: company_address_2,
        state: company_state,
        city: company_city,
        zipCode: companyZipCode,
      }),
      // The old HTML templates took a logo URL; the page is drawn directly now.
      company_image: null,
      company_logo_path: companyLogoPath(company_image),
      company_phone,
      company_ein,
      hourly_rate,
      hours_worked,
      date: moment().format("MMMM D, YYYY"),
      net_pay_english: "",
      earnings_labels: [],
      income: [],
      deduction_labels: [],
      deductions_current: [],
      deduction_ytd: [],
      ytd_gross: 0,
      ytd_deductions: 0,
      ytd_netPay: 0,
      currentTotal: 0,
      currentDeductions: 0,
      net_pay: 0,
      company_notes,
      company_ein,
      bankNumber,
      routingNumber,
      manager,
      sign,
      bank_name,
      bank_street_address,
      bank_city,
      bank_state,
      bank_zip,
      startDate,
      actual_pay_dates,
      company_website,
      company_address_verified,
    };

    let ejsTempalte = `paystub-${template}.ejs`;
    let fileContent = fs.readFileSync(
      path.join(__dirname, "../", "views", ejsTempalte),
      {
        encoding: "utf-8",
      }
    );

    let response = [];
    let index = 0;
    const series = buildPaystubSeries(params_old);

    // loop start from here

    for await (const payDate of pay_dates) {
      // Taxes, net pay and year-to-date figures for this pay date (computed for
      // the whole request at once so year-to-date limits carry across stubs).
      params = {
        ...params,
        ...series[index],
      };
      let start_date = startDate;
      if (index !== 0) {
        // A period starts the day after the previous one ended.
        start_date = moment(pay_dates[index - 1], "DD/MM/YYYY").add(1, "day").format(
          "MM/DD/YYYY"
        );
      }
      params.startDate = start_date;
      params.actualPayDate = moment(
        actual_pay_dates[index],
        "DD/MM/YYYY"
      ).format("MM/DD/YYYY");
      params.hourly_rate = null;
      params.hours_worked = null;
      if (employment_status === EMPLOYMENT_STATUS.Hourly) {
        params.hourly_rate = hourly_rate;
        params.hours_worked = hours_worked[index];
      }

      let watemarkImageFilePath = `stub-preview-${unguessableToken()}-${template}.pdf`;

      for (let i = 0; i < 5; i++) {
        await createImage(watemarkImageFilePath, params, template, layoutFromRequest(req.body));
        try {
          if (fs.existsSync(`./public/${watemarkImageFilePath}`)) {
            break;
          }
        } catch (err) {}
      }

      response.push(watemarkImageFilePath);
      index++;
    }

    res.json({
      templates: response,
      // Plain figures and the rule years applied to each stub, for the preview screen.
      taxSummary: series.map((item) => item.tax_summary),
      success: true,
    });
  } catch (e) {
    console.error("[Templates] Error generating template " + template + ":", e.message);
    res.json({
      message: e.message,
      success: false,
    });
  }
});

router.get("/payment-intent", async (req, res) => {
  try {
    const paystub = await findPaystub(req.query.paystubId);
    if (!paystub) {
      return res.status(404).json({ error: "Pay stub request not found.", secret: null, free: false });
    }
    const userId = optionalUserId(req);

    // Already paid, granted free, or requested by an administrator.
    const entitlement = await verifyEntitlement(paystub, userId);
    if (entitlement.ok) {
      return res.json({ secret: "free_owner_access", free: true, via: entitlement.via });
    }

    const amount = expectedAmountCents(paystub);

    // Reuse the open payment for this request instead of creating a new one
    // every time the preview screen is opened.
    if (paystub.params.paymentIntentId) {
      try {
        const existing = await stripe.paymentIntents.retrieve(paystub.params.paymentIntentId);
        const reusable = ["requires_payment_method", "requires_confirmation", "requires_action"];
        if (existing && existing.amount === amount && reusable.includes(existing.status)) {
          return res.json({ secret: existing.client_secret, free: false, amount: amount / 100 });
        }
      } catch (lookupErr) {
        console.error("[Stripe] Existing payment lookup error:", lookupErr.message);
      }
    }

    // The buyer's Stripe customer in this Stripe account (created if missing).
    let stripeCustomerId = null;
    if (userId) {
      try {
        const dbUser = await User.findById(userId).select("stripeCustomerId email firstName lastName").lean();
        stripeCustomerId = await ensureStripeCustomer(stripe, User, dbUser);
      } catch (lookupErr) {
        console.error("[Stripe] Customer lookup error:", lookupErr.message);
      }
    }

    console.log("[Stripe] Creating payment intent for $" + (amount / 100).toFixed(2) + (stripeCustomerId ? ` (customer: ${stripeCustomerId})` : " (guest)"));
    const receiptEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(paystub.params.emailAddress || "")) ? paystub.params.emailAddress : undefined;
    const intentParams = {
      amount,
      currency: "usd",
      payment_method_types: ["card"],
      // Chargeback protection: request 3D Secure on every card payment.
      payment_method_options: disputeEvidence.CARD_PAYMENT_OPTIONS,
      description: `${amount / PRICE_PER_DOCUMENT_CENTS} pay stub document(s), payroll document software`,
      ...(receiptEmail ? { receipt_email: receiptEmail } : {}),
      metadata: {
        paystubId: String(paystub._id),
        documents: String(amount / PRICE_PER_DOCUMENT_CENTS),
      },
    };
    if (stripeCustomerId) {
      intentParams.customer = stripeCustomerId;
    }
    const paymentIntent = await stripe.paymentIntents.create(intentParams);
    await Paystub.findByIdAndUpdate(paystub._id, {
      "params.paymentIntentId": paymentIntent.id,
      "params.evidence": { ...(paystub.params.evidence || {}), checkout: disputeEvidence.requestFacts(req) },
    });
    console.log("[Stripe] Payment intent created:", paymentIntent.id);
    return res.json({ secret: paymentIntent.client_secret, free: false, amount: amount / 100 });
  } catch (err) {
    console.error("[Stripe] Payment intent error:", err.message);
    return res.status(500).json({ error: err.message, secret: null, free: false });
  }
});

// A coupon is checked here, on the server, against PAYSTUB_COUPON_CODE.
// When that setting is empty, coupons are switched off.
router.post("/redeem-coupon", async (req, res) => {
  try {
    const paystub = await findPaystub(req.body.paystubId);
    if (!paystub) return res.status(404).json({ free: false, message: "Pay stub request not found." });
    if (!couponMatches(req.body.code)) {
      return res.status(403).json({ free: false, message: "That code is not valid." });
    }
    await Paystub.findByIdAndUpdate(paystub._id, {
      "params.freeAccess": { granted: true, reason: "coupon", at: new Date().toISOString() },
    });
    return res.json({ free: true });
  } catch (err) {
    console.error("[Coupon] Error:", err.message);
    return res.status(500).json({ free: false, message: "The code could not be checked. Please try again." });
  }
});

/**
 * Stripe webhook entry: a pay stub payment succeeded. Marks the order paid so it
 * shows in the dashboard even when the buyer closed the page before downloading.
 * The final PDFs (and their verification codes) are produced on first download.
 */
async function markPaystubPaid(intent) {
  const id = intent && intent.metadata && intent.metadata.paystubId;
  if (!id || !mongoose.Types.ObjectId.isValid(String(id))) return { handled: false };
  const paystub = await Paystub.findById(id);
  if (!paystub) return { handled: false };
  const params = paystub.params || {};
  if (params.paymentStatus === "success") return { handled: true, already: true };
  if (params.paymentIntentId !== intent.id || Number(intent.amount_received || 0) < expectedAmountCents(paystub)) {
    return { handled: false, reason: "intent does not match the order" };
  }
  await Paystub.findByIdAndUpdate(paystub._id, {
    "params.paymentStatus": "success",
    "params.paidVia": "stripe",
    "params.paidAt": new Date().toISOString(),
  });
  return { handled: true };
}

module.exports = router;
module.exports.markPaystubPaid = markPaystubPaid;

/** Order and evidence for a disputed pay stub payment (used by the webhook). */
async function paystubDisputeFacts(paymentIntentId) {
  const paystub = await Paystub.findOne({ "params.paymentIntentId": paymentIntentId }).lean();
  if (!paystub) return null;
  const p = paystub.params || {};
  return {
    product: `${Array.isArray(p.pay_dates) ? p.pay_dates.length : 1} pay stub document(s)`,
    evidence: p.evidence || {},
    customerEmail: p.emailAddress || undefined,
    customerName: p.company_name || undefined,
    serviceDate: paystub.createdAt ? new Date(paystub.createdAt).toISOString().slice(0, 10) : undefined,
  };
}
module.exports.paystubDisputeFacts = paystubDisputeFacts;
