"use strict";

// Chargeback protection.
//
// 1. Every card payment asks for 3D Secure. When the bank authenticates the
//    buyer, liability for "unauthorized" (fraud) disputes moves to the card
//    issuer instead of the merchant.
// 2. Each order keeps evidence of the purchase: the buyer's IP address and
//    browser when they accepted the terms and paid, and every download of the
//    finished documents.
// 3. When a dispute opens, that evidence is staged on the dispute in Stripe
//    (not submitted): the owner reviews it in the Dashboard and submits.

const MAX_LOG = 50;

function clientIp(req) {
  const forwarded = String((req && req.headers && req.headers["x-forwarded-for"]) || "").split(",")[0].trim();
  const ip = forwarded || (req && (req.ip || (req.socket && req.socket.remoteAddress))) || "";
  // Azure App Service sends "203.0.113.5:54321": drop the port from IPv4 addresses.
  return String(ip).replace(/^::ffff:/, "").replace(/^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/, "$1").slice(0, 64);
}

function requestFacts(req) {
  return {
    ip: clientIp(req),
    userAgent: String((req && req.headers && req.headers["user-agent"]) || "").slice(0, 300),
    at: new Date().toISOString(),
  };
}

/** Card options for every PaymentIntent: always request 3D Secure. */
const CARD_PAYMENT_OPTIONS = Object.freeze({ card: Object.freeze({ request_three_d_secure: "any" }) });

/** Adds a download to an evidence object (returns a new object). */
function withDownload(evidence, req, what) {
  const e = { ...(evidence || {}) };
  const log = Array.isArray(e.downloads) ? e.downloads.slice(-(MAX_LOG - 1)) : [];
  log.push({ ...requestFacts(req), what: String(what || "").slice(0, 80) });
  e.downloads = log;
  return e;
}

function describeLog(evidence) {
  const lines = [];
  if (evidence && evidence.terms) {
    lines.push(`Terms accepted ${evidence.terms.at} from IP ${evidence.terms.ip} (${evidence.terms.userAgent})`);
  }
  if (evidence && evidence.checkout) {
    lines.push(`Checkout opened ${evidence.checkout.at} from IP ${evidence.checkout.ip}`);
  }
  for (const d of (evidence && evidence.downloads) || []) lines.push(`Downloaded ${d.what} ${d.at} from IP ${d.ip}`);
  return lines.join("\n");
}

/**
 * Evidence fields for stripe.disputes.update(..., { evidence, submit: false }).
 * Only plain text fields: Stripe keeps them as a draft for the owner to review.
 */
function disputeEvidenceFields({ product, evidence, customerEmail, customerName, serviceDate }) {
  const fields = {
    product_description:
      `${product}. Prepared online by the customer from information they entered; the finished files were delivered as downloads ` +
      `immediately after payment. Statement descriptor DIEGEX CORP.`,
    access_activity_log: describeLog(evidence).slice(0, 19000) || undefined,
    customer_purchase_ip: (evidence && ((evidence.checkout && evidence.checkout.ip) || (evidence.terms && evidence.terms.ip))) || undefined,
    customer_email_address: customerEmail || undefined,
    customer_name: customerName || undefined,
    service_date: serviceDate || undefined,
    uncategorized_text:
      "The customer accepted the Terms and Conditions before paying, paid with 3D Secure requested, and downloaded the documents (see the access log). " +
      "Digital documents cannot be returned once downloaded.",
  };
  Object.keys(fields).forEach((k) => fields[k] === undefined && delete fields[k]);
  return fields;
}

module.exports = { clientIp, requestFacts, withDownload, describeLog, disputeEvidenceFields, CARD_PAYMENT_OPTIONS };
