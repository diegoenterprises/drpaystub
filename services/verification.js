"use strict";

// Verification codes for final pay statements.
//
// Each final PDF gets its own code. The QR code on the stub opens
// /verify/<code>, a public page that shows what was entered for that stub and
// lets anyone check that a PDF file is the one that was issued (its SHA-256
// fingerprint is computed in the visitor's browser and compared).
//
// Codes are 80 random bits written in Crockford base 32 (16 characters, no
// I, L, O or U) plus one check character, so a mistyped code is caught before
// any lookup and a valid code cannot be guessed.

const crypto = require("crypto");

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base 32
const CHECK_ALPHABET = ALPHABET + "*~$=U"; // 37 symbols for the mod-37 check character
const BODY_LENGTH = 16;

function encodeBase32(bytes) {
  let bits = 0;
  let value = 0;
  let out = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

function checkCharacter(body) {
  let remainder = 0;
  for (const ch of body) remainder = (remainder * 32 + ALPHABET.indexOf(ch)) % 37;
  return CHECK_ALPHABET[remainder];
}

/** A new code, stored and printed without separators: 17 characters. */
function newVerificationCode() {
  // Only issue codes whose check character is a letter or digit. The other five
  // mod-37 symbols (* ~ $ = U) are awkward to type and ~ and = cannot be held in
  // a QR code's alphanumeric mode. This keeps 32/37 of the code space.
  for (;;) {
    const body = encodeBase32(crypto.randomBytes(10)).slice(0, BODY_LENGTH);
    const check = checkCharacter(body);
    if (ALPHABET.includes(check)) return body + check;
  }
}

/** Typed or scanned input -> canonical code, or null when it cannot be one. */
function normalizeCode(input) {
  const cleaned = String(input || "")
    .toUpperCase()
    .replace(/[\s-]/g, "")
    .replace(/[IL]/g, "1")
    .replace(/O/g, "0");
  if (cleaned.length !== BODY_LENGTH + 1) return null;
  const body = cleaned.slice(0, BODY_LENGTH);
  if (![...body].every((ch) => ALPHABET.includes(ch))) return null;
  return checkCharacter(body) === cleaned[BODY_LENGTH] ? cleaned : null;
}

/** "ABCD-EFGH-JKMN-PQRS-T" for printing. */
function formatCode(code) {
  return String(code).replace(/(.{4})(?=.)/g, "$1-");
}

function publicBaseUrl() {
  return String(process.env.PUBLIC_BASE_URL || "https://www.drpaystub.net").replace(/\/+$/, "");
}

function verificationUrl(code) {
  return `${publicBaseUrl()}/verify/${code}`;
}

/** "HTTPS://DRPAYSTUB.NET/V/<CODE>": what the QR code holds (all QR alphanumeric characters). */
function shortVerificationUrl(code) {
  const host = publicBaseUrl().replace(/^https?:\/\//i, "").replace(/^www\./i, "");
  return `HTTPS://${host.toUpperCase()}/V/${code}`;
}

function sha256Hex(bytes) {
  return crypto.createHash("sha256").update(bytes).digest("hex");
}

/** "Jordan Example" -> "J. Example": enough to match an applicant, no more. */
function maskedName(fullName) {
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0];
  return `${parts[0][0].toUpperCase()}. ${parts[parts.length - 1]}`;
}

module.exports = {
  newVerificationCode,
  normalizeCode,
  formatCode,
  verificationUrl,
  shortVerificationUrl,
  publicBaseUrl,
  sha256Hex,
  maskedName,
  checkCharacter,
  ALPHABET,
};
