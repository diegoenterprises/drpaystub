"use strict";

// South Carolina state income tax withholding - certification tests.
//
// Official sources (all read 2026-11-29):
//   * Formula for Computing South Carolina 2026 Withholding Tax, WH-1603F (Rev. 11/4/25)
//     https://dor.sc.gov/sites/dor/files/forms/WH1603F_2026.pdf
//   * Withholding Tax Tables 2026, WH-1603 (Rev. 10/30/25)
//     https://dor.sc.gov/sites/dor/files/forms/WH1603_2026.pdf
//   * Formula for Computing South Carolina 2027 Withholding Tax, WH-1603F (Rev. 10/28/26)
//     https://dor.sc.gov/sites/dor/files/forms/WH1603F_2027.pdf
//   * Withholding Tax Tables 2027, WH-1603 (Rev. 11/19/26)
//     https://dor.sc.gov/sites/dor/files/forms/WH1603_2027.pdf
//
// How the WH-1603 tables relate to the WH-1603F formula: every table cell is
// the formula evaluated at the midpoint of the wage bracket and rounded UP to
// the next whole dollar (for example the 2026 formula example, $10.575 a week
// for $750 with 3 allowances, appears as 11 in the weekly 740-760 row; the
// daily 360-364 row prints 15 for an exact value of 14.004). The table tests
// below therefore compare ceil(annual formula tax / pay periods) with the
// printed whole-dollar amount, which must match exactly.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/SC/formula");
const pack = require("../../services/tax-engine/states/SC/2026");
const pack2027 = require("../../services/tax-engine/states/SC/2027");
const { D } = require("../../services/tax-engine/decimal");

const FREQUENCY = { daily: 260, weekly: 52, biweekly: 26, semimonthly: 24, monthly: 12 };

function withhold(params, dollars, payPeriodsPerYear, allowances, extra = {}) {
  return compute(params, {
    periodWagesCents: Math.round(dollars * 100),
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { allowances },
    ...extra,
  });
}

/** Whole-dollar amount as the WH-1603 tables print it: formula amount rounded up. */
function tableDollars(out, payPeriodsPerYear) {
  return Number(D(out.detail.annualTax).div(payPeriodsPerYear).round(0, "up").toString());
}

// ---------------------------------------------------------------- 2026 ----

test("SC 2026 pack: constants printed on WH-1603F (Rev. 11/4/25)", () => {
  assert.equal(pack.stateCode, "SC");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.params.allowanceAmount, 5000);
  assert.deepEqual(pack.params.percentageDeduction, { name: "standard deduction", rate: 0.1, maximum: 7500 });
  assert.deepEqual(pack.params.taxTable, [
    { over: 0, base: 0, rate: 0 },
    { over: 3640, base: 0, rate: 0.03 },
    { over: 18230, base: 437.7, rate: 0.06 },
  ]);
});

test("SC 2026: official example - $750 weekly, 3 allowances (WH-1603F Rev. 11/4/25)", () => {
  const out = withhold(pack.params, 750, 52, 3);
  assert.equal(out.detail.annualWages, "39000"); // $750 x 52
  assert.equal(out.detail.personalAllowance, "15000"); // 3 x $5,000
  assert.equal(out.detail.percentageDeduction, "3900"); // $39,000 x 10%
  assert.equal(out.detail.taxableIncome, "20100");
  assert.equal(out.detail.annualTax, "549.9"); // both methods: "$549.90 total to be withheld"
  assert.equal(out.withholdingCents, 1058); // "$549.90 / 52 = $10.58 state tax per week"
});

