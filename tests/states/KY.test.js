"use strict";

// Kentucky state income tax withholding - certification tests.
//
// Official sources (all read 2026-11-29):
//   * 2026 Kentucky Withholding Tax Formula, Form 42A003(TCF)(10-2025)
//     https://revenue.ky.gov/Forms/2026%20Withholding%20Formula.pdf
//   * Kentucky Withholding Tax Table 2026, Form 42A003(T)
//     https://revenue.ky.gov/Forms/2026%20WH%20Tax%20Tables.pdf
//
// The 42A003(T) wage-bracket tables print, for each bracket, the formula result
// at the bracket midpoint rounded to the cent. Every table row below is
// therefore reproduced exactly by running the formula on the midpoint wage.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/KY/formula");
const pack = require("../../services/tax-engine/states/KY/2026");
const pack2027 = require("../../services/tax-engine/states/KY/2027");
const { D } = require("../../services/tax-engine/decimal");

const FREQUENCY = { weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 };

function withhold(params, dollars, payPeriodsPerYear, extra = {}) {
  return compute(params, {
    periodWagesCents: Math.round(dollars * 100),
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    ...extra,
  });
}

test("KY 2026 pack: standard deduction $3,360 and 3.5% rate (42A003(TCF)(10-2025) heading lines)", () => {
  assert.equal(pack.stateCode, "KY");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.params.standardDeduction, 3360);
  assert.equal(pack.params.rate, 0.035);
});

test("KY 2026: official example 1 - monthly wages $3,270 (42A003(TCF)(10-2025))", () => {
  const out = withhold(pack.params, 3270, 12, { certificate: {} });
  assert.equal(out.detail.annualWages, "39240");
  assert.equal(out.detail.taxableWages, "35880");
  assert.equal(out.detail.annualTax, "1255.8");
  assert.equal(out.withholdingCents, 10465); // "$104.65 (monthly withholding)"
});

test("KY 2026: official example 2 - bi-weekly wages $1,500 (42A003(TCF)(10-2025))", () => {
  // The sheet prints: $1,500 x 26 = $39,000; $39,000 - $3,360 = $35,640;
  // x 3.5% = $1,247.40; / 26. The final figure is printed as "$47" (the cents
  // were dropped in the 2026 edition; the 2025 edition printed "$54.97" for
  // the same layout). $1,247.40 / 26 = $47.9769..., i.e. $47.98, which also
  // agrees with the cent-precision 2026 bi-weekly table.
  const out = withhold(pack.params, 1500, 26, { certificate: {} });
  assert.equal(out.detail.annualWages, "39000");
  assert.equal(out.detail.taxableWages, "35640");
  assert.equal(out.detail.annualTax, "1247.4");
  assert.equal(out.withholdingCents, 4798);
});

test("KY 2026: 'more than one W-2' figure on the formula sheet, $117.60 = rate x standard deduction", () => {
  assert.equal(D(pack.params.standardDeduction).times(pack.params.rate).toFixed(2), "117.60");
});

// [at least, but less than, tax] exactly as printed in the 2026 42A003(T) tables.
const TABLE_ROWS = {
  weekly: [
    [60, 70, "0.01"], // first row with tax
    [500, 510, "15.41"],
    [1000, 1010, "32.91"],
    [1500, 1510, "50.41"],
    [1520, 1530, "51.11"], // last row of the weekly table
  ],
  biweekly: [
    [1000, 1020, "30.83"],
    [1500, 1520, "48.33"],
    [2000, 2020, "65.83"],
    [2320, 2340, "77.03"],
    [3000, 3020, "100.83"],
  ],
  semimonthly: [
    [1500, 1520, "47.95"],
    [2440, 2460, "80.85"],
    [2500, 2520, "82.95"],
  ],
  monthly: [
    [2000, 2040, "60.90"],
    [3240, 3280, "104.30"],
    [4000, 4040, "130.90"],
    [4880, 4920, "161.70"],
    [6000, 6040, "200.90"],
  ],
};

for (const [frequency, rows] of Object.entries(TABLE_ROWS)) {
  for (const [atLeast, butLessThan, tax] of rows) {
    test(`KY 2026: 42A003(T) ${frequency} table, row ${atLeast}-${butLessThan} = $${tax} (formula at bracket midpoint)`, () => {
      const midpoint = (atLeast + butLessThan) / 2;
      const out = withhold(pack.params, midpoint, FREQUENCY[frequency], { certificate: {} });
      assert.equal(out.withholdingCents, Math.round(Number(tax) * 100));
    });
  }
}

// Closing line of each table: "3.5% of All Over $<top> Plus $<amount>". The amount
// is the tax printed for the last bracket (the bracket of the table's width that
// ends at <top>), i.e. the formula at that bracket's midpoint.
const CLOSING_LINES = [
  ["weekly", 1530, 10, "51.11"],
  ["biweekly", 3060, 20, "102.23"],
  ["semimonthly", 3260, 20, "108.85"],
  ["monthly", 6320, 40, "210.70"],
];

for (const [frequency, top, width, amount] of CLOSING_LINES) {
  test(`KY 2026: 42A003(T) ${frequency} table closing line "3.5% of All Over $${top} Plus $${amount}"`, () => {
    const out = withhold(pack.params, top - width / 2, FREQUENCY[frequency], { certificate: {} });
    assert.equal(out.withholdingCents, Math.round(Number(amount) * 100));
  });
}

