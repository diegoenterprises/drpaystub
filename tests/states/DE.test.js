"use strict";

// Delaware withholding tests.
//
// Official sources (read 2026-11-29):
//   [REG] Division of Revenue, "Withholding of Delaware Income Tax, Regulations,
//         Employer's Duties, and Withholding Tables" (web edition published 2026-01-09),
//         Section 17 "Computing Withholding Taxes" (three worked examples) and
//         Section 14 (supplemental wage examples).
//   [D]   Section 24 daily withholding table, https://revenuefiles.delaware.gov/docs/daily16.pdf
//   [W]   Section 24 weekly withholding table, https://revenuefiles.delaware.gov/docs/weekly16.pdf
//   [W4]  Form DE-W4 (Revision 20220304) and its DE-W4R worksheet.
//
// The Section 24 tables print the Section 17 formula evaluated at the midpoint of each
// wage bracket with the single standard deduction, so the spot values below are asserted
// exactly at the bracket midpoint.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/DE/formula");
const pack = require("../../services/tax-engine/states/DE/2026");

const dollars = (amount) => Math.round(amount * 100);

function withhold(wages, payPeriodsPerYear, certificate, facts = {}) {
  return compute(pack.params, {
    periodWagesCents: dollars(wages),
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    ...facts,
    ...(certificate ? { certificate } : {}),
  });
}

// Section 17 annualizes the gross pay, so each example is $25,000 a year paid as
// 25,000 / pay periods (to the cent).
const EXAMPLE_ANNUAL_WAGES = 25000;
const FREQUENCIES = [
  ["weekly", 52],
  ["bi-weekly", 26],
  ["semi-monthly", 24],
  ["monthly", 12],
];

test("DE 2026: [REG] Section 17 example - Single Taxpayer, 1 allowance ($722.00 a year)", () => {
  // 25,000 - 3,250 = 21,750; tax 741.00 + 5.20% x 1,750 = 832.00; less 110 = 722.00.
  const expected = { weekly: 1388, "bi-weekly": 2777, "semi-monthly": 3008, monthly: 6017 };
  const annual = withhold(EXAMPLE_ANNUAL_WAGES, 1, { withholdingStatus: "single", allowances: 1 });
  assert.equal(annual.detail.taxableIncome, "21750.00");
  assert.equal(annual.detail.annualTax, "832");
  assert.equal(annual.withholdingCents, 72200);
  for (const [name, periods] of FREQUENCIES) {
    const out = withhold(EXAMPLE_ANNUAL_WAGES / periods, periods, { withholdingStatus: "single", allowances: 1 });
    assert.equal(out.withholdingCents, expected[name], name);
  }
});

test("DE 2026: [REG] Section 17 example - Married Taxpayer filing Joint Return, 3 allowances ($339.00 a year)", () => {
  // 25,000 - 6,500 = 18,500; tax 261.00 + 4.80% x 8,500 = 669.00; less 330 = 339.00.
  const expected = { weekly: 652, "bi-weekly": 1304, "semi-monthly": 1413, monthly: 2825 };
  const annual = withhold(EXAMPLE_ANNUAL_WAGES, 1, { withholdingStatus: "marriedJoint", allowances: 3 });
  assert.equal(annual.detail.taxableIncome, "18500.00");
  assert.equal(annual.detail.annualTax, "669");
  assert.equal(annual.withholdingCents, 33900);
  for (const [name, periods] of FREQUENCIES) {
    const out = withhold(EXAMPLE_ANNUAL_WAGES / periods, periods, { withholdingStatus: "marriedJoint", allowances: 3 });
    assert.equal(out.withholdingCents, expected[name], name);
  }
});

test("DE 2026: [REG] Section 17 example - Married Filing Separate Return, 2 allowances ($612.00 a year)", () => {
  // 25,000 - 3,250 = 21,750; tax 832.00; less 220 = 612.00.
  const expected = { weekly: 1177, "bi-weekly": 2354, "semi-monthly": 2550, monthly: 5100 };
  const annual = withhold(EXAMPLE_ANNUAL_WAGES, 1, { withholdingStatus: "marriedSeparate", allowances: 2 });
  assert.equal(annual.withholdingCents, 61200);
  for (const [name, periods] of FREQUENCIES) {
    const out = withhold(EXAMPLE_ANNUAL_WAGES / periods, periods, { withholdingStatus: "marriedSeparate", allowances: 2 });
    assert.equal(out.withholdingCents, expected[name], name);
  }
});

