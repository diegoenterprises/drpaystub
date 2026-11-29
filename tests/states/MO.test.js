"use strict";

// Missouri withholding tests.
//
// Every expected value is an official Missouri Department of Revenue figure read on 2026-11-29:
//   * the worked example of the "2026 Missouri Withholding Tax Formula" (Form 4282 pp. 12-13),
//   * rows of the "2026 Missouri Income Tax Withholding Table" for MONTHLY and BI-WEEKLY payrolls
//     (both "Updated: 11/01/2025"), whose three amount columns are, left to right:
//       1. Single or Married Filing Combined - Spouse Works or Married Filing Separate
//       2. Head of Household
//       3. Married Filing Combined - Spouse Doesn't Work
//   * the cumulative "plus" amounts of the USDA NFC bulletin for Missouri (cross-check).
// The Department's tables print the formula result for the MIDPOINT of each wage bracket, so the
// bracket rows are reproduced by feeding the midpoint wage to the formula.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/MO/formula");
const pack = require("../../services/tax-engine/states/MO/2026");
const { D } = require("../../services/tax-engine/decimal");

const COLUMNS = ["single", "headOfHousehold", "marriedSpouseDoesNotWork"];

function withhold(periodWagesCents, payPeriodsPerYear, stateFilingStatus, extra = {}) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { stateFilingStatus, ...extra },
  });
}

test("MO 2026: rule pack metadata", () => {
  assert.equal(pack.stateCode, "MO");
  assert.equal(pack.stateName, "MISSOURI");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.effectiveFrom, "2026-01-01");
  assert.equal(pack.params.annualTaxTable.at(-1).rate, 0.047);
});

test("MO 2026: official worked example, annual figures (Withholding Tax Formula pp. 12-13: $35,000, married, spouse works)", () => {
  const out = withhold(3500000, 1, "marriedSpouseWorks");
  assert.equal(out.detail.annualWages, "35000.00");
  assert.equal(out.detail.standardDeduction, "16100.00");
  assert.equal(out.detail.taxableIncome, "18900.00"); // "Missouri Taxable Income 18,900.00"
  // "Annual Missouri Withholding 263.00 + $444.81 = $707.81"
  assert.equal(D(out.detail.annualTax).toFixed(2), "707.81");
});

test("MO 2026: official worked example, monthly withholding $707.81 / 12 = $59 (rounded to the nearest whole dollar)", () => {
  // $35,000 a year paid monthly is $2,916.67 a month.
  const out = withhold(291667, 12, "marriedSpouseWorks");
  assert.equal(out.withholdingCents, 5900);
  assert.equal(out.detail.perPeriodTaxRounded, "59.00");
});

test("MO 2026: full lower brackets are the Department's whole-dollar amounts (example pp. 12-13; NFC table 27/61/101/148/202/263)", () => {
  // Annual payroll, single: wages = standard deduction + bracket threshold.
  const expected = [
    [1348, 0],
    [2696, 27],
    [4044, 61],
    [5392, 101],
    [6740, 148],
    [8088, 202],
    [9436, 263],
  ];
  for (const [taxable, tax] of expected) {
    const out = withhold((16100 + taxable) * 100, 1, "single");
    assert.equal(out.withholdingCents, tax * 100, `taxable income ${taxable}`);
  }
});

// [at least, but less than, column 1, column 2, column 3]
const MONTHLY_ROWS = [
  [1500, 1530, 1, 0, 0],
  [1980, 2010, 16, 0, 0],
  [2490, 2520, 40, 10, 0],
  [2910, 2940, 59, 28, 3],
  [3480, 3510, 86, 55, 23],
  [3990, 4020, 110, 79, 47],
];

const BIWEEKLY_ROWS = [
  [700, 715, 1, 0, 0],
  [1000, 1015, 11, 1, 0],
  [1240, 1255, 23, 8, 0],
  [1495, 1510, 35, 20, 6],
  [1795, 1810, 49, 34, 20],
  [1990, 2005, 58, 43, 29],
  [2200, 2215, 68, 53, 39],
];

