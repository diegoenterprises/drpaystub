"use strict";

// Louisiana withholding tests.
// Source of every expected value: Form R-1306 (1/26) "Louisiana Withholding Tables and
// Formulas - Effective on or after January 1, 2026" (Louisiana Department of Revenue),
// the same formulas and tables adopted in LAC 61:I.1501 (Emergency Rule 2601#014, effective
// January 1, 2026; final Rule LR 52:749-758, May 20, 2026).
//
// The wage-bracket tables print the formula result at the midpoint of each salary range
// (for example 990.01 - 1,010.00 is computed on 1,000.00), in dollars and cents, so the
// formula reproduces every table cell exactly when it is given the midpoint salary.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/LA/formula");
const pack = require("../../services/tax-engine/states/LA/2026");

const PERIODS = { daily: 260, weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12, annual: 1 };

function withhold(periodDollars, periods, claim, extra = {}) {
  return compute(pack.params, {
    periodWagesCents: Math.round(periodDollars * 100),
    payPeriodsPerYear: periods,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { standardDeductionClaim: claim, ...extra },
  }).withholdingCents;
}

test("LA 2026: rule pack carries the R-1306 (1/26) numbers", () => {
  assert.equal(pack.stateCode, "LA");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.effectiveFrom, "2026-01-01");
  assert.equal(pack.params.withholdingRate, 0.0309);
  assert.equal(pack.params.standardDeduction.singleOrMarriedSeparate, 12875);
  assert.equal(pack.params.standardDeduction.jointSurvivingSpouseOrHeadOfHousehold, 25750);
  // The official Daily table is computed with 260 pay periods (see the daily rows below).
  assert.equal(pack.params.dailyPayPeriodsInFormula, 260);
});

test('LA 2026: R-1306 p. 2 Example 1 - claims "1", weekly, paid $700 -> $13.98', () => {
  // W = (700 - (12,875/52)) * .0309 = (700 - 247.60) * .0309 = 452.40 * .0309 = 13.98
  const out = compute(pack.params, {
    periodWagesCents: 70000,
    payPeriodsPerYear: 52,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { standardDeductionClaim: 1 },
  });
  assert.equal(out.withholdingCents, 1398);
  assert.equal(out.detail.annualStandardDeduction, "12875");
  assert.equal(out.detail.annualWages, "36400");
});

test('LA 2026: R-1306 p. 2 Example 2 - claims "2", bi-weekly, paid $4,600 -> $111.54', () => {
  // W = (4,600 - (25,750/26)) * .0309 = (4,600 - 990.38) * .0309 = 3,609.62 * .0309 = 111.54
  const out = compute(pack.params, {
    periodWagesCents: 460000,
    payPeriodsPerYear: 26,
    filingStatus: "marriedJoint",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { standardDeductionClaim: 2 },
  });
  assert.equal(out.withholdingCents, 11154);
  assert.equal(out.detail.annualStandardDeduction, "25750");
  assert.equal(out.detail.annualWages, "119600");
});

// [table, salary range as printed, midpoint salary, column 0, column 1, column 2]
const TABLE_ROWS = [
  ["daily", "0.00 - 10.00", 5, 0.15, 0, 0],
  ["daily", "50.01 - 52.00", 51, 1.58, 0.05, 0],
  ["daily", "192.01 - 194.00", 193, 5.96, 4.43, 2.9],
  ["daily", "380.01 - 382.00", 381, 11.77, 10.24, 8.71],
  ["daily", "384.01 - 386.00 (last row)", 385, 11.9, 10.37, 8.84],
  ["weekly", "0.00 - 50.00", 25, 0.77, 0, 0],
  ["weekly", "490.01 - 510.00", 500, 15.45, 7.8, 0.15],
  ["weekly", "990.01 - 1,010.00", 1000, 30.9, 23.25, 15.6],
  ["weekly", "1,910.01 - 1,930.00", 1920, 59.33, 51.68, 44.03],
  ["weekly", "1,930.01 - 1,950.00 (last row)", 1940, 59.95, 52.3, 44.64],
  ["biweekly", "0.00 - 100.00", 50, 1.55, 0, 0],
  ["biweekly", "980.01 - 1,020.00", 1000, 30.9, 15.6, 0.3],
  ["biweekly", "1,940.01 - 1,980.00", 1960, 60.56, 45.26, 29.96],
  ["biweekly", "3,820.01 - 3,860.00", 3840, 118.66, 103.35, 88.05],
  ["biweekly", "3,860.01 - 3,900.00 (last row)", 3880, 119.89, 104.59, 89.29],
  ["semimonthly", "0.00 - 100.00", 50, 1.55, 0, 0],
  ["semimonthly", "1,100.01 - 1,140.00", 1120, 34.61, 18.03, 1.45],
  ["semimonthly", "2,100.01 - 2,140.00", 2120, 65.51, 48.93, 32.35],
  ["semimonthly", "4,140.01 - 4,180.00", 4160, 128.54, 111.97, 95.39],
  ["semimonthly", "4,180.01 - 4,220.00 (last row)", 4200, 129.78, 113.2, 96.63],
  ["monthly", "0.00 - 200.00", 100, 3.09, 0, 0],
  ["monthly", "2,120.01 - 2,200.00", 2160, 66.74, 33.59, 0.44],
  ["monthly", "4,120.01 - 4,200.00", 4160, 128.54, 95.39, 62.24],
  ["monthly", "8,280.01 - 8,360.00", 8320, 257.09, 223.93, 190.78],
  ["monthly", "8,360.01 - 8,440.00 (last row)", 8400, 259.56, 226.41, 193.25],
  ["annual", "0.00 - 2,500.00", 1250, 38.63, 0, 0],
  ["annual", "50,100.01 - 50,500.00", 50300, 1554.27, 1156.43, 758.6],
  ["annual", "100,100.01 - 100,500.00 (last row)", 100300, 3099.27, 2701.43, 2303.6],
];