test("DE 2026: [REG] Section 14 supplemental-wage examples - annual tax with and without a $5,000 bonus", () => {
  // Regular wages $500 a week = $26,000 a year; with the bonus $31,000.
  // Single, 1 allowance: 884.00 - 110 = 774.00 and 1,153.63 - 110 = 1,043.63.
  assert.equal(withhold(26000, 1, { withholdingStatus: "single", allowances: 1 }).withholdingCents, 77400);
  assert.equal(withhold(31000, 1, { withholdingStatus: "single", allowances: 1 }).withholdingCents, 104363);
  // Married filing jointly, 3 allowances: 717.00 - 330 = 387.00 and 975.00 - 330 = 645.00.
  assert.equal(withhold(26000, 1, { withholdingStatus: "marriedJoint", allowances: 3 }).withholdingCents, 38700);
  assert.equal(withhold(31000, 1, { withholdingStatus: "marriedJoint", allowances: 3 }).withholdingCents, 64500);
  // Married filing separately, 2 allowances: 884.00 - 220 = 664.00 and 1,153.63 - 220 = 933.63.
  assert.equal(withhold(26000, 1, { withholdingStatus: "marriedSeparate", allowances: 2 }).withholdingCents, 66400);
  assert.equal(withhold(31000, 1, { withholdingStatus: "marriedSeparate", allowances: 2 }).withholdingCents, 93363);
});

test("DE 2026: [W] Section 24 weekly table rows, bracket midpoints, 0-3 withholding credits", () => {
  // Row "at least $475 but less than $500": 16.35, 14.23, 12.12, 10.00.
  [1635, 1423, 1212, 1000].forEach((cents, credits) => {
    assert.equal(withhold(487.5, 52, { withholdingStatus: "single", allowances: credits }).withholdingCents, cents);
  });
  // Row "at least $1,000 but less than $1,025": 45.29, 43.18, 41.06, 38.95.
  [4529, 4318, 4106, 3895].forEach((cents, credits) => {
    assert.equal(withhold(1012.5, 52, { withholdingStatus: "single", allowances: credits }).withholdingCents, cents);
  });
});

test("DE 2026: [D] Section 24 daily table rows (daily gross x 300), bracket midpoints", () => {
  // Row "at least $39 but less than $42": 0.73, 0.36, 0.00, 0.00.
  [73, 36, 0, 0].forEach((cents, credits) => {
    assert.equal(withhold(40.5, 260, { withholdingStatus: "single", allowances: credits }).withholdingCents, cents);
  });
  // Row "at least $78 but less than $82": 2.60, 2.23, 1.87, 1.50.
  [260, 223, 187, 150].forEach((cents, credits) => {
    assert.equal(withhold(80, 260, { withholdingStatus: "single", allowances: credits }).withholdingCents, cents);
  });
  // Row "at least $98 but less than $102": 3.66, 3.29, 2.93, 2.56.
  [366, 329, 293, 256].forEach((cents, credits) => {
    assert.equal(withhold(100, 260, { withholdingStatus: "single", allowances: credits }).withholdingCents, cents);
  });
  // Row "at least $150 but less than $154": 6.55, 6.18, 5.81, 5.45.
  [655, 618, 581, 545].forEach((cents, credits) => {
    assert.equal(withhold(152, 260, { withholdingStatus: "single", allowances: credits }).withholdingCents, cents);
  });
  // Row "at least $198 but less than $202": 9.21, 8.84, 8.48, 8.11.
  [921, 884, 848, 811].forEach((cents, credits) => {
    assert.equal(withhold(200, 260, { withholdingStatus: "single", allowances: credits }).withholdingCents, cents);
  });
  // Row "at least $298 but less than $302" (top 6.60% bracket): 15.70, 15.33, 14.96, 14.60.
  [1570, 1533, 1496, 1460].forEach((cents, credits) => {
    assert.equal(withhold(300, 260, { withholdingStatus: "single", allowances: credits }).withholdingCents, cents);
  });
  // Last row "at least $406 but less than $410": 22.82 with 0 credits, 19.89 with 8.
  assert.equal(withhold(408, 260, { withholdingStatus: "single", allowances: 0 }).withholdingCents, 2282);
  assert.equal(withhold(408, 260, { withholdingStatus: "single", allowances: 8 }).withholdingCents, 1989);
  const out = withhold(100, 260, { withholdingStatus: "single", allowances: 0 });
  assert.equal(out.detail.annualizationFactor, "300");
  assert.equal(out.detail.annualWages, "30000.00");
});

test("DE 2026: [REG] Tax Computation Table base amounts at each bracket start", () => {
  // Annual pay, no credits: wages = bracket start + the standard deduction.
  const single = (taxable) => withhold(taxable + 3250, 1, { withholdingStatus: "single", allowances: 0 }).withholdingCents;
  assert.equal(single(2000), 0);
  assert.equal(single(5000), 6600);
  assert.equal(single(10000), 26100);
  assert.equal(single(20000), 74100);
  assert.equal(single(25000), 100100);
  assert.equal(single(60000), 294350);
  // $60,000 & over: 2,943.50 + 6.60% of the excess; 200,000 taxable = 12,183.50.
  assert.equal(single(200000), 1218350);
  // The joint standard deduction is $6,500.
  assert.equal(withhold(66500, 1, { withholdingStatus: "marriedJoint", allowances: 0 }).withholdingCents, 294350);
});

