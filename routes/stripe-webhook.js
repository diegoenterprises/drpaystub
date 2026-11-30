const express = require("express");
const router = express.Router();
const { User } = require("../models/user");
require("dotenv").config();

const { STRIPE_LIVE_KEY, STRIPE_TEST_KEY, STRIPE_MODE, STRIPE_WEBHOOK_SECRET } =
  process.env;
const stripeKey = STRIPE_MODE === "dev" ? STRIPE_TEST_KEY : STRIPE_LIVE_KEY;
const stripe = require("stripe")(stripeKey);

// Price ID → plan name mapping
const PRICE_TO_PLAN = require("../services/subscription-entitlement").priceToPlan();

// Find user by Stripe customer ID, or by the user id the checkout put on the subscription.
async function findUserByCustomer(customerId, sub) {
  const byCustomer = customerId ? await User.findOne({ stripeCustomerId: customerId }) : null;
  if (byCustomer) return byCustomer;
  const userId = sub && sub.metadata && sub.metadata.userId;
  if (!userId) return null;
  const byId = await User.findById(userId);
  if (byId && customerId) await User.findByIdAndUpdate(byId._id, { stripeCustomerId: customerId });
  return byId;
}

// Webhook payloads follow the endpoint's API version, which can be newer than
// the library's. Read the subscription through the API and accept both shapes.
function invoiceSubscriptionId(invoice) {
  const s = invoice && (invoice.subscription || (invoice.parent && invoice.parent.subscription_details && invoice.parent.subscription_details.subscription));
  return typeof s === "string" ? s : s && s.id;
}
function subscriptionPeriod(sub) {
  const item = sub && sub.items && sub.items.data && sub.items.data[0];
  const start = sub.current_period_start || (item && item.current_period_start);
  const end = sub.current_period_end || (item && item.current_period_end);
  return { start: start ? new Date(start * 1000) : null, end: end ? new Date(end * 1000) : null };
}

