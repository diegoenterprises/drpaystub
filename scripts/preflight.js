#!/usr/bin/env node
"use strict";

// Go-live preflight for drpaystub.net.
//
//   node scripts/preflight.js                 checks this machine's environment
//   node scripts/preflight.js --url https://www.drpaystub.net
//                                             also checks the running site
//
// Run it with the production app settings loaded (on Azure: SSH into the
// app, or `az webapp ssh`, then run it from /home/site/wwwroot).
// Exit code 0 = ready, 1 = at least one FAIL. WARN lines do not block.

const fs = require("fs");
const path = require("path");

const results = [];
const pass = (name, detail) => results.push({ level: "PASS", name, detail });
const warn = (name, detail) => results.push({ level: "WARN", name, detail });
const fail = (name, detail) => results.push({ level: "FAIL", name, detail });
const env = process.env;

function required(name, check, hint) {
  const value = env[name];
  if (!value) return fail(name, `not set. ${hint || ""}`.trim());
  const problem = check ? check(value) : null;
  if (problem) return fail(name, problem);
  pass(name, "set");
}

// ── Environment ─────────────────────────────────────────────────────────────
if (env.NODE_ENV !== "production") warn("NODE_ENV", `is "${env.NODE_ENV || ""}". Set NODE_ENV=production on the live app.`);
else pass("NODE_ENV", "production");

