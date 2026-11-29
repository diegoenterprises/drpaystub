"use strict";

// District of Columbia withholding tests.
//
// Official sources (read 2026-11-29):
//   [N]    OTR Tax Notice 2022-08 (October 17, 2022): use the 2022 tax rate schedule and
//          the federal allowance amount.
//   [RS]   OTR release "District of Columbia Tax Changes Take Effect October 1": the
//          individual income tax rate schedule for tax year 2022, identical to
//          D.C. Official Code 47-1806.03(a)(11).
//   [FR]   2018 FR-230 (Rev. 11/17), pp. 9-11: Percentage of Wages Paid Method, one table
//          for every filing status, no standard deduction.
//   [15T]  IRS Publication 15-T for use in 2026: $4,300 per withholding allowance.
//   [NFC]  USDA National Finance Center bulletin TAXES 22-28 (cross-check): annual wages
//          less $4,300 per allowance, 2022 table, divided by the pay periods.
//
// OTR publishes no worked examples and has printed no per-period tables since 2018.
// The assertions therefore use (1) the base amounts of the official rate schedule,
// (2) the base amounts printed in the 2018 FR-230 per-period percentage tables for the
// brackets whose rates did not change in 2022 (4%, 6%, 6.5% and the start of 8.5%), and
// (3) hand computations that follow the notice and the NFC steps.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/DC/formula");
const pack = require("../../services/tax-engine/states/DC/2026");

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

test("DC 2026: rule pack carries the 2022 rate schedule and the $4,300 federal allowance amount", () => {
  assert.equal(pack.stateCode, "DC");
  assert.equal(pack.stateName, "WASHINGTON DC");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.params.allowanceAmount, 4300);
  assert.deepEqual(
    pack.params.taxTable.map((row) => [row.over, row.base, row.rate]),
    [
      [0, 0, 0.04],
      [10000, 400, 0.06],
      [40000, 2200, 0.065],
      [60000, 3500, 0.085],
      [250000, 19650, 0.0925],
      [500000, 42775, 0.0975],
      [1000000, 91525, 0.1075],
    ]
  );
});

test("DC 2026: [RS] rate schedule base amounts, annual pay, no allowances", () => {
  const annual = (wages) => withhold(wages, 1, { allowances: 0 }).withholdingCents;
  // Not over $10,000: 4%.
  assert.equal(annual(5000), 20000);
  assert.equal(annual(10000), 40000);
  // Over $10,000: $400 + 6%; over $40,000: $2,200 + 6.5%; over $60,000: $3,500 + 8.5%.
  assert.equal(annual(40000), 220000);
  assert.equal(annual(60000), 350000);
  // Over $250,000: $19,650 + 9.25%; over $500,000: $42,775 + 9.75%; over $1,000,000: $91,525 + 10.75%.
  assert.equal(annual(250000), 1965000);
  assert.equal(annual(500000), 4277500);
  assert.equal(annual(1000000), 9152500);
});

test("DC 2026: [RS] each rate applies to the excess over its bracket start", () => {
  const annual = (wages) => withhold(wages, 1, { allowances: 0 }).withholdingCents;
  assert.equal(annual(25000), 130000); // 400 + 6% x 15,000
  assert.equal(annual(50000), 285000); // 2,200 + 6.5% x 10,000
  assert.equal(annual(100000), 690000); // 3,500 + 8.5% x 40,000
  assert.equal(annual(300000), 2427500); // 19,650 + 9.25% x 50,000
  assert.equal(annual(600000), 5252500); // 42,775 + 9.75% x 100,000
  assert.equal(annual(1500000), 14527500); // 91,525 + 10.75% x 500,000
});

test("DC 2026: [FR] steps 1-2 - each Form D-4 allowance removes $4,300 of annual wages", () => {
  // 64,300 - 1 x 4,300 = 60,000 -> 3,500.00.
  const one = withhold(64300, 1, { allowances: 1 });
  assert.equal(one.detail.wagesLessAllowances, "60000.00");
  assert.equal(one.withholdingCents, 350000);
  // 262,900 - 3 x 4,300 = 250,000 -> 19,650.00.
  assert.equal(withhold(262900, 1, { allowances: 3 }).withholdingCents, 1965000);
  // Allowances larger than the wages leave nothing to withhold.
  assert.equal(withhold(8000, 1, { allowances: 2 }).withholdingCents, 0);
});

test("DC 2026: [FR] 2018 FR-230 weekly percentage table - printed base amounts of the unchanged brackets", () => {
  // "Over $192.31": $7.69; "over $769.23": $42.31; "over $1,153.85": $67.31.
  assert.equal(withhold(192.31, 52, { allowances: 0 }).withholdingCents, 769);
  assert.equal(withhold(769.23, 52, { allowances: 0 }).withholdingCents, 4231);
  assert.equal(withhold(1153.85, 52, { allowances: 0 }).withholdingCents, 6731);
});

test("DC 2026: [FR] 2018 FR-230 biweekly, semimonthly and monthly percentage tables - printed base amounts", () => {
  // Biweekly: "over $384.62": $15.38; "over $1,538.46": $84.62; "over $2,307.69": $134.62.
  assert.equal(withhold(384.62, 26, { allowances: 0 }).withholdingCents, 1538);
  assert.equal(withhold(1538.46, 26, { allowances: 0 }).withholdingCents, 8462);
  assert.equal(withhold(2307.69, 26, { allowances: 0 }).withholdingCents, 13462);
  // Semimonthly: "over $416.67": $16.67; "over $1,666.67": $91.67; "over $2,500.00": $145.83.
  assert.equal(withhold(416.67, 24, { allowances: 0 }).withholdingCents, 1667);
  assert.equal(withhold(1666.67, 24, { allowances: 0 }).withholdingCents, 9167);
  assert.equal(withhold(2500, 24, { allowances: 0 }).withholdingCents, 14583);
  // Monthly: "over $833.33": $33.33; "over $3,333.33": $183.33; "over $5,000.00": $291.67.
  assert.equal(withhold(833.33, 12, { allowances: 0 }).withholdingCents, 3333);
  assert.equal(withhold(3333.33, 12, { allowances: 0 }).withholdingCents, 18333);
  assert.equal(withhold(5000, 12, { allowances: 0 }).withholdingCents, 29167);
});

