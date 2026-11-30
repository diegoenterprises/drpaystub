"use strict";

// Public verification of final pay statements (the QR code on each stub).
//
//   GET  /api/verify/:code         what was entered for that stub, and its status
//   POST /api/verify/:code/revoke  administrators only

const express = require("express");
const StubVerification = require("../models/StubVerification");
const { normalizeCode, formatCode } = require("../services/verification");
const auth = require("../middlewares/auth");
const roleCheck = require("../middlewares/roleCheck");

const router = express.Router();

// Small in-memory limiter: 30 lookups per minute per address. Valid codes are
// 80 random bits, so this is about keeping the endpoint cheap, not secrecy.
const WINDOW_MS = 60 * 1000;
const LIMIT = 30;
const hits = new Map();
function rateLimited(req) {
  const key = req.ip || (req.connection && req.connection.remoteAddress) || "unknown";
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || now - entry.start > WINDOW_MS) {
    hits.set(key, { start: now, count: 1 });
    if (hits.size > 50000) hits.clear();
    return false;
  }
  entry.count += 1;
  return entry.count > LIMIT;
}

const STATEMENT =
  "This pay statement was prepared with Saurellius by Dr. Paystub Corp. from information entered by the employer. " +
  "Dr. Paystub Corp. confirms that it issued the document described here and that a file with the fingerprint below is unaltered. " +
  "It does not confirm the employment or the amounts; for that, contact the employer.";

router.get("/:code", async (req, res) => {
  res.set("Cache-Control", "no-store");
  res.set("X-Robots-Tag", "noindex");
  if (rateLimited(req)) return res.status(429).json({ found: false, message: "Too many lookups. Please wait a minute and try again." });
  const code = normalizeCode(req.params.code);
  if (!code) {
    return res.status(400).json({ found: false, message: "That is not a valid verification code. Check the characters printed under the QR code." });
  }
  try {
    const record = await StubVerification.findOneAndUpdate(
      { code },
      { $inc: { lookups: 1 }, $set: { lastLookupAt: new Date() } },
      { new: true }
    ).lean();
    if (!record) {
      return res.status(404).json({ found: false, message: "No pay statement was issued with this code." });
    }
    return res.json({
      found: true,
      code: formatCode(record.code),
      status: record.status,
      revokedAt: record.status === "revoked" ? record.revokedAt : undefined,
      issuedAt: record.createdAt,
      format: record.format,
      documentSha256: record.documentSha256,
      summary: record.summary,
      statement: STATEMENT,
    });
  } catch (err) {
    console.error("[verify] lookup error:", err.message);
    return res.status(500).json({ found: false, message: "Verification is temporarily unavailable." });
  }
});

router.post("/:code/revoke", auth(), roleCheck("admin"), async (req, res) => {
  const code = normalizeCode(req.params.code);
  if (!code) return res.status(400).json({ success: false, message: "Invalid code." });
  const record = await StubVerification.findOneAndUpdate(
    { code },
    { $set: { status: "revoked", revokedAt: new Date(), revokedReason: String((req.body && req.body.reason) || "").slice(0, 500) } },
    { new: true }
  ).lean();
  if (!record) return res.status(404).json({ success: false, message: "Not found." });
  return res.json({ success: true, status: record.status });
});

module.exports = router;
module.exports._test = { rateLimited, hits, STATEMENT };