router.post("/", async (req, res) => {
  const sig = req.headers["stripe-signature"];

  let event;

  if (!STRIPE_WEBHOOK_SECRET && process.env.NODE_ENV === "production") {
    // Without the signing secret anyone could post a fake event. Refuse.
    console.error("[Stripe] STRIPE_WEBHOOK_SECRET is not set: webhook refused");
    return res.status(503).send("Webhook not configured");
  }

  try {
    if (STRIPE_WEBHOOK_SECRET) {
      event = stripe.webhooks.constructEvent(
        req.rawBody,
        sig,
        STRIPE_WEBHOOK_SECRET
      );
    } else {
      event = req.body;
    }
  } catch (err) {
    console.error("Stripe webhook signature verification failed:", err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle specific event types
  switch (event.type) {
    // ─── Subscription paid (new or renewal) ───────────────────────────────
    case "invoice.paid": {
      const invoice = event.data.object;
      const subscriptionId = invoiceSubscriptionId(invoice);
      if (subscriptionId) {
        try {
          const sub = await stripe.subscriptions.retrieve(subscriptionId);
          const user = await findUserByCustomer(invoice.customer, sub);
          if (user) {
            const priceId = sub.items.data[0]?.price?.id;
            const plan = PRICE_TO_PLAN[priceId] || "free";
            const period = subscriptionPeriod(sub);
            await User.findByIdAndUpdate(user._id, {
              "subscription.plan": plan,
              "subscription.stripeSubscriptionId": sub.id,
              "subscription.stripePriceId": priceId,
              "subscription.status": sub.status,
              "subscription.currentPeriodStart": period.start,
              "subscription.currentPeriodEnd": period.end,
              "subscription.cancelAtPeriodEnd": sub.cancel_at_period_end,
              "monthlyUsage.paystubsCreated": 0,
              "monthlyUsage.w2sCreated": 0,
              "monthlyUsage.periodStart": period.start,
            });
            console.log(`[Stripe] Subscription ${plan} active for user ${user._id}`);
          } else {
            console.log(`[Stripe] invoice.paid for ${subscriptionId}: no matching user`);
          }
        } catch (e) {
          console.error("[Stripe] invoice.paid handler error:", e.message);
          return res.status(500).json({ received: false }); // Stripe retries
        }
      }
      break;
    }

    // ─── Subscription updated (upgrade/downgrade/renewal) ─────────────────
    case "customer.subscription.updated": {
      try {
        const sub = await stripe.subscriptions.retrieve(event.data.object.id);
        const user = await findUserByCustomer(sub.customer, sub);
        if (user) {
          const priceId = sub.items.data[0]?.price?.id;
          const plan = PRICE_TO_PLAN[priceId] || "free";
          const period = subscriptionPeriod(sub);
          const update = {
            "subscription.plan": plan,
            "subscription.stripePriceId": priceId,
            "subscription.status": sub.status,
            "subscription.currentPeriodStart": period.start,
            "subscription.currentPeriodEnd": period.end,
            "subscription.cancelAtPeriodEnd": sub.cancel_at_period_end,
          };
          // Canceled, unpaid or never completed: no plan.
          if (["canceled", "unpaid", "incomplete_expired"].includes(sub.status)) update["subscription.plan"] = "free";
          await User.findByIdAndUpdate(user._id, update);
          console.log(`[Stripe] Subscription updated: ${plan} (${sub.status}) for user ${user._id}`);
        }
      } catch (e) {
        console.error("[Stripe] subscription.updated handler error:", e.message);
        return res.status(500).json({ received: false });
      }
      break;
    }

    // ─── Subscription deleted (canceled and expired) ──────────────────────
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      try {
        const user = await findUserByCustomer(sub.customer, sub);
        if (user) {
          await User.findByIdAndUpdate(user._id, {
            "subscription.plan": "free",
            "subscription.status": "canceled",
            "subscription.cancelAtPeriodEnd": false,
            "subscription.stripeSubscriptionId": null,
            "subscription.stripePriceId": null,
          });
          console.log(`[Stripe] Subscription canceled → free for ${user.email}`);
        }
      } catch (e) {
        console.error("[Stripe] subscription.deleted handler error:", e.message);
      }
      break;
    }

    // ─── Payment events (existing) ────────────────────────────────────────
    case "payment_intent.succeeded": {
      const paymentIntent = event.data.object;
      try {
        // Re-read the intent from Stripe: the event body is not trusted on its own.
        const intent = await stripe.paymentIntents.retrieve(paymentIntent.id);
        if (intent && intent.status === "succeeded") {
          console.log(`[Stripe] PaymentIntent ${intent.id} succeeded: $${(Number(intent.amount_received || intent.amount || 0) / 100).toFixed(2)}`);
          const meta = intent.metadata || {};
          if (meta.paystubId) {
            const out = await require("./paystub").markPaystubPaid(intent);
            console.log(`[Stripe] Pay stub ${meta.paystubId}: ${out.handled ? (out.already ? "already paid" : "marked paid") : out.reason || "not found"}`);
          } else if (meta.w2Id) {
            const out = await require("./w2-wizard").finalizePaidW2(intent);
            console.log(`[Stripe] W-2 ${meta.w2Id}: ${out.handled ? (out.already ? "already produced" : "produced") : out.reason || "not produced"}`);
          }
        }
      } catch (e) {
        console.error("[Stripe] payment_intent.succeeded handler error:", e.message);
        return res.status(500).json({ received: false }); // Stripe retries
      }
      break;
    }

    // Subscription bought through Checkout: link the customer right away
    // (invoice.paid then sets the plan).
    case "checkout.session.completed": {
      const session = event.data.object;
      try {
        const userId = session.metadata && session.metadata.userId;
        if (userId && session.customer) {
          await User.findByIdAndUpdate(userId, { stripeCustomerId: session.customer });
        }
      } catch (e) {
        console.error("[Stripe] checkout.session.completed handler error:", e.message);
      }
      break;
    }

    case "payment_intent.payment_failed": {
      const failedIntent = event.data.object;
      console.log(
        `[Stripe] PaymentIntent ${failedIntent.id} failed:`,
        failedIntent.last_payment_error?.message
      );
      break;
    }

    case "charge.succeeded": {
      const charge = event.data.object;
      console.log(
        `[Stripe] Charge ${charge.id} succeeded — $${(
          charge.amount / 100
        ).toFixed(2)}`
      );
      break;
    }

    // A customer disputed a charge: stage the order's evidence on the dispute
    // (not submitted) so it is ready for review in the Dashboard.
    case "charge.dispute.created": {
      const dispute = event.data.object;
      try {
        const fresh = await stripe.disputes.retrieve(dispute.id);
        const charge = await stripe.charges.retrieve(fresh.charge);
        const intentId = charge && charge.payment_intent;
        const facts = intentId
          ? (await require("./paystub").paystubDisputeFacts(intentId)) || (await require("./w2-wizard").w2DisputeFacts(intentId))
          : null;
        if (facts) {
          const { disputeEvidenceFields } = require("../services/dispute-evidence");
          await stripe.disputes.update(fresh.id, { evidence: disputeEvidenceFields(facts), submit: false });
          console.log(`[Stripe] Dispute ${fresh.id} (${fresh.reason}): evidence staged for review`);
        } else {
          console.log(`[Stripe] Dispute ${fresh.id} (${fresh.reason}): no matching order found`);
        }
      } catch (e) {
        console.error("[Stripe] charge.dispute.created handler error:", e.message);
        return res.status(500).json({ received: false }); // Stripe retries
      }
      break;
    }

    case "charge.refunded": {
      const refund = event.data.object;
      console.log(`[Stripe] Charge ${refund.id} refunded`);
      break;
    }

    default:
      console.log(`[Stripe] Unhandled event type: ${event.type}`);
  }

  res.json({ received: true });
});

module.exports = router;
module.exports._internal = { invoiceSubscriptionId, subscriptionPeriod };
