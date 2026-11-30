"use strict";

// Tear lines and folds sit where standard letter-size Z-fold pressure-seal and
// bottom-check laser stock put them, and nothing printed runs into a strip
// that is torn off. Sources are listed with MAILER_GUIDES in the renderer.

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const zlib = require("node:zlib");

const renderer = require("../services/pdf-generator-pdfkit");
const { MAILER_GUIDES: G, STATEMENT_AREA, VOUCHER_AREA, fitTransform, statementBottom } = renderer;
const inch = (value) => value * 72;

test("perforations and folds are at the published stock positions", () => {
  assert.equal(G.pageWidth, inch(8.5));
  assert.equal(G.pageHeight, inch(11));
  assert.equal(G.sideStripLeft, inch(0.5)); // 1/2" left
  assert.equal(G.sideStripRight, inch(8)); // 1/2" right
  assert.equal(G.topStrip, inch(0.5)); // 1/2"
  assert.equal(G.foldUpper, inch(3 + 2 / 3)); // 3 2/3"
  assert.equal(G.stripAboveCheck, inch(6 + 5 / 6)); // 6 5/6"
  assert.equal(G.checkPerforation, inch(7 + 1 / 3)); // 7 1/3"
  assert.equal(G.stripBelowCheck, inch(7 + 5 / 6)); // 7 5/6"
});

test("folded in a Z, the top strip and the two strips at the lower fold land on the same edge", () => {
  // Panel 1 folds onto panel 2 about the upper fold; panel 3 onto panel 2 about the lower fold.
  const mirror = (axis, y) => 2 * axis - y;
  const topStripOnPanel2 = [mirror(G.foldUpper, 0), mirror(G.foldUpper, G.topStrip)].sort((a, b) => a - b);
  const lowerStripOnPanel2 = [mirror(G.checkPerforation, G.checkPerforation), mirror(G.checkPerforation, G.stripBelowCheck)].sort((a, b) => a - b);
  assert.deepEqual(topStripOnPanel2, [G.stripAboveCheck, G.checkPerforation]);
  assert.deepEqual(lowerStripOnPanel2, [G.stripAboveCheck, G.checkPerforation]);
});

test("the printed areas stay clear of every tear strip", () => {
  for (const area of [STATEMENT_AREA, VOUCHER_AREA]) {
    assert.ok(area.x >= G.sideStripLeft + 6);
    assert.ok(area.x + area.width <= G.sideStripRight - 6);
  }
  assert.ok(STATEMENT_AREA.y >= G.topStrip + 6);
  assert.ok(STATEMENT_AREA.bottom <= G.stripAboveCheck - 4);
  assert.ok(VOUCHER_AREA.y >= G.stripBelowCheck + 4);
  assert.ok(VOUCHER_AREA.bottom <= G.pageHeight - 4);
});

test("a long list of deductions is scaled to fit above the strips, never into them", () => {
  const many = { deduction_labels: Array.from({ length: 30 }, (_, i) => `Deduction ${i}`), earnings_labels: ["Regular", "Bonus"] };
  const bottom = statementBottom(many);
  const fit = fitTransform(STATEMENT_AREA, 30, 552, 14, bottom);
  assert.ok(14 * fit.scale + fit.ty >= STATEMENT_AREA.y - 0.01);
  assert.ok(bottom * fit.scale + fit.ty <= STATEMENT_AREA.bottom + 0.01);
  assert.ok(30 * fit.scale + fit.tx >= STATEMENT_AREA.x - 0.01);
  assert.ok(582 * fit.scale + fit.tx <= STATEMENT_AREA.x + STATEMENT_AREA.width + 0.01);
});

test("the rendered page draws the perforations at those positions", async () => {
  const output = path.join(os.tmpdir(), `tear-lines-${process.pid}.pdf`);
  try {
    await renderer.createHighResImage(output, {
      company_name: "Ledger Street Bakery LLC",
      employee_name: "Jordan Example",
      state: "TEXAS",
      earnings_labels: ["Regular Earnings"],
      income: ["1000.00"],
      income_ytd: ["1000.00"],
      deduction_labels: ["Federal Income Tax"],
      deductions_current: ["78.08"],
      deduction_ytd: ["78.08"],
      currentTotal: "1000.00",
      ytd_gross: "1000.00",
      net_pay: "921.92",
      ytd_netPay: "921.92",
    }, 1, { format: "mailer" });
    const binary = fs.readFileSync(output).toString("latin1");
    let content = "";
    for (const match of binary.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
      try {
        content += zlib.inflateSync(Buffer.from(match[1], "latin1")).toString("latin1") + "\n";
      } catch (_) {
        // images
      }
    }
    // PDFKit sets a page transform once, so coordinates are written from the top edge.
    const lines = [...content.matchAll(/\[3 2\] 0 d\s+([\d.]+) ([\d.]+) m\s+([\d.]+) ([\d.]+) l/g)].map((m) => m.slice(1).map(Number));
    const horizontalY = lines.filter((l) => l[1] === l[3]).map((l) => l[1]).sort((a, b) => a - b);
    const verticalX = lines.filter((l) => l[0] === l[2]).map((l) => l[0]).sort((a, b) => a - b);
    assert.deepEqual(horizontalY, [G.topStrip, G.stripAboveCheck, G.checkPerforation, G.stripBelowCheck]);
    assert.deepEqual(verticalX, [G.sideStripLeft, G.sideStripRight]);
  } finally {
    fs.rmSync(output, { force: true });
  }
});

test("the standard PDF has no mailer strips; the mailer PDF can leave the printed lines off for pre-perforated stock", async () => {
  const params = {
    company_name: "Ledger Street Bakery LLC", employee_name: "Jordan Example", state: "TEXAS",
    earnings_labels: ["Regular Earnings"], income: ["1000.00"], income_ytd: ["1000.00"],
    deduction_labels: [], deductions_current: [], deduction_ytd: [],
    currentTotal: "1000.00", ytd_gross: "1000.00", net_pay: "1000.00", ytd_netPay: "1000.00",
  };
  const perforations = async (options) => {
    const output = path.join(os.tmpdir(), `tear-lines-${process.pid}-${Math.random().toString(16).slice(2)}.pdf`);
    try {
      await renderer.createHighResImage(output, params, 1, options);
      const binary = fs.readFileSync(output).toString("latin1");
      let content = "";
      for (const match of binary.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) {
        try { content += zlib.inflateSync(Buffer.from(match[1], "latin1")).toString("latin1"); } catch (_) {}
      }
      return {
        mailerLines: (content.match(/\[3 2\] 0 d/g) || []).length,
        standardLine: /\[5 3\] 0 d\s+30 555 m/.test(content),
      };
    } finally {
      fs.rmSync(output, { force: true });
    }
  };
  assert.deepEqual(await perforations({ format: "standard" }), { mailerLines: 0, standardLine: true });
  assert.deepEqual(await perforations(undefined), { mailerLines: 0, standardLine: true });
  assert.deepEqual(await perforations({ format: "mailer" }), { mailerLines: 6, standardLine: false });
  assert.deepEqual(await perforations({ format: "mailer", printGuides: false }), { mailerLines: 0, standardLine: false });
});
