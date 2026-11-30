"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const {
  ALLOWLISTS,
  ERROR_CODE,
  blockUncertifiedCapability,
  blockUncertifiedGeneratedArtifact,
  createTaxProductGate,
} = require("../middlewares/taxCertificationContainment");

const REPO_ROOT = path.resolve(__dirname, "..");
const RESULT_FIELDS = [
  "secret",
  "free",
  "success",
  "zipSrc",
  "templates",
  "previewFile",
  "pdfFile",
  "zipFile",
  "filename",
];

// The complete set of pay-stub operations that is open. Anything else that is
// ever added to routes/paystub.js stays closed until it is listed here on purpose.
const OPEN_PAYSTUB_ROUTES = [
  "GET /ytd-profiles",
  "POST /save-stub",
  "POST /templates",
  "GET /payment-intent",
  "POST /redeem-coupon",
  "POST /getZip",
  "GET /test-email",
];

function responseRecorder() {
  return {
    body: undefined,
    headers: {},
    statusCode: 200,
    status(code) {
      this.statusCode = code;
      return this;
    },
    set(name, value) {
      this.headers[name] = value;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function invoke(middleware, { method, url }) {
  const res = responseRecorder();
  let nextCalls = 0;
  middleware({ method, url, path: url.split("?", 1)[0] }, res, () => {
    nextCalls += 1;
  });
  return { res, nextCalls };
}

function assertBlocked(result) {
  assert.equal(result.nextCalls, 0);
  assert.equal(result.res.statusCode, 503);
  assert.equal(result.res.headers["Content-Type"], "application/problem+json");
  assert.equal(result.res.headers["Cache-Control"], "no-store");
  assert.equal(result.res.body.code, ERROR_CODE);
  assert.equal(result.res.body.certificationStatus, "blocked");
  assert.equal(typeof result.res.body.message, "string");
  for (const field of RESULT_FIELDS) {
    assert.equal(
      Object.hasOwn(result.res.body, field),
      false,
      `blocked response must not expose result field ${field}`
    );
  }
}

function declaredRoutes(relativeFile) {
  const source = fs.readFileSync(path.join(REPO_ROOT, relativeFile), "utf8");
  return [...source.matchAll(/router\.(get|post|put|patch|delete)\(\s*["']([^"']+)["']/g)].map(
    ([, method, routePath]) => ({ method: method.toUpperCase(), path: routePath })
  );
}

test("the open pay-stub operations are exactly the reviewed list", () => {
  assert.deepEqual(
    ALLOWLISTS.paystub.map((route) => `${route.method} ${route.path}`).sort(),
    [...OPEN_PAYSTUB_ROUTES].sort()
  );
});

test("every declared pay-stub route is either on the reviewed list or blocked", () => {
  const gate = createTaxProductGate("paystub");
  const routes = declaredRoutes("routes/paystub.js");
  assert.ok(routes.length >= OPEN_PAYSTUB_ROUTES.length);
  const declared = new Set(routes.map((route) => `${route.method} ${route.path}`));
  for (const open of OPEN_PAYSTUB_ROUTES) assert.ok(declared.has(open), `${open} is declared`);

  for (const route of routes) {
    const result = invoke(gate, { method: route.method, url: route.path });
    if (OPEN_PAYSTUB_ROUTES.includes(`${route.method} ${route.path}`)) {
      assert.equal(result.nextCalls, 1, `${route.method} ${route.path} is open`);
      assert.equal(result.res.body, undefined);
    } else {
      assertBlocked(result);
    }
  }
  // Undeclared paths and the removed sample route stay closed.
  assertBlocked(invoke(gate, { method: "GET", url: "/new" }));
  assertBlocked(invoke(gate, { method: "POST", url: "/anything-else" }));
  assertBlocked(invoke(gate, { method: "DELETE", url: "/save-stub" }));
});

test("pay stubs are computed by the tax engine, never by the retired inline calculator", () => {
  const service = fs.readFileSync(path.join(REPO_ROOT, "services/paystub.service.js"), "utf8");
  assert.match(service, /require\("\.\/tax-engine\/paystub-calculator"\)/);
  assert.doesNotMatch(service, /federal-tax\.json|other-taxes\.json|sdi-tax\.json|local-tax\.json/);
  assert.doesNotMatch(service, /calculateFederalTax|calcYTD|SS_WAGE_BASE/);
  const routes = fs.readFileSync(path.join(REPO_ROOT, "routes/paystub.js"), "utf8");
  assert.match(routes, /buildPaystubSeries\(params_old\)/);
  assert.doesNotMatch(routes, /router\.get\(\s*["']\/new["']/);
});

test("final documents require a verified payment or an explicit free grant", () => {
  const routes = fs.readFileSync(path.join(REPO_ROOT, "routes/paystub.js"), "utf8");
  const getZip = routes.slice(routes.indexOf('router.post("/getZip"'), routes.indexOf('router.get("/test-email"'));
  const check = getZip.indexOf("verifyEntitlement(paystub, jwtUserId");
  const markPaid = getZip.indexOf('"params.paymentStatus": "success"');
  const generate = getZip.indexOf("generateSecurePDF(");
  assert.ok(check > 0, "getZip verifies entitlement");
  assert.ok(check < markPaid, "entitlement is verified before the request is marked paid");
  assert.ok(check < generate, "entitlement is verified before any document is produced");
  assert.match(getZip, /status\(402\)/);
  // The price comes from the server, and the browser cannot ask for a discount.
  const paymentIntent = routes.slice(routes.indexOf('router.get("/payment-intent"'), routes.indexOf('router.post("/redeem-coupon"'));
  assert.match(paymentIntent, /expectedAmountCents\(paystub\)/);
  assert.doesNotMatch(paymentIntent, /req\.query\.amount|req\.query\.discount/);
  assert.doesNotMatch(routes, /DIEGOX|free_owner_access["'],\s*free:\s*true\s*\}\);\s*\}\s*\n\s*\/\/ Look up/);
  // Diagnostic e-mail is for administrators only.
  assert.match(routes, /router\.get\("\/test-email",\s*auth\(\),\s*roleCheck\("admin"\)/);
});

test("W-2 wizard: the reviewed 2026 paper W-2 and TY2026 EFW2 routes are open; the old GET e-file stays closed", () => {
  const gate = createTaxProductGate("w2Wizard");
  const routes = declaredRoutes("routes/w2-wizard.js");
  assert.ok(routes.length > 0);
  const open = new Set([
    "GET /my-w2s",
    "POST /preview",
    "GET /payment-intent",
    "POST /redeem-coupon",
    "POST /generate",
    "GET /prefill-from-paystubs",
    "GET /file/:name",
    "POST /efile",
  ]);
  for (const route of routes) {
    const key = `${route.method} ${route.path}`;
    const concretePath = route.path
      .replace(":id", "507f1f77bcf86cd799439011")
      .replace(":name", `w2-2026-${"a".repeat(32)}.pdf`);
    const result = invoke(gate, { method: route.method, url: concretePath });
    if (open.has(key)) {
      assert.equal(result.nextCalls, 1, key);
      assert.equal(result.res.body, undefined, key);
    } else {
      assertBlocked(result);
    }
  }
  assertBlocked(invoke(gate, { method: "GET", url: "/efile/507f1f77bcf86cd799439011" }));
  // The file route only admits the random-name pattern.
  assertBlocked(invoke(gate, { method: "GET", url: "/file/../../.env" }));
  assertBlocked(invoke(gate, { method: "GET", url: "/file/W2_Smith_1723650000000.pdf" }));
});

test("unmounted legacy W-2 calculator remains entirely default-deny", () => {
  const gate = createTaxProductGate("legacyW2");
  const routes = declaredRoutes("routes/w2.js");
  assert.ok(routes.length > 0);
  for (const route of routes) {
    assertBlocked(invoke(gate, { method: route.method, url: route.path }));
  }
});

test("subscription checkout cannot create a product purchase result", () => {
  const gate = blockUncertifiedCapability("tax-product-subscription-checkout");
  assertBlocked(invoke(gate, { method: "POST", url: "/checkout" }));
});

test("W-2 files and older guessable pay-stub files are never served from the public folder", () => {
  const blocked = [
    "/W2_Smith_1723650000000.pdf",
    "/W2_PREVIEW_Smith_1723650000000.pdf",
    "/public/W2_Smith_1723650000000.zip",
    "/paystub-1723650000000-1.pdf",
    "/paystub-1723650000000-1.png",
    "/paystub-pdf-1723650000000-3.png",
    "/acme-payroll-8-2026-12345.zip",
    "/acme-payroll-8-2026-12345-2.pdf",
  ];
  for (const url of blocked) {
    assertBlocked(
      invoke(blockUncertifiedGeneratedArtifact, { method: "GET", url })
    );
  }

  const served = [
    "/logo.png",
    "/robots.txt",
    "/assets/payroll-guide.pdf",
    // Files written by the current generator: 128-bit random token in the name.
    "/stub-preview-0f3a9c1e5b7d42a6883e1c0d9a4b7f21-4.pdf",
    "/acme-payroll-11-2026-0f3a9c1e5b7d42a6883e1c0d9a4b7f21-4.pdf",
    "/acme-payroll-11-2026-0f3a9c1e5b7d42a6883e1c0d9a4b7f21.zip",
    "/paystub-bakery-llc-payroll-11-2026-0f3a9c1e5b7d42a6883e1c0d9a4b7f21-1.pdf",
  ];
  for (const url of served) {
    const result = invoke(blockUncertifiedGeneratedArtifact, { method: "GET", url });
    assert.equal(result.nextCalls, 1, `${url} should remain available`);
  }
});

test("OPTIONS remains available without enabling any calculation or artifact result", () => {
  for (const surface of Object.keys(ALLOWLISTS)) {
    const result = invoke(createTaxProductGate(surface), {
      method: "OPTIONS",
      url: "/anything",
    });
    assert.equal(result.nextCalls, 1);
    assert.equal(result.res.body, undefined);
  }
});

test("gates are registered before product handlers and public static files", () => {
  for (const relativeFile of [
    "routes/paystub.js",
    "routes/w2-wizard.js",
    "routes/w2.js",
  ]) {
    const source = fs.readFileSync(path.join(REPO_ROOT, relativeFile), "utf8");
    const gateIndex = source.indexOf("router.use(createTaxProductGate(");
    const firstHandlerIndex = source.search(/router\.(?:get|post|put|patch|delete)\(/);
    assert.ok(gateIndex >= 0, `${relativeFile} must register a gate`);
    assert.ok(
      gateIndex < firstHandlerIndex,
      `${relativeFile} gate must run before its first handler`
    );
  }

  const appSource = fs.readFileSync(path.join(REPO_ROOT, "app.js"), "utf8");
  assert.ok(
    appSource.indexOf("app.use(blockUncertifiedGeneratedArtifact)") <
      appSource.indexOf('express.static(path.join(__dirname, "public"))')
  );
});

test("read-only paystub detail requires authentication and tenant ownership", () => {
  const source = fs.readFileSync(path.join(REPO_ROOT, "routes/auth.js"), "utf8");
  assert.match(
    source,
    /router\.get\("\/get-paystub\/:id",\s*auth\(\)/
  );
  assert.match(source, /"params\.userId":\s*req\.user\._id\.toString\(\)/);
});

test("application startup cannot create or reset a hardcoded administrator", () => {
  const source = fs.readFileSync(path.join(REPO_ROOT, "app.js"), "utf8");
  assert.doesNotMatch(source, /const\s+adminPass\s*=/);
  assert.doesNotMatch(source, /\[Seed\]\s+Admin/);
  assert.doesNotMatch(source, /role:\s*["']admin["'][\s\S]{0,200}isEmailVerified:\s*true/);
});

test("subscription checkout requires sign-in and takes the price from server settings only", () => {
  const source = fs.readFileSync(path.join(REPO_ROOT, "routes/subscription.js"), "utf8");
  assert.match(source, /router\.post\("\/checkout",\s*auth,/);
  const checkout = source.slice(source.indexOf('router.post("/checkout"'), source.indexOf('router.post("/portal"'));
  assert.match(checkout, /process\.env\.STRIPE_PRICE_STARTER/);
  assert.doesNotMatch(checkout, /req\.body\.(price|amount|priceId)/);
  // The plans and their limits live in one place.
  assert.match(source, /require\("\.\.\/services\/subscription-entitlement"\)/);
});