test("DC 2026: [N]/[NFC] per-period amounts are the annual tax divided by the pay periods", () => {
  // Biweekly $3,000, 2 allowances: 78,000 - 8,600 = 69,400; 3,500 + 8.5% x 9,400 = 4,299.00; / 26 = 165.346...
  const biweekly = withhold(3000, 26, { allowances: 2 });
  assert.equal(biweekly.detail.annualWages, "78000.00");
  assert.equal(biweekly.detail.annualTax, "4299");
  assert.equal(biweekly.withholdingCents, 16535);
  // Weekly $600, 1 allowance: 31,200 - 4,300 = 26,900; 400 + 6% x 16,900 = 1,414.00; / 52 = 27.1923...
  assert.equal(withhold(600, 52, { allowances: 1 }).withholdingCents, 2719);
  // Semimonthly $12,500, 0 allowances: 300,000; 19,650 + 9.25% x 50,000 = 24,275.00; / 24 = 1,011.4583...
  assert.equal(withhold(12500, 24, { allowances: 0 }).withholdingCents, 101146);
  // Monthly $100,000, 4 allowances: 1,200,000 - 17,200 = 1,182,800; 91,525 + 10.75% x 182,800 = 111,176.00; / 12 = 9,264.666...
  assert.equal(withhold(100000, 12, { allowances: 4 }).withholdingCents, 926467);
  // Quarterly $20,000, 1 allowance: 80,000 - 4,300 = 75,700; 3,500 + 8.5% x 15,700 = 4,834.50; / 4 = 1,208.625.
  assert.equal(withhold(20000, 4, { allowances: 1 }).withholdingCents, 120863);
});

test("DC 2026: wizard facts only - single claims one allowance", () => {
  const out = withhold(2500, 26, null, { filingStatus: "single" });
  // 65,000 - 4,300 = 60,700; 3,500 + 8.5% x 700 = 3,559.50; / 26 = 136.9038...
  assert.equal(out.detail.allowances, "1");
  assert.equal(out.withholdingCents, 13690);
});

test("DC 2026: wizard facts only - married filing jointly claims self, spouse and dependents", () => {
  const out = withhold(6000, 12, null, { filingStatus: "marriedJoint", dependents: 2 });
  // 72,000 - 4 x 4,300 = 54,800; 2,200 + 6.5% x 14,800 = 3,162.00; / 12 = 263.50.
  assert.equal(out.detail.allowances, "4");
  assert.equal(out.withholdingCents, 26350);
});

test("DC 2026: wizard facts only - filing status and age 65 / blind do not change the amount", () => {
  const facts = { dependents: 1, age65OrBlindCount: 2 };
  // 2 allowances: 52,000 - 8,600 = 43,400; 2,200 + 6.5% x 3,400 = 2,421.00; / 52 = 46.5576...
  const head = withhold(1000, 52, null, { ...facts, filingStatus: "headOfHousehold" });
  const separate = withhold(1000, 52, null, { ...facts, filingStatus: "marriedSeparate" });
  const single = withhold(1000, 52, null, { ...facts, filingStatus: "single" });
  assert.equal(head.detail.allowances, "2");
  assert.equal(head.withholdingCents, 4656);
  assert.equal(separate.withholdingCents, 4656);
  assert.equal(single.withholdingCents, 4656);
  // Married filing jointly adds the spouse allowance: 52,000 - 12,900 = 39,100; 400 + 6% x 29,100 = 2,146.00; / 52 = 41.2692...
  assert.equal(withhold(1000, 52, null, { ...facts, filingStatus: "marriedJoint" }).withholdingCents, 4127);
});

test("DC 2026: defaultCertificate maps the wizard facts to Form D-4 lines 1-2", () => {
  assert.deepEqual(defaultCertificate(pack.params, { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 }), {
    filingStatus: "Single",
    allowances: 1,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  assert.equal(
    defaultCertificate(pack.params, { filingStatus: "marriedJoint", dependents: 3, age65OrBlindCount: 1 }).allowances,
    5
  );
});

test("DC 2026: no D-4 on file (zero allowances), exemption, additional withholding, zero wages", () => {
  // FR-230: without a Form D-4 the employer withholds as if no allowances were claimed.
  // Biweekly $2,000: 52,000; 2,200 + 6.5% x 12,000 = 2,980.00; / 26 = 114.6153...
  assert.equal(withhold(2000, 26, { allowances: 0 }).withholdingCents, 11462);
  assert.equal(withhold(2000, 26, { exempt: true }).withholdingCents, 0);
  const base = withhold(2000, 26, null).withholdingCents;
  assert.equal(withhold(2000, 26, { additionalWithholdingCents: 2000 }).withholdingCents, base + 2000);
  assert.equal(withhold(0, 26, { additionalWithholdingCents: 2000 }).withholdingCents, 0);
  assert.throws(() => withhold(2000, 26, { allowances: -1 }), TypeError);
});