test("DE 2026: wizard facts only - single claims one personal credit", () => {
  const out = withhold(2000, 26, null, { filingStatus: "single" });
  // 52,000 - 3,250 = 48,750; 1,001 + 5.55% x 23,750 = 2,319.125; less 110 = 2,209.125; / 26 = 84.966...
  assert.equal(out.detail.withholdingStatus, "single");
  assert.equal(out.detail.allowances, "1");
  assert.equal(out.withholdingCents, 8497);
});

test("DE 2026: wizard facts only - married filing jointly uses the joint deduction and self + spouse + dependents", () => {
  const out = withhold(5000, 12, null, { filingStatus: "marriedJoint", dependents: 2 });
  // 60,000 - 6,500 = 53,500; 1,001 + 5.55% x 28,500 = 2,582.75; less 4 x 110 = 2,142.75; / 12 = 178.5625.
  assert.equal(out.detail.withholdingStatus, "marriedJoint");
  assert.equal(out.detail.allowances, "4");
  assert.equal(out.withholdingCents, 17856);
});

test("DE 2026: wizard facts only - married filing separately and head of household use the $3,250 deduction", () => {
  const separate = withhold(1500, 52, null, { filingStatus: "marriedSeparate" });
  // 78,000 - 3,250 = 74,750; 2,943.50 + 6.60% x 14,750 = 3,917.00; less 110 = 3,807.00; / 52 = 73.2115...
  assert.equal(separate.detail.standardDeduction, "3250.00");
  assert.equal(separate.withholdingCents, 7321);

  const head = withhold(1500, 52, null, { filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 1 });
  // Same tax 3,917.00; 3 credits = 330; 3,587.00 / 52 = 68.9807...
  assert.equal(head.detail.withholdingStatus, "single");
  assert.equal(head.detail.allowances, "3");
  assert.equal(head.withholdingCents, 6898);
  assert.ok(head.assumptions.some((line) => line.includes("head of household is withheld as Single")));
});

test("DE 2026: defaultCertificate follows the DE-W4R worksheet lines A, B, D, E/F", () => {
  assert.deepEqual(
    defaultCertificate(pack.params, { filingStatus: "marriedJoint", dependents: 3, age65OrBlindCount: 2 }),
    { withholdingStatus: "marriedJoint", allowances: 7, additionalWithholdingCents: 0, exempt: false }
  );
  assert.equal(
    defaultCertificate(pack.params, { filingStatus: "headOfHousehold", dependents: 0, age65OrBlindCount: 0 })
      .withholdingStatus,
    "single"
  );
});

test("DE 2026: credits never push withholding below zero; exemption and additional withholding", () => {
  // $300 a week: 15,600 - 3,250 = 12,350; tax 261 + 4.80% x 2,350 = 373.80; 4 credits = 440 -> nothing.
  assert.equal(withhold(300, 52, { withholdingStatus: "single", allowances: 4 }).withholdingCents, 0);
  assert.equal(withhold(0, 52, null).withholdingCents, 0);
  assert.equal(withhold(2000, 26, { exempt: true }).withholdingCents, 0);
  const base = withhold(2000, 26, null).withholdingCents;
  assert.equal(withhold(2000, 26, { additionalWithholdingCents: 1500 }).withholdingCents, base + 1500);
  assert.equal(withhold(0, 26, { additionalWithholdingCents: 1500 }).withholdingCents, 0);
  assert.throws(() => withhold(2000, 26, { withholdingStatus: "widow" }), TypeError);
});

test("DE 2027: statute-fixed pack (30 Del. C. 1102(a)(14), 1108, 1110) gives the same Section 17 results", () => {
  const pack2027 = require("../../services/tax-engine/states/DE/2027");
  assert.equal(pack2027.stateCode, "DE");
  assert.equal(pack2027.taxYear, 2027);
  assert.equal(pack2027.effectiveFrom, "2027-01-01");
  // 30 Del. C. 1102(a)(14): 2.2%, 3.9%, 4.8%, 5.2%, 5.55%, 6.6% over $2,000 ... $60,000.
  assert.deepEqual(
    pack2027.params.taxTable.map((row) => [row.over, row.rate]),
    [[0, 0], [2000, 0.022], [5000, 0.039], [10000, 0.048], [20000, 0.052], [25000, 0.0555], [60000, 0.066]]
  );
  // 30 Del. C. 1108 and 1110.
  assert.deepEqual(pack2027.params.standardDeduction, { single: 3250, marriedJoint: 6500, marriedSeparate: 3250 });
  assert.equal(pack2027.params.personalCredit, 110);
  const annual = (wages, certificate) =>
    compute(pack2027.params, {
      periodWagesCents: dollars(wages),
      payPeriodsPerYear: 1,
      filingStatus: "single",
      dependents: 0,
      age65OrBlindCount: 0,
      certificate,
    }).withholdingCents;
  assert.equal(annual(25000, { withholdingStatus: "single", allowances: 1 }), 72200);
  assert.equal(annual(25000, { withholdingStatus: "marriedJoint", allowances: 3 }), 33900);
  assert.equal(annual(25000, { withholdingStatus: "marriedSeparate", allowances: 2 }), 61200);
});
