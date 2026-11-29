"use strict";

// Alabama withholding tests.
//
// Source of every expected value: Alabama Department of Revenue, "Withholding Tax Tables and
// Instructions for Employers and Withholding Agents" (Revised January 2026):
//   * "Formula For Computing Alabama Withholding Tax" and its worked example;
//   * "Schedule of Standard Deduction Amounts";
//   * the WEEKLY wage-bracket table.
//
// How the wage-bracket table is used here. The booklet says "The tax tables are computed to the
// nearest dollar." Its cells already contain a federal income tax deduction that the Department
// worked out itself and does not publish, so only rows where no federal income tax is withheld
// can be reproduced from the formula alone. In those rows every printed amount equals the
// formula evaluated at the TOP of the $10 wage bracket (the "but less than" wage) and rounded to
// the nearest dollar: all 32 cells of the rows 80-90, 100-110, 150-160, 200-210 and 250-260 do,
// which is not true for the bottom or the midpoint of the bracket. The tests therefore feed the
// top-of-bracket wage with zero federal withholding and compare whole dollars.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/AL/formula");
const pack = require("../../services/tax-engine/states/AL/2026");

function run(periodDollars, periods, stateFilingStatus, dependents, federalDollars = 0, extra = {}) {
  return compute(pack.params, {
    periodWagesCents: Math.round(periodDollars * 100),
    payPeriodsPerYear: periods,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    federalWithholdingCents: Math.round(federalDollars * 100),
    certificate: { stateFilingStatus, dependents, ...extra },
  });
}

const cents = (...args) => run(...args).withholdingCents;
// Nearest whole dollar of the unrounded per-period amount (one rounding, as in the printed tables).
const wholeDollars = (...args) => Math.round(Number(run(...args).detail.perPeriodTaxUnrounded));

test("AL 2026: rule pack carries the January 2026 booklet numbers", () => {
  assert.equal(pack.stateCode, "AL");
  assert.equal(pack.taxYear, 2026);
  assert.deepEqual(pack.params.personalExemption, { 0: 0, S: 1500, MS: 1500, M: 3000, H: 3000 });
  assert.deepEqual(pack.params.dependentExemption, [
    { upTo: 50000, amount: 1000 },
    { upTo: 100000, amount: 500 },
    { upTo: null, amount: 300 },
  ]);
  assert.equal(pack.params.standardDeduction.M.maximum, 8500);
  assert.equal(pack.params.standardDeduction.M.minimum, 5000);
  assert.equal(pack.params.standardDeduction.MS.reductionPerIncrement, 88);
});

test("AL 2026: booklet worked example on the formula page (pp. 7-8) - status M, 2 dependents, weekly $850.00, federal $35.19 -> $29.59", () => {
  // Line 1  850.00 x 52 = 44,200.00
  // Line 2A 5,000.00; 2B 35.19 x 52 = 1,830.00 (printed); 2C 3,000.00; 2D 2 x 1,000 = 2,000.00
  // Line 3  11,830.00; Line 4 32,370.00
  // Line 5  20.00 + 200.00 + 1,318.50 = 1,538.50; Line 6 1,538.50 / 52 = 29.59
  const out = run(850, 52, "M", 2, 35.19);
  assert.equal(out.withholdingCents, 2959);
  assert.equal(out.detail.grossIncome, "44200");
  assert.equal(out.detail.standardDeduction, "5000");
  assert.equal(out.detail.federalIncomeTaxDeduction, "1829.88");
  assert.equal(out.detail.personalExemption, "3000");
  assert.equal(out.detail.dependentExemption, "2000");
  assert.equal(out.detail.rateSchedule, "married");
});

// "Schedule of Standard Deduction Amounts": [GI from, GI to, Married Filing Joint, Head of Family, Single]
const SCHEDULE_JOINT_HEAD_SINGLE = [
  [0, 25999, 8500, 5200, 3000],
  [26000, 26499, 8325, 5065, 2975],
  [26500, 26999, 8150, 4930, 2950],
  [27000, 27499, 7975, 4795, 2925],
  [27500, 27999, 7800, 4660, 2900],
  [28000, 28499, 7625, 4525, 2875],
  [29000, 29499, 7275, 4255, 2825],
  [29500, 29999, 7100, 4120, 2800],
  [30000, 30499, 6925, 3985, 2775],
  [30500, 30999, 6750, 3850, 2750],
  [31000, 31499, 6575, 3715, 2725],
  [31500, 31999, 6400, 3580, 2700],
  [34000, 34499, 5525, 2905, 2575],
  [34500, 34999, 5350, 2770, 2550],
  [35000, 35499, 5175, 2635, 2525],
  [35500, 250000, 5000, 2500, 2500], // "35,500 and above"
];

