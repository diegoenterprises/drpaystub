"use strict";

// The user's Stripe customer in the Stripe account the server is configured
// with. A saved customer id from another Stripe account (for example after a
// move to a new account) does not exist here, so it is replaced with a new one.

async function ensureStripeCustomer(stripe, UserModel, user) {
  if (!user || !user._id) return null;
  const saved = user.stripeCustomerId;
  if (saved) {
    try {
      const existing = await stripe.customers.retrieve(saved);
      if (existing && !existing.deleted) return existing.id;
    } catch (err) {
      const missing = err && (err.code === "resource_missing" || err.statusCode === 404);
      if (!missing) throw err;
    }
  }
  if (!user.email) return null;
  const created = await stripe.customers.create({
    email: user.email,
    name: [user.firstName, user.lastName].filter(Boolean).join(" ") || undefined,
    metadata: { userId: String(user._id) },
  });
  await UserModel.findByIdAndUpdate(user._id, { stripeCustomerId: created.id });
  return created.id;
}

module.exports = { ensureStripeCustomer };