test("KY 2026: weekly wages below $3,360 / 52 = $64.62 withhold nothing (first taxed table row is 60-70)", () => {
  assert.equal(withhold(pack.params, 40, 52).withholdingCents, 0);
  assert.equal(withhold(pack.params, 64.61, 52).withholdingCents, 0);
});

test("KY 2026: above the weekly table the formula stays within half a bracket of the table's closing line", () => {
  // Closing line: "3.5% of All Over $1,530 Plus $51.11". $51.11 is the tax at the
  // midpoint of the last $10 bracket, so the table line trails the exact formula
  // by 3.5% x $5 = $0.175 for every wage above the table.
  const wage = 2500;
  const tableLine = 51.11 + 0.035 * (wage - 1530);
  const out = withhold(pack.params, wage, 52);
  assert.equal(out.withholdingCents, 8524); // (2,500 x 52 - 3,360) x 3.5% / 52 = 85.2384...
  assert.ok(Math.abs(out.withholdingCents / 100 - tableLine) <= 0.18);
});

test("KY 2026: daily pay uses the supplied 260 pay periods; the printed daily table assumes 365", () => {
  // Formula with the wizard's daily frequency (260): (101 x 260 - 3,360) x 3.5% / 260 = 3.0827.
  const out = withhold(pack.params, 101, 260);
  assert.equal(out.withholdingCents, 308);
  assert.ok(out.assumptions.some((line) => /260 pay periods/.test(line)));
  // 42A003(T) daily table rows are the same formula on a 365-day year:
  // row 100-102 = 3.21, row 150-152 = 4.96, row 200-202 = 6.71, last row 212-214 = 7.13.
  const daily365 = (midpoint) =>
    D(midpoint).times(365).minus(pack.params.standardDeduction).times(pack.params.rate).div(365).toFixed(2);
  assert.equal(daily365(101), "3.21");
  assert.equal(daily365(151), "4.96");
  assert.equal(daily365(201), "6.71");
  assert.equal(daily365(213), "7.13");
});

test("KY 2026: annual, semiannual and quarterly frequencies apply the same annual formula", () => {
  // (50,000 - 3,360) x 3.5% = 1,632.40
  assert.equal(withhold(pack.params, 50000, 1).withholdingCents, 163240);
  assert.equal(withhold(pack.params, 25000, 2).withholdingCents, 81620);
  assert.equal(withhold(pack.params, 12500, 4).withholdingCents, 40810);
});

// ---- wizard facts only (no certificate): pins the default mapping ----

test("KY wizard default: single, no dependents, bi-weekly $1,500", () => {
  const out = compute(pack.params, {
    periodWagesCents: 150000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(out.withholdingCents, 4798);
  assert.deepEqual(out.localComponents, []);
});

test("KY wizard default: filing status, dependents and age-65/blind do not change withholding", () => {
  for (const filingStatus of ["single", "marriedJoint", "marriedSeparate", "headOfHousehold"]) {
    const out = compute(pack.params, {
      periodWagesCents: 327000,
      payPeriodsPerYear: 12,
      filingStatus,
      dependents: 3,
      age65OrBlindCount: 2,
    });
    assert.equal(out.withholdingCents, 10465, filingStatus);
  }
});

test("KY wizard default: zero wages and wages below the standard deduction withhold nothing", () => {
  const base = { payPeriodsPerYear: 52, filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 0 };
  assert.equal(compute(pack.params, { ...base, periodWagesCents: 0 }).withholdingCents, 0);
  assert.equal(compute(pack.params, { ...base, periodWagesCents: 6000 }).withholdingCents, 0);
});

test("KY default certificate: not exempt, no additional withholding", () => {
  assert.deepEqual(
    defaultCertificate(pack.params, { filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 1 }),
    { exempt: false, additionalWithholdingCents: 0 }
  );
});

test("KY certificate overrides: Form K-4 exemption and additional withholding", () => {
  assert.equal(withhold(pack.params, 1500, 26, { certificate: { exempt: true } }).withholdingCents, 0);
  assert.equal(
    withhold(pack.params, 1500, 26, { certificate: { additionalWithholdingCents: 2500 } }).withholdingCents,
    4798 + 2500
  );
});

// ---- 2027 ----

test("KY 2027 pack: $3,470 standard deduction (DOR release of September 11, 2026) and 3.5% rate (KRS 141.020)", () => {
  assert.equal(pack2027.taxYear, 2027);
  assert.equal(pack2027.effectiveFrom, "2027-01-01");
  assert.equal(pack2027.params.standardDeduction, 3470);
  assert.equal(pack2027.params.standardDeduction - pack.params.standardDeduction, 110); // "an increase of $110.00"
  assert.equal(pack2027.params.rate, 0.035);
});

test("KY 2027: formula applied to the announced 2027 standard deduction (derived, no 2027 worked example published yet)", () => {
  // (3,270 x 12 - 3,470) x 3.5% = 1,251.95; / 12 = 104.3291...
  assert.equal(withhold(pack2027.params, 3270, 12).withholdingCents, 10433);
  // (1,500 x 26 - 3,470) x 3.5% = 1,243.55; / 26 = 47.8288...
  assert.equal(withhold(pack2027.params, 1500, 26).withholdingCents, 4783);
  // (1,000 x 52 - 3,470) x 3.5% = 1,698.55; / 52 = 32.6644...
  assert.equal(withhold(pack2027.params, 1000, 52).withholdingCents, 3266);
});
