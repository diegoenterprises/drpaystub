"use strict";

// A pay statement produced here is the employer's own record rendered by
// Saurellius. These tests fail if a document ever claims to come from another
// company's payroll software, or carries text a reader cannot see.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const zlib = require("node:zlib");

const REPO_ROOT = path.resolve(__dirname, "..");
const renderer = require("../services/pdf-generator-pdfkit");

const THIRD_PARTY_OR_EVASION =
  /\b(ADP|Paychex|Gusto|QuickBooks|Intuit|Workday|Paylocity|Paycom|Paycor|TriNet|Rippling|UKG|Ceridian|Dayforce|Snappt|anti-?detection|undetect\w*)\b/i;

function fixture() {
  return {
    _generationTimestamp: "2026-11-27T18:00:00.000Z",
    company_name: "Ledger Street Bakery LLC",
    company_address: "100 Ledger Way Springfield, IL 62701",
    company_phone: "312-555-0100",
    company_ein: "12-3456789",
    employee_name: "Jordan Example",
    employee_address: "200 Record Street Springfield, IL 62702",
    employee_Id: "EMP-100",
    ssid: "XXX-XX-6789",
    maritial_status: "Single Taxpayers",
    state: "ILLINOIS",
    startDate: "11/14/2026",
    actualPayDate: "11/27/2026",
    date: "November 27, 2026",
    check_number: "100245",
    earnings_labels: ["Regular Earnings"],
    income: ["2500.00"],
    income_ytd: ["60000.00"],
    deduction_labels: ["Federal Income Tax", "Social Security", "Medicare", "IL State Income Tax"],
    deductions_current: ["216.15", "155.00", "36.25", "118.18"],
    deduction_ytd: ["5187.60", "3720.00", "870.00", "2836.32"],
    ytd_gross: "60000.00",
    ytd_netPay: "47386.08",
    currentTotal: "2500.00",
    currentDeductions: "525.58",
    net_pay: "1974.42",
  };
}

function decodedStreams(bytes) {
  const binary = bytes.toString("latin1");
  const out = [];
  const pattern = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  while ((match = pattern.exec(binary)) !== null) {
    const header = binary.slice(Math.max(0, match.index - 300), match.index);
    const payload = Buffer.from(match[1], "latin1");
    if (/\/FlateDecode/.test(header)) {
      try {
        out.push(zlib.inflateSync(payload).toString("latin1"));
      } catch (_) {
        // image streams are irrelevant to the text audit
      }
    } else {
      out.push(payload.toString("latin1"));
    }
  }
  return out.join("\n");
}

// PDFKit writes built-in-font text as hex strings inside TJ arrays.
function drawnText(content) {
  const pieces = [];
  for (const array of content.matchAll(/\[((?:<[0-9a-fA-F]*>|-?[\d.]+|\s)+)\]\s*TJ/g)) {
    let text = "";
    for (const hex of array[1].matchAll(/<([0-9a-fA-F]*)>/g)) {
      text += Buffer.from(hex[1], "hex").toString("latin1");
    }
    pieces.push(text);
  }
  return pieces.join("\n");
}

// PDFKit stores each Info entry as an indirect string object.
function infoValue(raw, key) {
  const direct = new RegExp(`/${key} \\(([^)]*)\\)`).exec(raw);
  if (direct) return direct[1];
  const reference = new RegExp(`/${key} (\\d+) 0 R`).exec(raw);
  if (!reference) return null;
  const object = new RegExp(`(?:^|\\n)${reference[1]} 0 obj\\n\\(([^)]*)\\)`).exec(raw);
  return object ? object[1] : null;
}

