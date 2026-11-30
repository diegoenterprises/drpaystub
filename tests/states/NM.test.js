"use strict";

// New Mexico wage withholding tests.
//
// Source: FYI-104 "New Mexico Withholding Tax", Rev. 11/2025, effective January 1, 2026.
// FYI-104 prints one worked example (p. 2) and percentage-method Tables 1-8 (pp. 5-8); it has
// no wage-bracket tables. Tests therefore use the official example plus single rows of the
// official tables, with the row quoted in the test title so the arithmetic can be redone by
// hand. Expected values were computed independently of formula.js with exact fractions.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/NM/formula");
const pack = require("../../services/tax-engine/states/NM/2026");

function run(periodWagesCents, payPeriodsPerYear, filingStatus, extra = {}) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus,
    dependents: 0,
    age65OrBlindCount: 0,
    ...extra,
  });
}

// ------------------------------------------------------- official example

test("NM 2026: official example (FYI-104 p. 2), married, weekly $1,000, Table 1(b) row over $790: $12.77 + 4.3% of $210 = $21.80", () => {
  const out = run(100000, 52, "marriedJoint", { certificate: { table: "married" } });
  assert.equal(out.withholdingCents, 2180);
  assert.equal(out.detail.excessOverRow, "210");
  assert.equal(out.detail.rowBase, "12.77");
});

test("NM 2026: official example (FYI-104 p. 2) with the $20.00 additional withholding requested by the employee: $41.80", () => {
  const out = run(100000, 52, "marriedJoint", {
    certificate: { table: "married", additionalWithholdingCents: 2000 },
  });
  assert.equal(out.withholdingCents, 4180);
});

// ------------------------------------------------ rows of the official tables

test("NM 2026: Table 1(a) WEEKLY single, $1,000, row over $799 not over $1,126: $22.41 + 4.7% of $201 = $31.86", () => {
  assert.equal(run(100000, 52, "single", { certificate: { table: "single" } }).withholdingCents, 3186);
});

test("NM 2026: Table 2(a) BI-WEEKLY single, $2,000, row over $1,598 not over $2,252: $44.83 + 4.7% of $402 = $63.72", () => {
  assert.equal(run(200000, 26, "single", { certificate: { table: "single" } }).withholdingCents, 6372);
});

test("NM 2026: Table 2(b) BI-WEEKLY married, $3,000, row over $2,542 not over $3,927: $66.88 + 4.7% of $458 = $88.41", () => {
  assert.equal(run(300000, 26, "marriedJoint", { certificate: { table: "married" } }).withholdingCents, 8841);
});

test("NM 2026: Table 2(c) BI-WEEKLY head of household, $1,500, row over $1,426 not over $2,041: $25.54 + 4.3% of $74 = $28.72", () => {
  assert.equal(run(150000, 26, "headOfHousehold", { certificate: { table: "headOfHousehold" } }).withholdingCents, 2872);
});

test("NM 2026: Table 3(c) SEMI-MONTHLY head of household, $2,500, row over $2,211 not over $2,586: $56.33 + 4.3% of $289 = $68.76", () => {
  assert.equal(run(250000, 24, "headOfHousehold", { certificate: { table: "headOfHousehold" } }).withholdingCents, 6876);
});

test("NM 2026: Table 3(b) SEMI-MONTHLY married, $2,291.67, row over $1,713 not over $2,379: $27.67 + 4.3% of $578.67 = $52.55", () => {
  assert.equal(run(229167, 24, "marriedJoint", { certificate: { table: "married" } }).withholdingCents, 5255);
});

test("NM 2026: Table 4(a) MONTHLY single, $2,500, row over $2,046 not over $2,796: $36.21 + 4.3% of $454 = $55.73", () => {
  assert.equal(run(250000, 12, "single", { certificate: { table: "single" } }).withholdingCents, 5573);
});