for (const [label, periods, rows] of [
  ["MONTHLY", 12, MONTHLY_ROWS],
  ["BI-WEEKLY", 26, BIWEEKLY_ROWS],
]) {
  for (const [atLeast, lessThan, ...amounts] of rows) {
    test(`MO 2026: Withholding Table ${label}, row ${atLeast}-${lessThan} (all three filing-status columns, bracket midpoint)`, () => {
      const midpointCents = ((atLeast + lessThan) / 2) * 100;
      COLUMNS.forEach((status, index) => {
        const out = withhold(midpointCents, periods, status);
        assert.equal(out.withholdingCents, amounts[index] * 100, `${status} column`);
      });
    });
  }
}

test("MO 2026: Withholding Table MONTHLY, last row '4,890 AND OVER' = 152 / 120 / 89 at $4,890", () => {
  assert.equal(withhold(489000, 12, "single").withholdingCents, 15200);
  assert.equal(withhold(489000, 12, "headOfHousehold").withholdingCents, 12000);
  assert.equal(withhold(489000, 12, "marriedSpouseDoesNotWork").withholdingCents, 8900);
});

test("MO 2026: Withholding Table BI-WEEKLY, last row '2,530 AND OVER' = 83 / 68 / 54 at $2,530", () => {
  assert.equal(withhold(253000, 26, "single").withholdingCents, 8300);
  assert.equal(withhold(253000, 26, "headOfHousehold").withholdingCents, 6800);
  assert.equal(withhold(253000, 26, "marriedSpouseDoesNotWork").withholdingCents, 5400);
});

test("MO 2026: high wages follow the table instruction '4.7 percent of the excess over 4,890 plus' (monthly, within $1)", () => {
  // The table's "plus" amounts (152 / 120 / 89) are already rounded to whole dollars, so the
  // instruction can differ from the exact formula by up to one dollar; the formula is the rule.
  const bases = { single: 152, headOfHousehold: 120, marriedSpouseDoesNotWork: 89 };
  for (const monthly of [7500, 10000, 25000, 100000]) {
    for (const status of COLUMNS) {
      const tableInstruction = bases[status] + 0.047 * (monthly - 4890);
      const out = withhold(monthly * 100, 12, status);
      assert.ok(
        Math.abs(out.withholdingCents / 100 - tableInstruction) <= 1,
        `${status} at $${monthly}: ${out.withholdingCents / 100} vs table instruction ${tableInstruction.toFixed(2)}`
      );
      assert.equal(out.withholdingCents % 100, 0, "whole dollars");
    }
  }
});

test("MO 2026: rounding rule (1-49 cents down, 50-99 cents up) on the annual payroll", () => {
  // Taxable income 9,936.00 -> 263 + 4.7% x 500.00 = 286.50 -> $287.
  assert.equal(withhold((16100 + 9936) * 100, 1, "single").withholdingCents, 28700);
  // Taxable income 9,935.79 -> 263 + 4.7% x 499.79 = 286.49 -> $286.
  assert.equal(withhold((16100 + 9935) * 100 + 79, 1, "single").withholdingCents, 28600);
});

test("MO 2026: Single, Married Spouse Works and Married Filing Separate share one standard deduction", () => {
  for (const cents of [150000, 292500, 489000, 900000]) {
    const single = withhold(cents, 12, "single").withholdingCents;
    assert.equal(withhold(cents, 12, "marriedSpouseWorks").withholdingCents, single);
    assert.equal(withhold(cents, 12, "marriedFilingSeparate").withholdingCents, single);
  }
});

