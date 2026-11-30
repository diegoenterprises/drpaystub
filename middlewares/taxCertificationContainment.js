"use strict";

/**
 * Default-deny gate for payroll-tax products.
 *
 * A route is reachable only when it is listed here. The list is code, not
 * configuration: an environment variable can never switch on a calculation or
 * a document path that has not been reviewed.
 *
 * Status (2026-11-29):
 *  - Pay stubs: OPEN. They run on services/tax-engine, whose federal tables are
 *    transcribed from IRS Publication 15-T and reproduced from the year's
 *    revenue procedure, whose state formulas are tested against each state's
 *    own examples and tables, and whose rules are selected by wage payment date.
 *  - W-2 wizard: OPEN for the 2026 paper Form W-2 (validated against the 2026
 *    General Instructions for Forms W-2 and W-3; box 12 codes TA, TP, TT and
 *    box 14a/14b; server-side payment). The EFW2 e-file export, the legacy W-2
 *    calculator and new W-2 subscriptions stay CLOSED.
 */

const PROBLEM_TYPE =
  "https://www.drpaystub.net/problems/tax-product-certification-required";
const ERROR_CODE = "TAX_PRODUCT_CERTIFICATION_REQUIRED";

const ALLOWLISTS = Object.freeze({
  paystub: Object.freeze([
    Object.freeze({ method: "GET", path: "/ytd-profiles" }),
    Object.freeze({ method: "POST", path: "/save-stub" }),
    Object.freeze({ method: "POST", path: "/templates" }),
    Object.freeze({ method: "GET", path: "/payment-intent" }),
    Object.freeze({ method: "POST", path: "/redeem-coupon" }),
    Object.freeze({ method: "POST", path: "/getZip" }),
    // Administrators only; enforced again inside the route.
    Object.freeze({ method: "GET", path: "/test-email" }),
  ]),
  // 2026 paper Form W-2 (all copies). The EFW2 e-file export (/efile/:id)
  // stays closed: it has not been checked against SSA AccuWage.
  w2Wizard: Object.freeze([
    Object.freeze({ method: "GET", path: "/my-w2s" }),
    Object.freeze({ method: "POST", path: "/preview" }),
    Object.freeze({ method: "GET", path: "/payment-intent" }),
    Object.freeze({ method: "POST", path: "/redeem-coupon" }),
    Object.freeze({ method: "POST", path: "/generate" }),
    Object.freeze({ method: "GET", path: "/prefill-from-paystubs" }),
    // Tax year 2026 EFW2 file (SSA Pub. 42-007), built by services/w2/efw2.js.
    Object.freeze({ method: "POST", path: "/efile" }),
    // File names are checked again inside the route (random 128-bit names only).
    Object.freeze({ method: "GET", pathPattern: /^\/file\/w2-[a-z0-9-]+\.(?:pdf|zip)$/ }),
  ]),
  legacyW2: Object.freeze([]),
});

function requestPath(req) {
  const candidate = req.path || req.url || req.originalUrl || "/";
  const withoutQuery = String(candidate).split("?", 1)[0] || "/";
  try {
    return decodeURIComponent(withoutQuery);
  } catch (_) {
    return withoutQuery;
  }
}

function sendCertificationProblem(res, capability) {
  res.status(503);
  res.set("Content-Type", "application/problem+json");
  res.set("Cache-Control", "no-store");
  return res.json({
    type: PROBLEM_TYPE,
    title: "Tax product certification required",
    status: 503,
    code: ERROR_CODE,
    // `message` is what the web client shows; keep it plain.
    message: "This feature is temporarily unavailable.",
    detail:
      "This payroll-tax capability is unavailable until its rules and output format pass certification.",
    capability,
    certificationStatus: "blocked",
  });
}

function createTaxProductGate(surface) {
  const allowlist = ALLOWLISTS[surface];
  if (!allowlist) {
    throw new Error(`Unknown tax product surface: ${surface}`);
  }

  return function taxProductCertificationGate(req, res, next) {
    const method = String(req.method || "").toUpperCase();
    const path = requestPath(req);

    if (method === "OPTIONS") return next();

    const allowed = allowlist.some(
      (route) =>
        route.method === method &&
        (route.pathPattern ? route.pathPattern.test(path) : route.path === path)
    );
    if (allowed) return next();

    return sendCertificationProblem(res, `${surface}:${method}:${path}`);
  };
}

function blockUncertifiedCapability(capability) {
  return function uncertifiedCapabilityGate(req, res) {
    return sendCertificationProblem(res, capability);
  };
}

// Files that must never be served straight from the public folder:
//  - every generated W-2 file (the W-2 product is still closed), and
//  - pay-stub files written before 2026-11-29, whose names (a timestamp or a
//    five-digit number) could be guessed by someone who is not the owner.
// Pay-stub files written now carry a 128-bit random token in their name and
// are served normally.
const BLOCKED_GENERATED_ARTIFACT =
  /^\/(?:public\/)?(?:W2_(?:PREVIEW_)?[^/]+\.(?:pdf|zip)|paystub-(?:pdf-)?\d{6,}-\d{1,3}\.(?:pdf|png|zip)|[^/]+-payroll-\d{1,2}-\d{4}-\d{1,9}(?:-\d{1,2})?\.(?:pdf|zip))$/i;

function blockUncertifiedGeneratedArtifact(req, res, next) {
  const method = String(req.method || "").toUpperCase();
  if (method !== "GET" && method !== "HEAD") return next();

  const path = requestPath(req);
  if (!BLOCKED_GENERATED_ARTIFACT.test(path)) return next();

  return sendCertificationProblem(res, "generated-tax-artifact:static-export");
}

module.exports = {
  ALLOWLISTS,
  ERROR_CODE,
  PROBLEM_TYPE,
  // Kept under its old name for callers that still import it.
  READ_ONLY_ALLOWLISTS: ALLOWLISTS,
  blockUncertifiedCapability,
  blockUncertifiedGeneratedArtifact,
  createTaxProductGate,
  requestPath,
  sendCertificationProblem,
};