test("NM 2026: Table 4(c) MONTHLY head of household, $5,000, row over $4,423 not over $5,173: $112.67 + 4.3% of $577 = $137.48", () => {
  assert.equal(run(500000, 12, "headOfHousehold", { certificate: { table: "headOfHousehold" } }).withholdingCents, 13748);
});

test("NM 2026: Table 4(b) MONTHLY married, high wages $30,000, top row over $27,592: $1,218.67 + 5.9% of $2,408 = $1,360.74", () => {
  assert.equal(run(3000000, 12, "marriedJoint", { certificate: { table: "married" } }).withholdingCents, 136074);
});

test("NM 2026: Table 5(b) QUARTERLY married, $20,000, row over $16,525 not over $25,525: $434.75 + 4.7% of $3,475 = $598.08", () => {
  assert.equal(run(2000000, 4, "marriedJoint", { certificate: { table: "married" } }).withholdingCents, 59808);
});

test("NM 2026: Table 6(a) SEMI-ANNUAL single, $40,000, row over $37,275 not over $109,025: $1,358.25 + 4.9% of $2,725 = $1,491.78", () => {
  assert.equal(run(4000000, 2, "single", { certificate: { table: "single" } }).withholdingCents, 149178);
});

test("NM 2026: Table 7 ANNUAL, $100,000: (a) single $2,716.50 + 4.9% of $25,450 = $3,963.55; (b) married $1,739.00 + 4.7% of $33,900 = $3,332.30; (c) head of household $3,431.00 + 4.7% of $1,925 = $3,521.48", () => {
  assert.equal(run(10000000, 1, "single", { certificate: { table: "single" } }).withholdingCents, 396355);
  assert.equal(run(10000000, 1, "marriedJoint", { certificate: { table: "married" } }).withholdingCents, 333230);
  assert.equal(run(10000000, 1, "headOfHousehold", { certificate: { table: "headOfHousehold" } }).withholdingCents, 352148);
});

test("NM 2026: Table 8 DAILY or MISCELLANEOUS: (a) single $200, row over $159.80: $4.48 + 4.7% of $40.20 = $6.37; (c) head of household $500, row over $431.10: $15.73 + 4.9% of $68.90 = $19.11", () => {
  assert.equal(run(20000, 260, "single", { certificate: { table: "single" } }).withholdingCents, 637);
  assert.equal(run(50000, 260, "headOfHousehold", { certificate: { table: "headOfHousehold" } }).withholdingCents, 1911);
});

test("NM 2026: Table 1(a) WEEKLY single, low wages: not over $155 is zero; $200 is 1.5% of $45 = $0.68", () => {
  assert.equal(run(15000, 52, "single", { certificate: { table: "single" } }).withholdingCents, 0);
  assert.equal(run(15500, 52, "single", { certificate: { table: "single" } }).withholdingCents, 0);
  assert.equal(run(20000, 52, "single", { certificate: { table: "single" } }).withholdingCents, 68);
});

test("NM 2026: Table 1(a) WEEKLY single, top bracket: $4,193.00 is still 'not over $4,193' ($52.24 + 4.9% of $2,759 = $187.43); $10,000 is $187.46 + 5.9% of $5,807 = $530.07", () => {
  assert.equal(run(419300, 52, "single", { certificate: { table: "single" } }).withholdingCents, 18743);
  assert.equal(run(419301, 52, "single", { certificate: { table: "single" } }).withholdingCents, 18746);
  assert.equal(run(1000000, 52, "single", { certificate: { table: "single" } }).withholdingCents, 53007);
});