// [GI from, GI to, Married Filing Separate]
const SCHEDULE_SEPARATE = [
  [0, 12999, 4250],
  [13000, 13249, 4162],
  [13250, 13499, 4074],
  [13500, 13749, 3986],
  [13750, 13999, 3898],
  [14000, 14249, 3810],
  [14500, 14749, 3634],
  [14750, 14999, 3546],
  [15000, 15249, 3458],
  [15250, 15499, 3370],
  [15500, 15749, 3282],
  [15750, 15999, 3194],
  [17000, 17249, 2754],
  [17250, 17499, 2666],
  [17500, 17749, 2578],
  [17750, 250000, 2500], // "17,750 and above"
];

test("AL 2026: Schedule of Standard Deduction Amounts (p. 9) - married filing joint, head of family, single (and status 0)", () => {
  for (const [from, to, joint, head, single] of SCHEDULE_JOINT_HEAD_SINGLE) {
    for (const grossIncome of [from, to]) {
      const deduction = (status) => run(grossIncome, 1, status, 0).detail.standardDeduction;
      assert.equal(deduction("M"), String(joint), `M at GI ${grossIncome}`);
      assert.equal(deduction("H"), String(head), `H at GI ${grossIncome}`);
      assert.equal(deduction("S"), String(single), `S at GI ${grossIncome}`);
      assert.equal(deduction("0"), String(single), `0 at GI ${grossIncome}`);
    }
  }
});

test("AL 2026: Schedule of Standard Deduction Amounts (p. 9) - married filing separate", () => {
  for (const [from, to, separate] of SCHEDULE_SEPARATE) {
    for (const grossIncome of [from, to]) {
      assert.equal(run(grossIncome, 1, "MS", 0).detail.standardDeduction, String(separate), `MS at GI ${grossIncome}`);
    }
  }
});

test("AL 2026: the whole-dollar standard deduction scale drops the cents of annualized gross income", () => {
  // Weekly $499.99 x 52 = 25,999.48 -> schedule row "0 - 25,999" -> 3,000 (S), 8,500 (M), 5,200 (H).
  assert.equal(run(499.99, 52, "S", 0).detail.standardDeduction, "3000");
  assert.equal(run(499.99, 52, "M", 0).detail.standardDeduction, "8500");
  assert.equal(run(499.99, 52, "H", 0).detail.standardDeduction, "5200");
  // Weekly $500.00 x 52 = 26,000.00 -> row "26,000 - 26,499".
  assert.equal(run(500, 52, "S", 0).detail.standardDeduction, "2975");
  assert.equal(run(500, 52, "M", 0).detail.standardDeduction, "8325");
  assert.equal(run(500, 52, "H", 0).detail.standardDeduction, "5065");
  // Annual 35,499.99 -> row "35,000 - 35,499"; annual 35,500.00 -> "35,500 and above".
  assert.equal(run(35499.99, 1, "M", 0).detail.standardDeduction, "5175");
  assert.equal(run(35500, 1, "M", 0).detail.standardDeduction, "5000");
  // Married filing separate: 12,999.99 -> 4,250; 13,000.00 -> 4,162; 17,749.99 -> 2,578; 17,750.00 -> 2,500.
  assert.equal(run(12999.99, 1, "MS", 0).detail.standardDeduction, "4250");
  assert.equal(run(13000, 1, "MS", 0).detail.standardDeduction, "4162");
  assert.equal(run(17749.99, 1, "MS", 0).detail.standardDeduction, "2578");
  assert.equal(run(17750, 1, "MS", 0).detail.standardDeduction, "2500");
});

