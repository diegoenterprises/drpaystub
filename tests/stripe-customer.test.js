"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { ensureStripeCustomer } = require("../services/stripe-customer");

function fakes(known) {
  const created = [];
  const saved = [];
  const stripe = {
    customers: {
      async retrieve(id) {
        if (known[id]) return known[id];
        const err = new Error(`No such customer: '${id}'`);
        err.code = "resource_missing";
        err.statusCode = 404;
        throw err;
      },
      async create(params) { const c = { id: `cus_new_${created.length + 1}`, ...params }; created.push(c); return c; },
    },
  };
  const User = { async findByIdAndUpdate(id, update) { saved.push([id, update]); } };
  return { stripe, User, created, saved };
}

const user = { _id: "u1", email: "owner@example.com", firstName: "Jordan", lastName: "Example" };

test("keeps a customer that exists in this Stripe account", async () => {
  const f = fakes({ cus_ok: { id: "cus_ok" } });
  assert.equal(await ensureStripeCustomer(f.stripe, f.User, { ...user, stripeCustomerId: "cus_ok" }), "cus_ok");
  assert.equal(f.created.length, 0);
});

test("replaces a customer id from another Stripe account and saves the new one", async () => {
  const f = fakes({});
  const id = await ensureStripeCustomer(f.stripe, f.User, { ...user, stripeCustomerId: "cus_old_account" });
  assert.equal(id, "cus_new_1");
  assert.deepEqual(f.saved, [["u1", { stripeCustomerId: "cus_new_1" }]]);
  assert.equal(f.created[0].email, "owner@example.com");
  assert.equal(f.created[0].metadata.userId, "u1");
});

test("replaces a deleted customer, creates one when none is saved", async () => {
  const f = fakes({ cus_gone: { id: "cus_gone", deleted: true } });
  assert.equal(await ensureStripeCustomer(f.stripe, f.User, { ...user, stripeCustomerId: "cus_gone" }), "cus_new_1");
  assert.equal(await ensureStripeCustomer(f.stripe, f.User, user), "cus_new_2");
});

test("other Stripe errors are not hidden", async () => {
  const f = fakes({});
  f.stripe.customers.retrieve = async () => { const e = new Error("rate limited"); e.statusCode = 429; throw e; };
  await assert.rejects(ensureStripeCustomer(f.stripe, f.User, { ...user, stripeCustomerId: "cus_x" }), /rate limited/);
});