test("NM 2026: Table 3 SEMI-MONTHLY misprint: taxed rows start over $335 / $671 / $503 (not the printed 'Not Over $304 / $608 / $456')", () => {
  // Single: $320 lies between the stale $304 and the first taxed row ($335): zero.
  assert.equal(run(32000, 24, "single", { certificate: { table: "single" } }).withholdingCents, 0);
  // Single: $400 is 1.5% of ($400 - $335) = $0.975 -> $0.98.
  assert.equal(run(40000, 24, "single", { certificate: { table: "single" } }).withholdingCents, 98);
  assert.equal(run(65000, 24, "marriedJoint", { certificate: { table: "married" } }).withholdingCents, 0);
  assert.equal(run(50000, 24, "headOfHousehold", { certificate: { table: "headOfHousehold" } }).withholdingCents, 0);
  assert.equal(pack.params.tables[24].single[0].over, 335);
  assert.equal(pack.params.tables[24].married[0].over, 671);
  assert.equal(pack.params.tables[24].headOfHousehold[0].over, 503);
});

// --------------------------------------------- structure of the rule pack

test("NM 2026: Tables 1-6 and 8 equal Table 7 (annual) divided by the pay periods, as FYI-104 prints them", () => {
  // Thresholds are rounded to the nearest dollar (nearest 10 cents in Table 8) and base
  // amounts to the cent. Integer arithmetic in tenths of a cent avoids binary rounding.
  const annual = pack.params.tables[1];
  const roundHalfUp = (numerator, denominator) => Math.floor((2 * numerator + denominator) / (2 * denominator));
  for (const periods of [52, 26, 24, 12, 4, 2, 260]) {
    for (const status of ["single", "married", "headOfHousehold"]) {
      const rows = pack.params.tables[periods][status];
      assert.equal(rows.length, 9);
      rows.forEach((row, index) => {
        const annualRow = annual[status][index];
        const overTenths = Math.round(row.over * 10);
        const expectedOverTenths =
          periods === 260 ? roundHalfUp(annualRow.over * 10, periods) : roundHalfUp(annualRow.over, periods) * 10;
        assert.equal(overTenths, expectedOverTenths, `${periods}/${status}/row ${index} over`);
        const baseCents = Math.round(row.base * 100);
        const expectedBaseCents = roundHalfUp(Math.round(annualRow.base * 100), periods);
        assert.equal(baseCents, expectedBaseCents, `${periods}/${status}/row ${index} base`);
        assert.equal(row.rate, annualRow.rate);
        assert.equal(row.notOver, index < 8 ? rows[index + 1].over : null);
      });
    }
  }
});

test("NM 2026: Table 7 reflects the six-rate structure in force since 2025 (1.5 / 3.2 / 4.3 / 4.7 / 4.9 / 5.9%) on top of the zero bracket", () => {
  const rates = pack.params.tables[1].single.map((row) => row.rate);
  assert.deepEqual(rates, [0.015, 0.032, 0.032, 0.043, 0.043, 0.047, 0.047, 0.049, 0.059]);
  assert.deepEqual(
    [pack.params.tables[1].single[0].over, pack.params.tables[1].married[0].over, pack.params.tables[1].headOfHousehold[0].over],
    [8050, 16100, 12075]
  );
  // Top bracket starts $210,000 (single) / $315,000 (married, head of household) above the zero bracket.
  assert.equal(pack.params.tables[1].single[8].over - 8050, 210000);
  assert.equal(pack.params.tables[1].married[8].over - 16100, 315000);
  assert.equal(pack.params.tables[1].headOfHousehold[8].over - 12075, 315000);
});