required("MONGODB_URL", (v) => (/^mongodb(\+srv)?:\/\//.test(v) ? (/127\.0\.0\.1|localhost/.test(v) ? "points at localhost" : null) : "not a mongodb:// URL"));
required("JWT_SECRET", (v) => (v.length < 32 ? `only ${v.length} characters. Use 32 or more random characters.` : null));

const mode = env.STRIPE_MODE;
if (mode === "dev") warn("STRIPE_MODE", "is dev: payments use the TEST key. Set STRIPE_MODE=live to take real payments.");
else pass("STRIPE_MODE", mode ? mode : "unset (live key is used)");
if (mode === "dev") required("STRIPE_TEST_KEY", (v) => (/^(sk|rk)_test_/.test(v) ? null : "is not a test secret key (sk_test_…)"));
else required("STRIPE_LIVE_KEY", (v) => (/^(sk|rk)_live_/.test(v) ? null : "is not a live secret key (sk_live_…)"));
if (!env.STRIPE_WEBHOOK_SECRET) warn("STRIPE_WEBHOOK_SECRET", "not set. The webhook accepts unsigned events. Set the signing secret from the Stripe dashboard.");
else if (!/^whsec_/.test(env.STRIPE_WEBHOOK_SECRET)) fail("STRIPE_WEBHOOK_SECRET", "does not start with whsec_");
else pass("STRIPE_WEBHOOK_SECRET", "set");
for (const price of ["STRIPE_PRICE_STARTER", "STRIPE_PRICE_PROFESSIONAL", "STRIPE_PRICE_UNLIMITED"]) {
  if (!env[price]) warn(price, "not set. Subscription checkout for this plan will fail.");
  else if (!/^price_/.test(env[price])) fail(price, "does not start with price_");
  else pass(price, "set");
}

if (!env.PAYSTUB_COUPON_CODE) warn("PAYSTUB_COUPON_CODE", "not set. The free-stub promo code is off.");
else if (env.PAYSTUB_COUPON_CODE.length < 8) fail("PAYSTUB_COUPON_CODE", "shorter than 8 characters (easy to guess).");
else pass("PAYSTUB_COUPON_CODE", "set");
if (env.W2_COUPON_CODE && env.W2_COUPON_CODE.length < 8) fail("W2_COUPON_CODE", "shorter than 8 characters (easy to guess).");

if (!env.AZURE_EMAIL_CONNECTION_STRING || !env.FROM_EMAIL) warn("AZURE_EMAIL_CONNECTION_STRING / FROM_EMAIL", "not both set. Pay stub and password emails will not send.");
else pass("Email", "connection string and sender set");

const base = env.PUBLIC_BASE_URL || "https://www.drpaystub.net";
if (!/^https:\/\//.test(base)) fail("PUBLIC_BASE_URL", `"${base}" must start with https://. It is printed in every QR code.`);
else pass("PUBLIC_BASE_URL", `${base}${env.PUBLIC_BASE_URL ? "" : " (default)"}`);
for (const name of ["FRONTEND_URL", "URL"]) {
  if (!env[name]) warn(name, "not set. Links in emails may point to the wrong host.");
  else if (/localhost|127\.0\.0\.1/.test(env[name])) fail(name, `points at ${env[name]}`);
  else pass(name, env[name]);
}

// ── Storage ─────────────────────────────────────────────────────────────────
function writable(dir, label, persistentHint) {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const probe = path.join(dir, `.preflight-${process.pid}`);
    fs.writeFileSync(probe, "ok");
    fs.unlinkSync(probe);
  } catch (e) {
    return fail(label, `${dir} is not writable: ${e.message}`);
  }
  const resolved = path.resolve(dir);
  if (persistentHint && resolved.includes("/site/wwwroot")) {
    warn(label, `${resolved} is inside wwwroot. A zip deploy can wipe it. Use a folder under /home/data instead.`);
  } else pass(label, resolved);
}
writable(env.W2_FILE_DIR || path.join(__dirname, "..", "storage", "w2"), "W2_FILE_DIR", true);
writable(env.COMPANY_LOGO_DIR || path.join(__dirname, "..", "storage", "company-logos"), "COMPANY_LOGO_DIR", true);
writable(path.join(__dirname, "..", "public"), "public/ (PDF downloads)", false);

if (!fs.existsSync(path.join(__dirname, "..", "client", "build", "static"))) {
  fail("client/build", "no static/ folder. Build the client before deploying (see docs/GO-LIVE.md).");
} else pass("client/build", "present");

// ── Engine and verification codes ───────────────────────────────────────────
try {
  const v = require("../services/verification");
  const QRCode = require("qrcode");
  let bad = 0;
  for (let i = 0; i < 200; i++) {
    const code = v.newVerificationCode();
    if (v.normalizeCode(code) !== code || !/^[0-9A-Z $%*+\-./:]+$/.test(v.shortVerificationUrl(code))) bad++;
  }
  if (bad) fail("Verification codes", `${bad} of 200 codes failed the round trip`);
  else pass("Verification codes", `200 of 200 round trip. QR text ${v.shortVerificationUrl("X").replace(/X$/, "<code>")}`);
  if (typeof QRCode.toBuffer !== "function") fail("qrcode package", "missing toBuffer");
} catch (e) {
  fail("Verification codes", e.message);
}
try {
  const p2027 = require("../services/tax-engine/rules/us-federal-2027");
  if (p2027.certificationStatus !== "official" && /draft/i.test(String(p2027.version))) {
    warn("Federal 2027 tables", `${p2027.version}: re-check against the final IRS Publication 15-T (2027) when it posts (expected in December).`);
  } else pass("Federal 2027 tables", p2027.version);
} catch (e) {
  fail("Federal 2027 tables", e.message);
}

// ── Live site (optional) ────────────────────────────────────────────────────
async function live(url) {
  const root = url.replace(/\/+$/, "");
  const get = (p, opts) => fetch(root + p, { redirect: "manual", ...opts });
  try {
    const home = await get("/");
    home.status === 200 ? pass("GET /", "200") : fail("GET /", `status ${home.status}`);
    const verifyPage = await get("/verify");
    verifyPage.status === 200 ? pass("GET /verify", "200") : fail("GET /verify", `status ${verifyPage.status}`);
    const bad = await get("/api/verify/NOT-A-CODE");
    bad.status === 400 ? pass("GET /api/verify/<bad code>", "400 as expected") : fail("GET /api/verify/<bad code>", `status ${bad.status} (the verify route may not be deployed)`);
    const short = await get("/V/ABCD");
    const loc = short.headers.get("location") || "";
    short.status === 302 && /\/verify\/ABCD$/.test(loc) ? pass("GET /V/<code>", `302 -> ${loc}`) : fail("GET /V/<code>", `status ${short.status} location ${loc}`);
    const apexHost = new URL(base).host.replace(/^www\./, "");
    const apex = await fetch(`https://${apexHost}/V/ABCD`, { redirect: "follow" }).catch((e) => ({ status: 0, url: e.message }));
    apex.status === 200 && /\/verify\/ABCD/.test(apex.url)
      ? pass(`https://${apexHost}/V/<code>`, `ends at ${apex.url}`)
      : fail(`https://${apexHost}/V/<code>`, `status ${apex.status} at ${apex.url}. The QR codes use the bare domain: it must serve or redirect over HTTPS.`);
  } catch (e) {
    fail("Live site", e.message);
  }
}

(async () => {
  const i = process.argv.indexOf("--url");
  if (i > 0 && process.argv[i + 1]) await live(process.argv[i + 1]);
  const width = Math.max(...results.map((r) => r.name.length));
  for (const r of results) console.log(`${r.level.padEnd(5)} ${r.name.padEnd(width)}  ${r.detail}`);
  const fails = results.filter((r) => r.level === "FAIL").length;
  const warns = results.filter((r) => r.level === "WARN").length;
  console.log(`\n${fails ? "NOT READY" : "READY"}: ${fails} fail, ${warns} warn, ${results.length - fails - warns} pass`);
  process.exit(fails ? 1 : 0);
})();
