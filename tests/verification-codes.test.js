"use strict";
const test = require("node:test");
const assert = require("node:assert");
const QRCode = require("qrcode");
const v = require("../services/verification");

test("issued codes: 17 characters, Crockford body, letter-or-digit check, valid", () => {
  for (let i = 0; i < 5000; i++) {
    const code = v.newVerificationCode();
    assert.strictEqual(code.length, 17);
    for (const ch of code) assert.ok(v.ALPHABET.includes(ch), `${code} has ${ch}`);
    assert.strictEqual(v.normalizeCode(code), code);
  }
});

test("every issued code's QR text fits alphanumeric mode", async () => {
  for (let i = 0; i < 300; i++) {
    const text = v.shortVerificationUrl(v.newVerificationCode());
    assert.match(text, /^[0-9A-Z $%*+\-./:]+$/);
    await QRCode.toBuffer([{ data: text, mode: "alphanumeric" }], { errorCorrectionLevel: "Q" });
  }
});

test("normalize accepts dashes, spaces, lower case and I/L/O look-alikes", () => {
  const code = v.newVerificationCode();
  const typed = v.formatCode(code).toLowerCase().replace(/1/g, "l").replace(/0/g, "o");
  assert.strictEqual(v.normalizeCode(typed), code);
  assert.strictEqual(v.normalizeCode(` ${v.formatCode(code)} `), code);
});

test("single substitutions and adjacent swaps are rejected", () => {
  const code = v.newVerificationCode();
  for (let i = 0; i < 17; i++) {
    for (const ch of v.ALPHABET) {
      if (ch === code[i]) continue;
      const bad = code.slice(0, i) + ch + code.slice(i + 1);
      assert.strictEqual(v.normalizeCode(bad), null, bad);
    }
  }
  for (let i = 0; i < 15; i++) {
    if (code[i] === code[i + 1]) continue;
    const swapped = code.slice(0, i) + code[i + 1] + code[i] + code.slice(i + 2);
    assert.strictEqual(v.normalizeCode(swapped), null, swapped);
  }
});

test("wrong length and junk are rejected", () => {
  assert.strictEqual(v.normalizeCode(""), null);
  assert.strictEqual(v.normalizeCode("ABC"), null);
  assert.strictEqual(v.normalizeCode("../../etc/passwd"), null);
  assert.strictEqual(v.normalizeCode(v.newVerificationCode() + "0"), null);
});

test("short URL drops www and upper-cases the host", () => {
  const prev = process.env.PUBLIC_BASE_URL;
  process.env.PUBLIC_BASE_URL = "https://www.drpaystub.net/";
  assert.strictEqual(v.shortVerificationUrl("ABC"), "HTTPS://DRPAYSTUB.NET/V/ABC");
  assert.strictEqual(v.verificationUrl("ABC"), "https://www.drpaystub.net/verify/ABC");
  if (prev === undefined) delete process.env.PUBLIC_BASE_URL; else process.env.PUBLIC_BASE_URL = prev;
});

test("masked name shows first initial and last name only", () => {
  assert.strictEqual(v.maskedName("jordan a example"), "J. example");
  assert.strictEqual(v.maskedName("Cher"), "Cher");
  assert.strictEqual(v.maskedName(""), "");
});
