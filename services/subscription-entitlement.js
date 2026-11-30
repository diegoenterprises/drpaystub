"use strict";

// Subscription plans and what they include each billing period.
//
// A subscriber's pay stub orders and W-2s are covered by the plan, up to its
// monthly limits, instead of the $20-per-document payment. Usage is counted
// once per order, when its final documents are first produced, with an atomic
// update so two tabs cannot both use the last slot.

const PLAN_CONFIG = Object.freeze({
  free: Object.freeze({ paystubs: 0, w2s: 0, payPeriods: 0, label: "Free" }),
  starter: Object.freeze({ paystubs: 5, w2s: 0, payPeriods: 6, label: "Starter" }),
  professional: Object.freeze({ paystubs: 15, w2s: 2, payPeriods: 12, label: "Professional" }),
  unlimited: Object.freeze({ paystubs: Infinity, w2s: Infinity, payPeriods: Infinity, label: "Unlimited" }),
});

const USAGE_FIELD = Object.freeze({ paystubs: "paystubsCreated", w2s: "w2sCreated" });
const ACTIVE_STATUSES = new Set(["active", "trialing"]);

function priceToPlan(env = process.env) {
  const map = {};
  if (env.STRIPE_PRICE_STARTER) map[env.STRIPE_PRICE_STARTER] = "starter";
  if (env.STRIPE_PRICE_PROFESSIONAL) map[env.STRIPE_PRICE_PROFESSIONAL] = "professional";
  if (env.STRIPE_PRICE_UNLIMITED) map[env.STRIPE_PRICE_UNLIMITED] = "unlimited";
  return map;
}

/** The user's paid plan name, or null when there is no active paid plan. */
function activePlan(user, now = new Date()) {
  const sub = user && user.subscription;
  if (!sub || !PLAN_CONFIG[sub.plan] || sub.plan === "free") return null;
  if (!ACTIVE_STATUSES.has(sub.status)) return null;
  if (sub.currentPeriodEnd && new Date(sub.currentPeriodEnd).getTime() < now.getTime()) return null;
  return sub.plan;
}

/** Usage for the current billing period (zero when the stored usage is from an earlier period). */
function currentUsage(user) {
  const usage = (user && user.monthlyUsage) || {};
  const start = user && user.subscription && user.subscription.currentPeriodStart;
  const stale = start && (!usage.periodStart || new Date(usage.periodStart).getTime() < new Date(start).getTime());
  return {
    stale: Boolean(stale),
    periodStart: start || usage.periodStart || null,
    paystubsCreated: stale ? 0 : Number(usage.paystubsCreated || 0),
    w2sCreated: stale ? 0 : Number(usage.w2sCreated || 0),
  };
}

/**
 * Whether the plan covers one more order of `kind` ("paystubs" | "w2s") with
 * `payPeriods` stubs (pay stubs only). Does not count anything.
 */
function coverage(user, kind, payPeriods = 1, now = new Date()) {
  const plan = activePlan(user, now);
  if (!plan) return { ok: false, reason: "no-plan" };
  const config = PLAN_CONFIG[plan];
  const limit = config[kind];
  if (!limit) return { ok: false, reason: "not-included", plan };
  if (kind === "paystubs" && payPeriods > config.payPeriods) return { ok: false, reason: "too-many-periods", plan };
  const used = currentUsage(user)[USAGE_FIELD[kind]];
  if (used >= limit) return { ok: false, reason: "limit-reached", plan };
  return { ok: true, plan, remaining: limit === Infinity ? Infinity : limit - used };
}

/**
 * Counts one order against the plan. Returns { ok, plan } or { ok:false, reason }.
 * `UserModel` is the Mongoose User model (passed in so tests can supply a fake).
 */
async function consume(UserModel, userId, kind, payPeriods = 1, now = new Date()) {
  if (!userId) return { ok: false, reason: "no-user" };
  const user = await UserModel.findById(userId).select("subscription monthlyUsage").lean();
  const check = coverage(user, kind, payPeriods, now);
  if (!check.ok) return check;

  const usage = currentUsage(user);
  if (usage.stale) {
    // New billing period: start the counters again (only if nobody else did first).
    await UserModel.updateOne(
      { _id: userId, $or: [{ "monthlyUsage.periodStart": { $lt: usage.periodStart } }, { "monthlyUsage.periodStart": null }] },
      { $set: { "monthlyUsage.paystubsCreated": 0, "monthlyUsage.w2sCreated": 0, "monthlyUsage.periodStart": usage.periodStart } }
    );
  }
  const field = `monthlyUsage.${USAGE_FIELD[kind]}`;
  const limit = PLAN_CONFIG[check.plan][kind];
  const filter = limit === Infinity ? { _id: userId } : { _id: userId, $or: [{ [field]: { $lt: limit } }, { [field]: null }] };
  const updated = await UserModel.findOneAndUpdate(filter, { $inc: { [field]: 1 } }, { new: true }).lean();
  if (!updated) return { ok: false, reason: "limit-reached", plan: check.plan };
  return { ok: true, plan: check.plan };
}

module.exports = { PLAN_CONFIG, priceToPlan, activePlan, currentUsage, coverage, consume };