test("document metadata names Saurellius and no other payroll software", () => {
  assert.equal(renderer.DOCUMENT_METADATA.creator, "Saurellius");
  assert.match(renderer.DOCUMENT_METADATA.producer, /^Saurellius\b/);
  const info = renderer.documentInfo(fixture(), new Date("2026-11-27T18:00:00.000Z"));
  assert.equal(info.Producer, renderer.DOCUMENT_METADATA.producer);
  assert.equal(info.Creator, renderer.DOCUMENT_METADATA.creator);
  assert.equal(info.Author, renderer.DOCUMENT_METADATA.author);
  for (const value of Object.values(info)) {
    if (typeof value === "string") assert.doesNotMatch(value, THIRD_PARTY_OR_EVASION);
  }
  // The metadata never depends on the employer's name.
  const other = renderer.documentInfo({ ...fixture(), company_name: "Another Employer Inc" }, new Date());
  assert.equal(other.Producer, info.Producer);
  assert.equal(other.Creator, info.Creator);
  assert.equal(other.Author, info.Author);
});

test("no source file impersonates payroll software or advertises evading verification", () => {
  const files = [
    "services/pdf-generator-pdfkit.js",
    "services/email.service.js",
    "routes/paystub.js",
    "README.md",
  ];
  for (const file of files) {
    const source = fs.readFileSync(path.join(REPO_ROOT, file), "utf8");
    const lines = source.split("\n");
    lines.forEach((line, index) => {
      assert.doesNotMatch(line, THIRD_PARTY_OR_EVASION, `${file}:${index + 1}`);
    });
  }
  assert.equal(fs.existsSync(path.join(REPO_ROOT, "services/pdf-generator.js")), false);
  const rendererSource = fs.readFileSync(path.join(REPO_ROOT, "services/pdf-generator-pdfkit.js"), "utf8");
  // No near-invisible text: no sub-point font sizes, no near-zero opacity on text.
  assert.doesNotMatch(rendererSource, /fontSize\(\s*(?:0?\.\d+|1)\s*\)/);
  assert.doesNotMatch(rendererSource, /fillOpacity\(\s*0?\.00\d*\s*\)/);
  assert.doesNotMatch(rendererSource, /PAYROLL_PROFILES|getPayrollProfile/);
});

test("the rendered page shows its provenance and contains no hidden text", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stub-transparency-"));
  const previewPath = path.join(dir, "preview.pdf");
  await renderer.createHighResImage(previewPath, fixture(), 1);
  const bytes = fs.readFileSync(previewPath);
  const raw = bytes.toString("latin1");
  // Preview files are not encrypted, so the Info dictionary is readable.
  assert.equal(infoValue(raw, "Producer"), renderer.DOCUMENT_METADATA.producer);
  assert.equal(infoValue(raw, "Creator"), renderer.DOCUMENT_METADATA.creator);
  assert.equal(infoValue(raw, "Author"), renderer.DOCUMENT_METADATA.author);

  const content = decodedStreams(bytes);
  const text = drawnText(content);
  assert.ok(text.includes(renderer.PROVENANCE_LINE), "provenance line is drawn on the page");
  assert.ok(text.includes("Jordan Example"));
  assert.doesNotMatch(text, THIRD_PARTY_OR_EVASION);
  // Every font selection on the page is legible (at least 4 pt).
  const sizes = [...content.matchAll(/\/F\d+\s+([\d.]+)\s+Tf/g)].map((match) => Number(match[1]));
  assert.ok(sizes.length > 10);
  assert.ok(Math.min(...sizes) >= 4, `smallest font size is ${Math.min(...sizes)}`);
  fs.rmSync(dir, { recursive: true, force: true });
});

test("the purchased document is the same visible statement, password-protected", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "stub-final-"));
  const finalPath = path.join(dir, "final.pdf");
  const result = await renderer.generateSecurePDF(null, finalPath, fixture(), {
    template: 1,
    userPassword: "EXAMPLE678911142026",
  });
  assert.equal(result.producer, renderer.DOCUMENT_METADATA.producer);
  assert.equal(Object.hasOwn(result, "profile"), false);
  const raw = fs.readFileSync(finalPath).toString("latin1");
  assert.match(raw, /\/Encrypt /);
  assert.ok(fs.statSync(finalPath).size > 5000);
  fs.rmSync(dir, { recursive: true, force: true });
});
