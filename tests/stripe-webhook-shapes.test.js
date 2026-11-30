"use strict";

// Webhook payloads follow the endpoint's API version (2026-11-18 on the new
// account) while the library uses 2022-11-15. Both shapes must work.
const test = require("node:test");
const assert = require("node:assert/strict");
const { _internal } = require("../routes/stripe-webhook");

test("invoice subscription id: old top-level field and new parent.subscription_details", () => {
  assert.equal(_internal.invoiceSubscriptionId({ subscription: "sub_old" }), "sub_old");
  assert.equal(_internal.invoiceSubscriptionId({ parent: { subscription_details: { subscription: "sub_new" } } }), "sub_new");
  assert.equal(_internal.invoiceSubscriptionId({ subscription: { id: "sub_obj" } }), "sub_obj");
  assert.equal(_internal.invoiceSubscriptionId({}), undefined);
});

test("subscription period: top-level (old) or on the first item (new)", () => {
  const old = _internal.subscriptionPeriod({ current_period_start: 1767225600, current_period_end: 1769904000, items: { data: [{}] } });
  assert.equal(old.start.toISOString(), "2026-01-01T00:00:00.000Z");
  const neu = _internal.subscriptionPeriod({ items: { data: [{ current_period_start: 1767225600, current_period_end: 1769904000 }] } });
  assert.equal(neu.end.toISOString(), "2026-02-01T00:00:00.000Z");
  assert.deepEqual(_internal.subscriptionPeriod({ items: { data: [] } }), { start: null, end: null });
});
