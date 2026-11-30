"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const ev = require("../services/dispute-evidence");

const req = (ip, ua = "Mozilla/5.0 Test", extra = {}) => ({ headers: { "x-forwarded-for": ip, "user-agent": ua }, ...extra });

test("client IP: first forwarded address, port removed, IPv6-mapped prefix removed", () => {
  assert.equal(ev.clientIp(req("203.0.113.5:54321, 10.0.0.1")), "203.0.113.5");
  assert.equal(ev.clientIp(req("2001:db8::1")), "2001:db8::1");
  assert.equal(ev.clientIp({ headers: {}, ip: "::ffff:198.51.100.7" }), "198.51.100.7");
});

test("every card payment requests 3D Secure", () => {
  assert.deepEqual(ev.CARD_PAYMENT_OPTIONS, { card: { request_three_d_secure: "any" } });
  assert.throws(() => { ev.CARD_PAYMENT_OPTIONS.card.request_three_d_secure = "automatic"; });
});

test("downloads are logged with IP, browser and time, capped at 50", () => {
  let e = { terms: ev.requestFacts(req("198.51.100.1")) };
  for (let i = 0; i < 60; i++) e = ev.withDownload(e, req("198.51.100.2"), `file ${i}`);
  assert.equal(e.downloads.length, 50);
  assert.equal(e.downloads[49].what, "file 59");
  assert.equal(e.downloads[0].ip, "198.51.100.2");
  assert.ok(e.terms.at);
});

test("dispute evidence: text fields only, purchase IP and activity log included", () => {
  const evidence = ev.withDownload(
    { terms: { ip: "198.51.100.1", userAgent: "UA", at: "2026-12-01T10:00:00.000Z" }, checkout: { ip: "198.51.100.1", at: "2026-12-01T10:01:00.000Z" } },
    req("198.51.100.1"),
    "pay stub PDFs"
  );
  const fields = ev.disputeEvidenceFields({ product: "2 pay stub document(s)", evidence, customerEmail: "buyer@example.com", serviceDate: "2026-12-01" });
  assert.equal(fields.customer_purchase_ip, "198.51.100.1");
  assert.match(fields.access_activity_log, /Terms accepted 2026-12-01T10:00:00.000Z from IP 198.51.100.1/);
  assert.match(fields.access_activity_log, /Downloaded pay stub PDFs/);
  assert.match(fields.product_description, /DIEGEX CORP/);
  assert.equal(fields.customer_email_address, "buyer@example.com");
  for (const v of Object.values(fields)) assert.equal(typeof v, "string");
  assert.equal("customer_name" in fields, false);
});