for (const [table, range, midpoint, col0, col1, col2] of TABLE_ROWS) {
  test(`LA 2026: R-1306 ${table} table, row ${range}, columns 0 / 1 / 2`, () => {
    const periods = PERIODS[table];
    assert.equal(withhold(midpoint, periods, 0), Math.round(col0 * 100), "column 0 (no standard deduction)");
    assert.equal(withhold(midpoint, periods, 1), Math.round(col1 * 100), "column 1 (single / married-separate)");
    assert.equal(withhold(midpoint, periods, 2), Math.round(col2 * 100), "column 2 (married-joint / QSS / head of household)");
  });
}

test("LA 2026: formula with quarterly and semiannual pay periods (N = 4 and N = 2)", () => {
  // Quarterly $12,575, claim 1: (12,575 - 12,875/4) * .0309 = 9,356.25 * .0309 = 289.108125 -> 289.11
  assert.equal(withhold(12575, 4, 1), 28911);
  // Semiannual $25,150, claim 2: (25,150 - 25,750/2) * .0309 = 12,275 * .0309 = 379.2975 -> 379.30
  assert.equal(withhold(25150, 2, 2), 37930);
});

test("LA 2026: wages above the tables use the same formula", () => {
  // Monthly $25,000, claim 2: (25,000 - 25,750/12) * .0309 = 22,854.166667 * .0309 = 706.19375 -> 706.19
  assert.equal(withhold(25000, 12, 2), 70619);
  // Weekly $5,000, claim 1: (5,000 - 12,875/52) * .0309 = 4,752.403846 * .0309 = 146.849279 -> 146.85
  assert.equal(withhold(5000, 52, 1), 14685);
  // Annual $1,000,000, claim 0: 1,000,000 * .0309 = 30,900.00
  assert.equal(withhold(1000000, 1, 0), 3090000);
});

test("LA 2026: a negative variable is treated as zero and zero wages withhold zero", () => {
  // Weekly $200 with claim 1: 200 - 247.60 is negative -> W = 0.
  assert.equal(withhold(200, 52, 1), 0);
  assert.equal(withhold(0, 52, 0), 0);
  assert.equal(withhold(0, 26, 2), 0);
});

test("LA 2026: Form L-4 Line 7 adjustment increases or decreases the formula amount, never below zero", () => {
  assert.equal(withhold(700, 52, 1, { additionalWithholdingCents: 1000 }), 2398);
  assert.equal(withhold(700, 52, 1, { additionalWithholdingCents: -500 }), 898);
  assert.equal(withhold(700, 52, 1, { additionalWithholdingCents: -5000 }), 0);
  assert.equal(withhold(700, 52, 1, { exempt: true }), 0);
});

test("LA 2026: wizard facts only - single maps to Block A 1 (Example 1 amount)", () => {
  const out = compute(pack.params, {
    periodWagesCents: 70000,
    payPeriodsPerYear: 52,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(out.withholdingCents, 1398);
  assert.equal(out.detail.standardDeductionClaim, "1");
  assert.ok(out.assumptions.length > 0);
});

test("LA 2026: wizard facts only - married filing jointly maps to Block A 2 (Example 2 amount)", () => {
  const out = compute(pack.params, {
    periodWagesCents: 460000,
    payPeriodsPerYear: 26,
    filingStatus: "marriedJoint",
    dependents: 2,
    age65OrBlindCount: 1,
  });
  assert.equal(out.withholdingCents, 11154);
  assert.equal(out.detail.standardDeductionClaim, "2");
});

test("LA 2026: wizard facts only - head of household uses column 2, married filing separately column 1", () => {
  // Monthly table row 4,120.01 - 4,200.00: column 2 = 62.24, column 1 = 95.39.
  const hoh = compute(pack.params, {
    periodWagesCents: 416000,
    payPeriodsPerYear: 12,
    filingStatus: "headOfHousehold",
    dependents: 1,
    age65OrBlindCount: 0,
  });
  assert.equal(hoh.withholdingCents, 6224);
  const mfs = compute(pack.params, {
    periodWagesCents: 416000,
    payPeriodsPerYear: 12,
    filingStatus: "marriedSeparate",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(mfs.withholdingCents, 9539);
});

test("LA 2026: dependents and age 65 / blind counts do not change Louisiana withholding", () => {
  const base = { periodWagesCents: 250000, payPeriodsPerYear: 26, filingStatus: "single" };
  const none = compute(pack.params, { ...base, dependents: 0, age65OrBlindCount: 0 }).withholdingCents;
  const some = compute(pack.params, { ...base, dependents: 3, age65OrBlindCount: 2 }).withholdingCents;
  assert.equal(none, some);
  // (2,500 - 12,875/26) * .0309 = 2,004.807692 * .0309 = 61.9486 -> 61.95
  assert.equal(none, 6195);
});

test("LA 2026: default certificate mapping", () => {
  const map = (filingStatus) =>
    defaultCertificate(pack.params, { filingStatus, dependents: 0, age65OrBlindCount: 0 }).standardDeductionClaim;
  assert.equal(map("single"), 1);
  assert.equal(map("marriedSeparate"), 1);
  assert.equal(map("marriedJoint"), 2);
  assert.equal(map("headOfHousehold"), 2);
});