test("SC 2026: Subtraction Method constants agree with the Addition Method schedule (WH-1603F)", () => {
  // 3% bracket: taxable x 3% - $109.20; 6% bracket: taxable x 6% - $656.10.
  for (const taxable of [3640, 10000, 18230, 20100, 60000]) {
    const annualWages = taxable; // zero allowances: taxable income = annual wages
    const out = withhold(pack.params, annualWages, 1, 0);
    const subtraction =
      taxable < 18230 ? D(taxable).times(0.03).minus(109.2) : D(taxable).times(0.06).minus(656.1);
    assert.equal(out.detail.annualTax, subtraction.toString(), `taxable ${taxable}`);
  }
  // "Maximum tax 1st bracket", yearly column: $437.70.
  assert.equal(withhold(pack.params, 18230, 1, 0).detail.annualTax, "437.7");
});

test("SC 2026: zero allowances get neither the personal allowance nor the standard deduction (WH-1603F step II)", () => {
  const out = withhold(pack.params, 750, 52, 0);
  assert.equal(out.detail.personalAllowance, "0");
  assert.equal(out.detail.percentageDeduction, "0");
  assert.equal(out.detail.taxableIncome, "39000");
  assert.equal(out.withholdingCents, 3238); // (39,000 x 6% - 656.10) / 52 = 32.3827
});

test("SC 2026: standard deduction is capped at $7,500 (WH-1603F step II)", () => {
  const out = withhold(pack.params, 8000, 12, 1); // $96,000 a year, 10% = $9,600 > cap
  assert.equal(out.detail.percentageDeduction, "7500");
  assert.equal(out.detail.taxableIncome, "83500");
  assert.equal(out.withholdingCents, 36283); // (83,500 x 6% - 656.10) / 12 = 362.825
});

// [at least, but less than, [tax for 0, 1, 2, 3 allowances]] as printed in WH-1603 (2026).
const TABLES_2026 = {
  daily: [
    [100, 104, [4, 2, 2, 1]],
    [148, 152, [7, 5, 4, 3]],
    [200, 204, [10, 8, 7, 5]],
    [300, 304, [16, 13, 12, 11]],
    [360, 364, [20, 17, 16, 15]], // last row
  ],
  weekly: [
    [400, 420, [12, 7, 4, 1]],
    [740, 760, [33, 23, 17, 11]],
    [1000, 1020, [48, 37, 31, 25]],
  ],
  biweekly: [
    [980, 1020, [35, 18, 12, 6]],
    [1980, 2020, [95, 72, 60, 49]],
  ],
  semimonthly: [
    [980, 1020, [33, 17, 10, 4]],
    [1980, 2020, [93, 69, 56, 44]],
  ],
  monthly: [
    [1980, 2020, [66, 33, 20, 8]],
    [3260, 3300, [143, 98, 73, 48]],
  ],
};

// [at least, but less than, [tax for 0, 1, 2, 3 (, 4) allowances]] as printed in WH-1603 (2027).
const TABLES_2027 = {
  daily: [
    [100, 104, [3, 2, 2, 2, 2]],
    [200, 204, [9, 7, 7, 7, 6]],
    [300, 304, [14, 13, 12, 12, 11]],
    [360, 364, [17, 16, 15, 15, 14]], // last row
  ],
  weekly: [
    [200, 210, [5, 3, 2, 2, 1]],
    [400, 420, [10, 7, 6, 5]],
    [600, 620, [21, 15, 13, 11, 8]],
    [740, 760, [28, 22, 20, 17]],
    [1000, 1020, [41, 35, 33, 31]],
    [1200, 1220, [52, 46, 44, 41, 39]], // last row
  ],
  biweekly: [
    [980, 1020, [29, 19, 15, 13]],
    [1500, 1540, [56, 44, 40, 35, 31]],
    [1980, 2020, [81, 69, 65, 60]],
    [2740, 2780, [121, 109, 104, 100, 95]], // last row
  ],
  semimonthly: [
    [980, 1020, [27, 17, 15, 13, 11]],
    [1980, 2020, [79, 66, 61, 56, 52]],
  ],
  monthly: [
    [1980, 2020, [54, 34, 29, 25, 21]],
    [3260, 3300, [120, 94, 85, 75, 65]],
  ],
};

