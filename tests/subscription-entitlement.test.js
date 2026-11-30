"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const ent = require("../services/subscription-entitlement");

const NOW = new Date("2026-12-10T12:00:00Z");
const PERIOD = { currentPeriodStart: new Date("2026-12-01T00:00:00Z"), currentPeriodEnd: new Date("2027-01-01T00:00:00Z") };

function user(plan, usage = {}, extra = {}) {
  return {
    _id: "u1",
    subscription: { plan, status: "active", ...PERIOD, ...extra },
    monthlyUsage: { paystubsCreated: 0, w2sCreated: 0, periodStart: PERIOD.currentPeriodStart, ...usage },
  };
}

// In-memory stand-in for the User model: findById().select().lean(), updateOne, findOneAndUpdate().lean().
function fakeModel(doc) {
  const read = (path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), doc);
  const write = (path, value) => {
    const keys = path.split(".");
    let o = doc;
    keys.slice(0, -1).forEach((k) => (o = o[k] = o[k] || {}));
    o[keys[keys.length - 1]] = value;
  };
  const matches = (filter) =>
    Object.entries(filter).every(([k, v]) => {
      if (k === "_id") return true;
      if (k === "$or") return v.some(matches);
      const value = read(k);
      if (v && typeof v === "object" && "$lt" in v) return value !== undefined && value !== null && new Date(value) < new Date(v.$lt) || (typeof value === "number" && value < v.$lt);
      if (v === null) return value === undefined || value === null;
      return value === v;
    });
  return {
    doc,
    findById() { const q = { select: () => q, lean: async () => JSON.parse(JSON.stringify(doc)) }; return q; },
    async updateOne(filter, update) { if (matches(filter)) Object.entries(update.$set).forEach(([k, v]) => write(k, v)); },
    findOneAndUpdate(filter, update) {
      return { lean: async () => {
        if (!matches(filter)) return null;
        Object.entries(update.$inc).forEach(([k, v]) => write(k, (read(k) || 0) + v));
        return doc;
      } };
    },
  };
}

test("plans: monthly limits and pay periods per order", () => {
  assert.deepEqual(
    Object.fromEntries(Object.entries(ent.PLAN_CONFIG).map(([k, v]) => [k, [v.paystubs, v.w2s, v.payPeriods]])),
    { free: [0, 0, 0], starter: [5, 0, 6], professional: [15, 2, 12], unlimited: [Infinity, Infinity, Infinity] }
  );
});

test("coverage: active plan within limits, not when canceled, expired, over limit or not included", () => {
  assert.equal(ent.coverage(user("starter"), "paystubs", 6, NOW).ok, true);
  assert.equal(ent.coverage(user("starter"), "paystubs", 7, NOW).reason, "too-many-periods");
  assert.equal(ent.coverage(user("starter"), "w2s", 1, NOW).reason, "not-included");
  assert.equal(ent.coverage(user("professional", { w2sCreated: 2 }), "w2s", 1, NOW).reason, "limit-reached");
  assert.equal(ent.coverage(user("professional", { w2sCreated: 1 }), "w2s", 1, NOW).ok, true);
  assert.equal(ent.coverage(user("unlimited", { paystubsCreated: 9999 }), "paystubs", 52, NOW).ok, true);
  assert.equal(ent.coverage(user("starter", {}, { status: "canceled" }), "paystubs", 1, NOW).reason, "no-plan");
  assert.equal(ent.coverage(user("starter", {}, { status: "past_due" }), "paystubs", 1, NOW).reason, "no-plan");
  assert.equal(ent.coverage(user("starter", {}, { currentPeriodEnd: new Date("2026-12-01") }), "paystubs", 1, NOW).reason, "no-plan");
  assert.equal(ent.coverage(user("free"), "paystubs", 1, NOW).reason, "no-plan");
  assert.equal(ent.coverage(null, "paystubs", 1, NOW).reason, "no-plan");
});

test("coverage: usage from an earlier billing period does not count", () => {
  const u = user("starter", { paystubsCreated: 5, periodStart: new Date("2026-11-01") });
  assert.equal(ent.currentUsage(u).stale, true);
  assert.equal(ent.coverage(u, "paystubs", 1, NOW).ok, true);
});

test("consume: counts one order at a time and stops at the limit", async () => {
  const model = fakeModel(user("professional", { w2sCreated: 0 }));
  assert.equal((await ent.consume(model, "u1", "w2s", 1, NOW)).ok, true);
  assert.equal((await ent.consume(model, "u1", "w2s", 1, NOW)).ok, true);
  const third = await ent.consume(model, "u1", "w2s", 1, NOW);
  assert.equal(third.ok, false);
  assert.equal(third.reason, "limit-reached");
  assert.equal(model.doc.monthlyUsage.w2sCreated, 2);
});

test("consume: a new billing period resets the counters first", async () => {
  const model = fakeModel(user("starter", { paystubsCreated: 5, periodStart: new Date("2026-11-01") }));
  assert.equal((await ent.consume(model, "u1", "paystubs", 3, NOW)).ok, true);
  assert.equal(model.doc.monthlyUsage.paystubsCreated, 1);
  assert.equal(new Date(model.doc.monthlyUsage.periodStart).toISOString(), PERIOD.currentPeriodStart.toISOString());
});

test("consume: no user or no plan does nothing", async () => {
  assert.equal((await ent.consume(fakeModel(user("free")), null, "paystubs", 1, NOW)).reason, "no-user");
  const model = fakeModel(user("free"));
  assert.equal((await ent.consume(model, "u1", "paystubs", 1, NOW)).ok, false);
  assert.equal(model.doc.monthlyUsage.paystubsCreated, 0);
});

test("price ids map to plans from the environment", () => {
  assert.deepEqual(ent.priceToPlan({ STRIPE_PRICE_STARTER: "price_a", STRIPE_PRICE_PROFESSIONAL: "price_b", STRIPE_PRICE_UNLIMITED: "price_c" }), {
    price_a: "starter",
    price_b: "professional",
    price_c: "unlimited",
  });
  assert.deepEqual(ent.priceToPlan({}), {});
});