test("MO 2026: wizard facts only, single (table MONTHLY row 2,910-2,940 column 1)", () => {
  const out = compute(pack.params, { periodWagesCents: 292500, payPeriodsPerYear: 12, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(out.withholdingCents, 5900);
  assert.equal(out.detail.stateFilingStatus, "single");
  assert.deepEqual(out.localComponents, []);
});

test("MO 2026: wizard facts only, married filing jointly maps to 'Married (Spouse does not work)' (row 2,910-2,940 column 3)", () => {
  const out = compute(pack.params, { periodWagesCents: 292500, payPeriodsPerYear: 12, filingStatus: "marriedJoint", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(out.withholdingCents, 300);
  assert.equal(out.detail.stateFilingStatus, "marriedSpouseDoesNotWork");
  assert.equal(out.detail.standardDeduction, "32200.00");
  assert.ok(out.assumptions.some((line) => /Spouse does not work/.test(line)));
});

test("MO 2026: wizard facts only, head of household (row 2,910-2,940 column 2) and married filing separately (column 1)", () => {
  const base = { periodWagesCents: 292500, payPeriodsPerYear: 12, dependents: 0, age65OrBlindCount: 0 };
  assert.equal(compute(pack.params, { ...base, filingStatus: "headOfHousehold" }).withholdingCents, 2800);
  assert.equal(compute(pack.params, { ...base, filingStatus: "marriedSeparate" }).withholdingCents, 5900);
});

test("MO 2026: dependents and age-65/blind counts do not change Missouri withholding (no allowances on Form MO W-4)", () => {
  const base = { periodWagesCents: 199750, payPeriodsPerYear: 26, filingStatus: "single" };
  const plain = compute(pack.params, { ...base, dependents: 0, age65OrBlindCount: 0 });
  const loaded = compute(pack.params, { ...base, dependents: 4, age65OrBlindCount: 2 });
  assert.equal(plain.withholdingCents, 5800); // BI-WEEKLY row 1,990-2,005 column 1
  assert.equal(loaded.withholdingCents, 5800);
  assert.ok(loaded.assumptions.some((line) => /no allowances/.test(line)));
});

test("MO 2026: default certificate", () => {
  const facts = { dependents: 2, age65OrBlindCount: 1 };
  assert.equal(defaultCertificate(pack.params, { ...facts, filingStatus: "single" }).stateFilingStatus, "single");
  assert.equal(defaultCertificate(pack.params, { ...facts, filingStatus: "marriedJoint" }).stateFilingStatus, "marriedSpouseDoesNotWork");
  assert.equal(defaultCertificate(pack.params, { ...facts, filingStatus: "marriedSeparate" }).stateFilingStatus, "marriedFilingSeparate");
  assert.equal(defaultCertificate(pack.params, { ...facts, filingStatus: "headOfHousehold" }).stateFilingStatus, "headOfHousehold");
});

test("MO 2026: Form MO W-4 line 2 additional withholding, line 3 reduced withholding, line 4 exempt", () => {
  // Formula amount is $59 (MONTHLY row 2,910-2,940 column 1).
  assert.equal(withhold(292500, 12, "single", { additionalWithholdingCents: 2500 }).withholdingCents, 8400);
  assert.equal(withhold(292500, 12, "single", { reducedWithholdingCents: 2000 }).withholdingCents, 2000);
  assert.equal(withhold(292500, 12, "single", { exempt: true }).withholdingCents, 0);
});

test("MO 2026: zero and very low wages withhold nothing; every pay frequency is supported", () => {
  for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
    assert.equal(withhold(0, periods, "single").withholdingCents, 0);
    // $16,100 a year is exactly the standard deduction.
    const out = withhold(Math.floor(1610000 / periods), periods, "single");
    assert.equal(out.withholdingCents, 0);
  }
  // Withholding never exceeds the wages it is taken from.
  assert.equal(withhold(1000, 12, "single", { additionalWithholdingCents: 5000 }).withholdingCents, 1000);
});

test("MO 2026: an unknown Form MO W-4 status is rejected", () => {
  assert.throws(() => withhold(100000, 12, "widowed"), /stateFilingStatus/);
});