function tableTests(year, params, tables) {
  for (const [frequency, rows] of Object.entries(tables)) {
    for (const [atLeast, butLessThan, taxes] of rows) {
      test(`SC ${year}: WH-1603 ${frequency} table, row ${atLeast}-${butLessThan}, allowances 0-${taxes.length - 1} = ${taxes.join("/")}`, () => {
        const midpoint = (atLeast + butLessThan) / 2;
        taxes.forEach((printed, allowances) => {
          const out = withhold(params, midpoint, FREQUENCY[frequency], allowances);
          assert.equal(tableDollars(out, FREQUENCY[frequency]), printed, `${allowances} allowance(s)`);
          // The cent-precision formula result never exceeds the rounded-up table amount
          // and is within one dollar of it.
          assert.ok(out.withholdingCents <= printed * 100);
          assert.ok(out.withholdingCents > (printed - 1) * 100 - 1);
        });
      });
    }
  }
}

tableTests(2026, pack.params, TABLES_2026);

// ---- wizard facts only (no certificate): pins the default mapping ----

test("SC wizard default: single, no dependents -> 1 allowance (bi-weekly $2,000, 2026)", () => {
  const out = compute(pack.params, {
    periodWagesCents: 200000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(out.detail.allowances, "1");
  // 52,000 - 5,000 - 5,200 = 41,800; x 6% - 656.10 = 1,851.90; / 26 = 71.2269 (table row 1,980-2,020 prints 72)
  assert.equal(out.withholdingCents, 7123);
  assert.equal(tableDollars(out, 26), 72);
  assert.deepEqual(out.localComponents, []);
});

test("SC wizard default: head of household with 1 dependent -> 3 allowances, reproducing the official $750 weekly example", () => {
  const out = compute(pack.params, {
    periodWagesCents: 75000,
    payPeriodsPerYear: 52,
    filingStatus: "headOfHousehold",
    dependents: 1,
    age65OrBlindCount: 0,
  });
  assert.equal(out.detail.allowances, "3");
  assert.equal(out.withholdingCents, 1058);
});

test("SC wizard default: married filing jointly with 2 dependents -> 4 allowances; married filing separately -> 1", () => {
  const joint = compute(pack.params, {
    periodWagesCents: 101000,
    payPeriodsPerYear: 52,
    filingStatus: "marriedJoint",
    dependents: 2,
    age65OrBlindCount: 1,
  });
  assert.equal(joint.detail.allowances, "4");
  // 52,520 - 20,000 - 5,252 = 27,268; x 6% - 656.10 = 979.98; / 52 = 18.8458
  assert.equal(joint.withholdingCents, 1885);
  assert.ok(joint.assumptions.some((line) => /age 65 or blindness/.test(line)));

  const separate = compute(pack.params, {
    periodWagesCents: 101000,
    payPeriodsPerYear: 52,
    filingStatus: "marriedSeparate",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(separate.detail.allowances, "1");
  assert.equal(tableDollars(separate, 52), 37); // weekly table row 1,000-1,020, 1 allowance
  assert.equal(separate.withholdingCents, 3615); // 1,879.98 / 52 = 36.1535
});

test("SC default certificate mapping (SC W-4 worksheet lines A, B, C and E)", () => {
  const facts = (filingStatus, dependents) => ({ filingStatus, dependents, age65OrBlindCount: 0 });
  assert.equal(defaultCertificate(pack.params, facts("single", 0)).allowances, 1);
  assert.equal(defaultCertificate(pack.params, facts("marriedSeparate", 0)).allowances, 1);
  assert.equal(defaultCertificate(pack.params, facts("marriedJoint", 0)).allowances, 2);
  assert.equal(defaultCertificate(pack.params, facts("headOfHousehold", 0)).allowances, 2);
  assert.equal(defaultCertificate(pack.params, facts("marriedJoint", 3)).allowances, 5);
});

test("SC: zero wages withhold nothing; exemption and additional withholding overrides", () => {
  assert.equal(withhold(pack.params, 0, 26, 2).withholdingCents, 0);
  assert.equal(withhold(pack.params, 750, 52, 3, { certificate: { allowances: 3, exempt: true } }).withholdingCents, 0);
  assert.equal(
    withhold(pack.params, 750, 52, 3, { certificate: { allowances: 3, additionalWithholdingCents: 1000 } })
      .withholdingCents,
    2058
  );
});

// ---------------------------------------------------------------- 2027 ----

test("SC 2027 pack: constants printed on WH-1603F (Rev. 10/28/26)", () => {
  assert.equal(pack2027.taxYear, 2027);
  assert.equal(pack2027.effectiveFrom, "2027-01-01");
  assert.equal(pack2027.params.allowanceAmount, 2250);
  assert.deepEqual(pack2027.params.percentageDeduction, { name: "SCIAD", rate: 0.1, maximum: 3750 });
  assert.deepEqual(pack2027.params.taxTable, [
    { over: 0, base: 0, rate: 0.0199 },
    { over: 19000, base: 378.1, rate: 0.0521 },
  ]);
});

test("SC 2027: official example - $1,000 weekly, 3 allowances (WH-1603F Rev. 10/28/26)", () => {
  const out = withhold(pack2027.params, 1000, 52, 3);
  assert.equal(out.detail.annualWages, "52000");
  assert.equal(out.detail.personalAllowance, "6750"); // 3 x $2,250
  assert.equal(out.detail.percentageDeduction, "3750"); // lesser of $3,750 or $52,000 x 10%
  assert.equal(out.detail.taxableIncome, "41500");
  assert.equal(out.detail.annualTax, "1550.35"); // both methods: "$1,550.35 total to be withheld"
  assert.equal(out.withholdingCents, 2981); // "$1,550.35 / 52 = $29.81 state tax per week"
});

test("SC 2027: Subtraction Method constant agrees with the Addition Method schedule (WH-1603F)", () => {
  for (const taxable of [19000, 41500, 150000]) {
    const out = withhold(pack2027.params, taxable, 1, 0);
    assert.equal(out.detail.annualTax, D(taxable).times(0.0521).minus(611.8).toString(), `taxable ${taxable}`);
  }
  // Below $19,000 the rate is a flat 1.99%.
  assert.equal(withhold(pack2027.params, 10000, 1, 0).detail.annualTax, "199");
});

tableTests(2027, pack2027.params, TABLES_2027);

test("SC 2027: above the weekly table the formula stays within $1 of the table's closing line", () => {
  // Closing line: "Amount shown on line above plus 5.21% of excess over $1,220";
  // line above (row 1,200-1,220) prints 52 / 46 / 44 / 41 for 0-3 allowances.
  const lastRow = [52, 46, 44, 41];
  lastRow.forEach((printed, allowances) => {
    const out = withhold(pack2027.params, 2000, 52, allowances);
    const tableLine = printed + 0.0521 * (2000 - 1220);
    assert.ok(Math.abs(out.withholdingCents / 100 - tableLine) < 1, `${allowances} allowance(s)`);
  });
  assert.equal(withhold(pack2027.params, 2000, 52, 0).withholdingCents, 9243); // (104,000 x 5.21% - 611.80) / 52
});

test("SC 2027 wizard default: same allowance mapping, 2027 amounts (single, bi-weekly $2,000)", () => {
  const out = compute(pack2027.params, {
    periodWagesCents: 200000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(out.detail.allowances, "1");
  // 52,000 - 2,250 - 3,750 = 46,000; x 5.21% - 611.80 = 1,784.80; / 26 = 68.6461 (table row prints 69)
  assert.equal(out.withholdingCents, 6865);
  assert.equal(tableDollars(out, 26), 69);
});