test("NM 2026: cross-check against the USDA NFC annualized formula (bulletin NFC-26-1776874663) stays within 5 cents per pay period", () => {
  // NFC: annualize, apply the annual table, divide by the pay dates. FYI-104's period tables
  // round each threshold to a whole dollar and each base to a cent, so the two can differ by at
  // most 0.5 x 5.9% + 0.5 cent per period.
  const annual = pack.params.tables[1];
  const tableFor = { single: "single", marriedJoint: "married", headOfHousehold: "headOfHousehold" };
  const nfcCentsPerPeriod = (status, periodWagesCents, periods) => {
    const annualCents = periodWagesCents * periods;
    let selected = null;
    for (const row of annual[tableFor[status]]) if (annualCents > row.over * 100) selected = row;
    if (!selected) return 0;
    const annualTaxCents = selected.base * 100 + (annualCents - selected.over * 100) * selected.rate;
    return annualTaxCents / periods;
  };
  for (const status of Object.keys(tableFor)) {
    for (const periods of [52, 26, 24, 12, 4, 2, 260]) {
      for (const annualWage of [9000, 15000, 22000, 30000, 42000, 60000, 90000, 135000, 250000, 400000]) {
        const periodWagesCents = Math.round((annualWage * 100) / periods);
        const ours = run(periodWagesCents, periods, status).withholdingCents;
        const nfc = nfcCentsPerPeriod(status, periodWagesCents, periods);
        assert.ok(
          Math.abs(ours - nfc) <= 5,
          `${status}/${periods}/$${annualWage}: FYI-104 table ${ours} vs NFC ${nfc.toFixed(2)} cents`
        );
      }
    }
  }
});

// ------------------------------------------------ wizard-default mapping

test("NM 2026 default mapping: wizard single uses sub-table (a) and marriedJoint sub-table (b)", () => {
  const single = run(200000, 26, "single");
  assert.equal(single.withholdingCents, 6372);
  assert.equal(single.detail.table, "single");
  const married = run(300000, 26, "marriedJoint");
  assert.equal(married.withholdingCents, 8841);
  assert.equal(married.detail.table, "married");
  assert.ok(single.assumptions.some((line) => /For New Mexico State Withholding Only/.test(line)));
});

test("NM 2026 default mapping: wizard headOfHousehold uses sub-table (c); marriedSeparate uses the single table", () => {
  const hoh = run(500000, 12, "headOfHousehold");
  assert.equal(hoh.withholdingCents, 13748);
  assert.equal(hoh.detail.table, "headOfHousehold");
  const separate = run(200000, 26, "marriedSeparate");
  assert.equal(separate.withholdingCents, 6372);
  assert.equal(separate.detail.table, "single");
});

test("NM 2026 default mapping: dependents and age-65/blind counts do not change withholding", () => {
  const base = run(100000, 52, "marriedJoint");
  const withFacts = run(100000, 52, "marriedJoint", { dependents: 4, age65OrBlindCount: 2 });
  assert.equal(base.withholdingCents, 2180);
  assert.equal(withFacts.withholdingCents, 2180);
  assert.ok(withFacts.assumptions.some((line) => /Dependents/.test(line)));
});

test("NM 2026: zero wages and exempt employees withhold zero; defaultCertificate maps each status", () => {
  assert.equal(run(0, 26, "single").withholdingCents, 0);
  assert.equal(run(200000, 26, "single", { certificate: { exempt: true } }).withholdingCents, 0);
  const facts = { dependents: 0, age65OrBlindCount: 0 };
  assert.equal(defaultCertificate(pack.params, { filingStatus: "single", ...facts }).table, "single");
  assert.equal(defaultCertificate(pack.params, { filingStatus: "marriedSeparate", ...facts }).table, "single");
  assert.equal(defaultCertificate(pack.params, { filingStatus: "marriedJoint", ...facts }).table, "married");
  assert.equal(defaultCertificate(pack.params, { filingStatus: "headOfHousehold", ...facts }).table, "headOfHousehold");
});

test("NM 2026: a married employee who elected the higher single rate federally uses the single table (FYI-104 p. 4 note)", () => {
  const out = run(100000, 52, "marriedJoint", { certificate: { table: "single" } });
  assert.equal(out.withholdingCents, 3186);
});

test("NM 2026: an unknown certificate table or invalid additional amount falls back to the defaults and never throws", () => {
  const out = run(200000, 26, "single", { certificate: { table: "bogus", additionalWithholdingCents: -100 } });
  assert.equal(out.withholdingCents, 6372);
  assert.equal(out.detail.table, "single");
  assert.ok(out.assumptions.some((line) => /Unknown certificate table/.test(line)));
});