// WEEKLY wage-bracket table. Printed column order: no dependents "0 S MS M", then for each of
// 1 to 7 dependents "S H MS M".
const WEEKLY_ROWS = [
  [80, 90, [1, 0, 0, 0], [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]],
  [100, 110, [2, 1, 0, 0], [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]],
  [150, 160, [4, 3, 2, 0], [[2, 0, 1, 0], [1, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]],
  [200, 210, [7, 5, 4, 0], [[4, 1, 3, 0], [3, 0, 2, 0], [3, 0, 1, 0], [2, 0, 1, 0], [1, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]],
  [250, 260, [9, 8, 7, 1], [[7, 3, 6, 0], [6, 2, 5, 0], [5, 2, 4, 0], [4, 1, 3, 0], [3, 0, 2, 0], [2, 0, 1, 0], [1, 0, 1, 0]]],
];

for (const [atLeast, lessThan, noDependents, withDependents] of WEEKLY_ROWS) {
  test(`AL 2026: weekly wage-bracket table (p. 9 onward), row ${atLeast}-${lessThan}, all 32 printed amounts (no federal tax withheld at this wage)`, () => {
    ["0", "S", "MS", "M"].forEach((status, index) => {
      assert.equal(wholeDollars(lessThan, 52, status, 0), noDependents[index], `no dependents, status ${status}`);
    });
    withDependents.forEach((group, groupIndex) => {
      const dependents = groupIndex + 1;
      ["S", "H", "MS", "M"].forEach((status, index) => {
        assert.equal(
          wholeDollars(lessThan, 52, status, dependents),
          group[index],
          `${dependents} dependent(s), status ${status}`
        );
      });
    });
  });
}

test("AL 2026: weekly wage-bracket table (p. 9 onward), row 300-310, married (M) and head of family (H) columns", () => {
  // M with 0-7 dependents: 3 2 2 1 0 0 0 0; H with 1-7 dependents: 6 5 4 3 2 1 1.
  [3, 2, 2, 1, 0, 0, 0, 0].forEach((dollars, dependents) => {
    assert.equal(wholeDollars(310, 52, "M", dependents), dollars, `M, ${dependents} dependents`);
  });
  [6, 5, 4, 3, 2, 1, 1].forEach((dollars, index) => {
    assert.equal(wholeDollars(310, 52, "H", index + 1), dollars, `H, ${index + 1} dependents`);
  });
});

test("AL 2026: formula lines 2B-2D with federal tax and the $500 / $300 dependent amounts", () => {
  // S, bi-weekly $2,500, federal $200.00: GI 65,000; 2A 2,500; 2B 5,200; 2C 1,500
  // taxable 55,800; tax 10 + 100 + 5% x 52,800 = 2,750; 2,750 / 26 = 105.77
  assert.equal(cents(2500, 26, "S", 0, 200), 10577);
  // H, 2 dependents, semimonthly $3,000, federal $250.00: GI 72,000 (> 50,000: $500 each)
  // 2A 2,500; 2B 6,000; 2C 3,000; 2D 1,000; taxable 59,500; tax 110 + 5% x 56,500 = 2,935; / 24 = 122.29
  const head = run(3000, 24, "H", 2, 250);
  assert.equal(head.detail.dependentExemptionEach, "500");
  assert.equal(head.withholdingCents, 12229);
  // M, 3 dependents, monthly $9,000, federal $900.00: GI 108,000 (> 100,000: $300 each)
  // 2A 5,000; 2B 10,800; 2C 3,000; 2D 900; taxable 88,300; tax 20 + 200 + 5% x 82,300 = 4,335; / 12 = 361.25
  const married = run(9000, 12, "M", 3, 900);
  assert.equal(married.detail.dependentExemptionEach, "300");
  assert.equal(married.withholdingCents, 36125);
  // S, 1 dependent, monthly $20,000, federal $3,500.00: GI 240,000; 2A 2,500; 2B 42,000; 2C 1,500;
  // 2D 300; taxable 193,700; tax 110 + 5% x 190,700 = 9,645; / 12 = 803.75
  assert.equal(cents(20000, 12, "S", 1, 3500), 80375);
});

test("AL 2026: dependent amount boundaries are inclusive at $50,000 and $100,000 of gross income", () => {
  assert.equal(run(50000, 1, "S", 1).detail.dependentExemptionEach, "1000");
  assert.equal(run(50000.01, 1, "S", 1).detail.dependentExemptionEach, "500");
  assert.equal(run(100000, 1, "S", 1).detail.dependentExemptionEach, "500");
  assert.equal(run(100000.01, 1, "S", 1).detail.dependentExemptionEach, "300");
});

test("AL 2026: rate schedules - 2% / 4% / 5% with the married breakpoints doubled", () => {
  // Annual pay, no federal tax. S: GI 5,000 -> taxable 500 -> 2% = 10.00
  assert.equal(cents(5000, 1, "S", 0), 1000);
  // S: GI 7,500 -> taxable 3,000 -> 10 + 4% x 2,500 = 110.00
  assert.equal(cents(7500, 1, "S", 0), 11000);
  // S: GI 20,000 -> taxable 15,500 -> 110 + 5% x 12,500 = 735.00
  assert.equal(cents(20000, 1, "S", 0), 73500);
  // M: GI 12,500 -> taxable 1,000 -> 2% = 20.00
  assert.equal(cents(12500, 1, "M", 0), 2000);
  // M: GI 17,500 -> taxable 6,000 -> 20 + 4% x 5,000 = 220.00
  assert.equal(cents(17500, 1, "M", 0), 22000);
  // M: GI 60,000 -> 60,000 - 5,000 - 3,000 = 52,000 -> 220 + 5% x 46,000 = 2,520.00
  assert.equal(cents(60000, 1, "M", 0), 252000);
  // Status 0 has no personal exemption: GI 20,000 -> taxable 17,000 -> 110 + 5% x 14,000 = 810.00
  assert.equal(cents(20000, 1, "0", 0), 81000);
});

test("AL 2026: daily, quarterly and semiannual pay periods annualize with the period count", () => {
  // S, $250 a day x 260 = 65,000; taxable 61,000; tax 110 + 5% x 58,000 = 3,010; / 260 = 11.58
  assert.equal(cents(250, 260, "S", 0), 1158);
  // S, quarterly $16,250: same annual tax 3,010 / 4 = 752.50
  assert.equal(cents(16250, 4, "S", 0), 75250);
  // S, semiannual $32,500: 3,010 / 2 = 1,505.00
  assert.equal(cents(32500, 2, "S", 0), 150500);
});

test("AL 2026: deductions larger than wages give zero; zero wages give zero; line 5 additional amount; exempt", () => {
  assert.equal(cents(200, 52, "M", 0), 0);
  assert.equal(cents(0, 52, "0", 0), 0);
  // A federal deduction larger than the wages cannot produce a negative tax.
  assert.equal(cents(300, 52, "S", 0, 400), 0);
  assert.equal(cents(850, 52, "M", 2, 35.19, { additionalWithholdingCents: 1500 }), 4459);
  assert.equal(cents(850, 52, "M", 2, 35.19, { exempt: true }), 0);
});

test("AL 2026: wizard facts only - married filing jointly with 2 dependents reproduces the booklet example", () => {
  const out = compute(pack.params, {
    periodWagesCents: 85000,
    payPeriodsPerYear: 52,
    filingStatus: "marriedJoint",
    dependents: 2,
    age65OrBlindCount: 0,
    federalWithholdingCents: 3519,
  });
  assert.equal(out.detail.stateFilingStatus, "M");
  assert.equal(out.withholdingCents, 2959);
  assert.ok(out.assumptions.length > 0);
});

test("AL 2026: wizard facts only - single, weekly $260 (weekly table row 250-260, column S, no dependents: 8)", () => {
  const out = compute(pack.params, {
    periodWagesCents: 26000,
    payPeriodsPerYear: 52,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 1, // no Alabama exemption for age 65 / blindness
  });
  assert.equal(out.detail.stateFilingStatus, "S");
  // GI 13,520; 2A 3,000; 2C 1,500; taxable 9,020; tax 110 + 5% x 6,020 = 411; / 52 = 7.90
  assert.equal(out.withholdingCents, 790);
});

test("AL 2026: wizard facts only - head of household with 1 dependent (row 250-260, column H: 3) and married filing separately (column MS: 7)", () => {
  const head = compute(pack.params, {
    periodWagesCents: 26000,
    payPeriodsPerYear: 52,
    filingStatus: "headOfHousehold",
    dependents: 1,
    age65OrBlindCount: 0,
  });
  assert.equal(head.detail.stateFilingStatus, "H");
  // GI 13,520; 2A 5,200; 2C 3,000; 2D 1,000; taxable 4,320; tax 110 + 5% x 1,320 = 176; / 52 = 3.38
  assert.equal(head.withholdingCents, 338);
  const separate = compute(pack.params, {
    periodWagesCents: 26000,
    payPeriodsPerYear: 52,
    filingStatus: "marriedSeparate",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(separate.detail.stateFilingStatus, "MS");
  // GI 13,520; 2A 3,986; 2C 1,500; taxable 8,034; tax 110 + 5% x 5,034 = 361.70; / 52 = 6.96
  assert.equal(separate.withholdingCents, 696);
});

test("AL default certificate mapping", () => {
  const status = (filingStatus) =>
    defaultCertificate(pack.params, { filingStatus, dependents: 2, age65OrBlindCount: 0 });
  assert.deepEqual(status("single"), { stateFilingStatus: "S", dependents: 2, additionalWithholdingCents: 0, exempt: false });
  assert.equal(status("marriedJoint").stateFilingStatus, "M");
  assert.equal(status("marriedSeparate").stateFilingStatus, "MS");
  assert.equal(status("headOfHousehold").stateFilingStatus, "H");
});
