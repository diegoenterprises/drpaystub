"use strict";

// Illinois withholding tests.
//
// Every expected amount below is printed in Booklet IL-700-T (R-12/25), "Illinois
// Withholding Tax Tables", effective January 1, 2026 (Illinois Department of Revenue),
// read on 2026-11-29: the two worked examples (pp. 3-4) and rows of the Daily (p. 5),
// Weekly (pp. 6-10), Bi-weekly (pp. 11-14), Semi-monthly (pp. 15-18) and Monthly (from
// p. 19) Payroll Period tables.
//
// How the tables relate to the formula: each table amount is the automated payroll
// method evaluated at the MIDPOINT of the wage bracket and rounded to the nearest cent
// (half a cent rounds up). The tests therefore feed the bracket midpoint and expect the
// printed amount to the cent. The closing "$X or more" line of a table is the formula
// at exactly $X.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/IL/formula");
const pack = require("../../services/tax-engine/states/IL/2026");
const { D } = require("../../services/tax-engine/decimal");

const cents = (dollars) => Math.round(dollars * 100);

function withhold(wages, payPeriodsPerYear, basicAllowances, additionalAllowances = 0, extra = {}) {
  return compute(pack.params, {
    periodWagesCents: cents(wages),
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { basicAllowances, additionalAllowances, ...extra },
  });
}

/** rows: [[wageAtWhichToEvaluate, [amount for 0 allowances, 1, 2, ...]], ...] */
function assertTableRows(payPeriodsPerYear, rows) {
  for (const [wages, amounts] of rows) {
    amounts.forEach((expected, allowances) => {
      assert.equal(
        withhold(wages, payPeriodsPerYear, allowances).withholdingCents,
        cents(expected),
        `wages $${wages}, ${allowances} Line 1 allowance(s), ${payPeriodsPerYear} pay periods`
      );
    });
  }
}

test("IL 2026 pack: rate and allowance values printed in IL-700-T (R-12/25)", () => {
  assert.equal(pack.stateCode, "IL");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.effectiveFrom, "2026-01-01");
  assert.equal(pack.params.rate, 0.0495);
  assert.equal(pack.params.basicAllowance, 2925);
  assert.equal(pack.params.additionalAllowance, 1000);
  assert.equal(pack.params.dailyPayPeriodsPerYear, 365);
});

test("IL 2026: IL-700-T p. 4 automated payroll method example (weekly $800, Line 1 = 2, Line 2 = 2 -> $32.13)", () => {
  const out = withhold(800, 52, 2, 2);
  assert.equal(out.withholdingCents, 3213);
  // Intermediate values the booklet prints: Step 2c $7,850; Step 2d $150.96; Step 3 $649.04.
  assert.equal(out.detail.annualAllowances, "7850.00");
  assert.equal(Number(out.detail.exemptionPerPeriod).toFixed(2), "150.96");
  assert.equal(Number(out.detail.taxableWages).toFixed(2), "649.04");
  assert.deepEqual(out.localComponents, []);
  assert.deepEqual(out.assumptions, []);
});

test("IL 2026: IL-700-T p. 3 tax-table example (weekly $300, Line 1 = 2, Line 2 = 1 -> $9.33 - $0.95 = $8.38)", () => {
  // The table amount belongs to the $300-$302 bracket, i.e. the formula at its $301 midpoint.
  assert.equal(withhold(301, 52, 2, 0).withholdingCents, 933);
  assert.equal(withhold(301, 52, 2, 1).withholdingCents, 838);
  // At exactly $300 the automated method may differ from the table by at most
  // half the $2 bracket x 4.95% (5 cents) plus one cent of rounding.
  const exact = withhold(300, 52, 2, 1).withholdingCents;
  assert.ok(Math.abs(exact - 838) <= 6, `automated method ${exact} vs table 838`);
  assert.equal(exact, 833);
});

test("IL 2026: Weekly Payroll Period table, pp. 6-10: rows $0-$2 (p. 6), $300-$302 (p. 9), $498-$500 and '$500 or more' (p. 10)", () => {
  assertTableRows(52, [
    [1, [0.05]],
    [301, [14.9, 12.12, 9.33, 6.55, 3.76, 0.98]],
    [499, [24.7, 21.92, 19.13, 16.35, 13.56, 10.78, 7.99, 5.21, 2.43]],
    [500, [24.75, 21.97, 19.18, 16.4, 13.61, 10.83, 8.04, 5.26, 2.48]],
  ]);
});

test("IL 2026: Bi-weekly Payroll Period table, pp. 11-14: rows $500-$525 in $5 brackets (p. 13), $995-$1,000 and '$1,000 or more' (p. 14)", () => {
  assertTableRows(26, [
    [502.5, [24.87, 19.31, 13.74, 8.17, 2.6]],
    [507.5, [25.12, 19.55, 13.98, 8.42, 2.85]],
    [512.5, [25.37, 19.8, 14.23, 8.66, 3.09]],
    [517.5, [25.62, 20.05, 14.48, 8.91, 3.34]],
    [522.5, [25.86, 20.3, 14.73, 9.16, 3.59]],
    [997.5, [49.38, 43.81, 38.24, 32.67, 27.1, 21.53, 15.96, 10.4, 4.83]],
    [1000, [49.5, 43.93, 38.36, 32.79, 27.23, 21.66, 16.09, 10.52, 4.95]],
  ]);
});

test("IL 2026: Semi-monthly Payroll Period table, pp. 15-18: rows $995-$1,000 and '$1,000 or more' (p. 18)", () => {
  assertTableRows(24, [
    [997.5, [49.38, 43.34, 37.31, 31.28, 25.25, 19.21, 13.18, 7.15, 1.11]],
    [1000, [49.5, 43.47, 37.43, 31.4, 25.37, 19.34, 13.3, 7.27, 1.24]],
  ]);
});

test("IL 2026: Monthly Payroll Period table, from p. 19: rows $900-$1,020 in $10 brackets (pp. 20-21)", () => {
  assertTableRows(12, [
    [905, [44.8, 32.73, 20.67, 8.6]],
    [915, [45.29, 33.23, 21.16, 9.1]],
    [925, [45.79, 33.72, 21.66, 9.59]],
    [935, [46.28, 34.22, 22.15, 10.09]],
    [945, [46.78, 34.71, 22.65, 10.58]],
    [955, [47.27, 35.21, 23.14, 11.08]],
    [965, [47.77, 35.7, 23.64, 11.57]],
    [975, [48.26, 36.2, 24.13, 12.07]],
    [985, [48.76, 36.69, 24.63, 12.56, 0.5]],
    [995, [49.25, 37.19, 25.12, 13.06, 0.99]],
    [1005, [49.75, 37.68, 25.62, 13.55, 1.49]],
    [1015, [50.24, 38.18, 26.11, 14.05, 1.98]],
  ]);
});

test("IL 2026: Daily Payroll Period table, p. 5: rows $98-$100 and '$100 or more' use 1/365 of each allowance", () => {
  assertTableRows(260, [
    [99, [4.9, 4.5, 4.11, 3.71, 3.31, 2.92, 2.52, 2.12, 1.73, 1.33, 0.93]],
    [100, [4.95, 4.55, 4.16, 3.76, 3.36, 2.97, 2.57, 2.17, 1.78, 1.38, 0.98]],
  ]);
  const out = withhold(100, 260, 1);
  assert.equal(out.detail.payPeriodsPerYear, "365");
  assert.ok(out.assumptions.some((line) => line.includes("365")));
});

test("IL 2026: 'subtract for each Line 2 allowance' amounts printed on the tables ($0.14 / $0.95 / $1.90 / $2.06 / $4.13)", () => {
  // The printed subtraction is one Line 2 allowance x 4.95% / pay periods, rounded to the cent
  // (half a cent rounds up: monthly $4.125 -> $4.13).
  const printed = [[365, 14], [52, 95], [26, 190], [24, 206], [12, 413]];
  for (const [periods, expectedCents] of printed) {
    const credit = D(pack.params.additionalAllowance).times(pack.params.rate).div(periods);
    assert.equal(credit.toCents(), expectedCents, `${periods} pay periods`);
  }
  // Through compute(): tax with and without one Line 2 allowance. Both amounts are rounded
  // separately, so the difference may be one cent away from the printed subtraction.
  const perLine2 = (wages, periods) =>
    withhold(wages, periods, 0, 0).withholdingCents - withhold(wages, periods, 0, 1).withholdingCents;
  assert.equal(perLine2(100, 260), 14);
  assert.equal(perLine2(500, 52), 95);
  assert.equal(perLine2(1000, 26), 190);
  assert.equal(perLine2(1000, 24), 206);
  assert.ok(Math.abs(perLine2(1000, 12) - 413) <= 1);
});

test("IL 2026: high wages follow the tables' closing line ('4.95% of the amount in excess of $X plus ...')", () => {
  // Weekly: 4.95% x ($2,000 - $500) + $24.75 (0 allowances) = $99.00
  assert.equal(withhold(2000, 52, 0).withholdingCents, 9900);
  // Weekly: 4.95% x ($4,000 - $500) + $21.97 (1 allowance) = $195.22
  assert.equal(withhold(4000, 52, 1).withholdingCents, 19522);
  // Bi-weekly: 4.95% x ($5,000 - $1,000) + $38.36 (2 allowances) = $236.36
  assert.equal(withhold(5000, 26, 2).withholdingCents, 23636);
  // Semi-monthly: 4.95% x ($10,000 - $1,000) + $31.40 (3 allowances) = $476.90
  assert.equal(withhold(10000, 24, 3).withholdingCents, 47690);
  // Daily: 4.95% x ($400 - $100) + $4.55 (1 allowance) = $19.40
  assert.equal(withhold(400, 260, 1).withholdingCents, 1940);
});

test("IL 2026: half a cent rounds up, as the tables do (weekly $500, 8 allowances: $2.475 -> $2.48)", () => {
  const out = withhold(500, 52, 8);
  assert.equal(out.detail.unroundedTax, "2.475");
  assert.equal(out.withholdingCents, 248);
  // Monthly $1,000-$1,010 bracket, 4 allowances: $1.485 -> $1.49
  assert.equal(withhold(1005, 12, 4).withholdingCents, 149);
});

test("IL 2026: wages at or below the allowances withhold nothing; zero wages withhold zero", () => {
  assert.equal(withhold(0, 26, 1).withholdingCents, 0);
  assert.equal(withhold(112.5, 26, 1).withholdingCents, 0);
  assert.equal(withhold(100, 26, 3).withholdingCents, 0);
  // Blank cells of the weekly table: $300-$302 with 6 or more allowances.
  assert.equal(withhold(301, 52, 6).withholdingCents, 0);
});

test("IL 2026: Form IL-W-4 Line 3 additional amount is added after the formula (Step 5); exempt status withholds nothing", () => {
  assert.equal(withhold(800, 52, 2, 2, { additionalWithholdingCents: 1000 }).withholdingCents, 4213);
  assert.equal(withhold(0, 52, 2, 2, { additionalWithholdingCents: 1000 }).withholdingCents, 0);
  const exempt = withhold(800, 52, 2, 2, { exempt: true });
  assert.equal(exempt.withholdingCents, 0);
  assert.ok(exempt.assumptions.some((line) => line.includes("exempt")));
});

test("IL 2026: annual, semiannual and quarterly periods divide the allowances by 1, 2 and 4", () => {
  // (60,000 - 2,925) x 4.95% = 2,825.2125
  assert.equal(withhold(60000, 1, 1).withholdingCents, 282521);
  // (30,000 - 1,462.50) x 4.95% = 1,412.60625
  assert.equal(withhold(30000, 2, 1).withholdingCents, 141261);
  // (15,000 - 731.25) x 4.95% = 706.303125
  assert.equal(withhold(15000, 4, 1).withholdingCents, 70630);
});

test("IL 2026 wizard facts: single, no dependents, bi-weekly $2,000 -> Line 1 = 1", () => {
  const input = { periodWagesCents: 200000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.deepEqual(defaultCertificate(pack.params, input), {
    basicAllowances: 1,
    additionalAllowances: 0,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  const out = compute(pack.params, input);
  // (2,000 - 112.50) x 4.95% = 93.43125
  assert.equal(out.withholdingCents, 9343);
  assert.equal(out.assumptions.length, 1);
  assert.match(out.assumptions[0], /Line 1 = 1 basic allowance/);
});

test("IL 2026 wizard facts: married filing jointly, 2 dependents, monthly $6,000 -> Line 1 = 4", () => {
  const out = compute(pack.params, {
    periodWagesCents: 600000, payPeriodsPerYear: 12, filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 0,
  });
  assert.equal(out.detail.basicAllowances, "4");
  // (6,000 - 975) x 4.95% = 248.7375
  assert.equal(out.withholdingCents, 24874);
});

test("IL 2026 wizard facts: head of household, 1 dependent, 1 age-65/blind exemption, weekly $1,000 -> Line 1 = 2, Line 2 = 1", () => {
  const out = compute(pack.params, {
    periodWagesCents: 100000, payPeriodsPerYear: 52, filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 1,
  });
  assert.equal(out.detail.basicAllowances, "2");
  assert.equal(out.detail.additionalAllowances, "1");
  // (1,000 - 6,850 / 52) x 4.95% = 42.9793...
  assert.equal(out.withholdingCents, 4298);
});

test("IL 2026 wizard facts: married filing separately is one basic allowance, like single", () => {
  const base = { periodWagesCents: 300000, payPeriodsPerYear: 24, dependents: 0, age65OrBlindCount: 0 };
  const separate = compute(pack.params, { ...base, filingStatus: "marriedSeparate" });
  const single = compute(pack.params, { ...base, filingStatus: "single" });
  // (3,000 - 121.875) x 4.95% = 142.4671875
  assert.equal(separate.withholdingCents, 14247);
  assert.equal(separate.withholdingCents, single.withholdingCents);
});

test("IL 2026 wizard facts: income above the IL-W-4 exemption limits adds a note but does not change the formula", () => {
  const out = compute(pack.params, {
    periodWagesCents: 3000000, payPeriodsPerYear: 12, filingStatus: "single", dependents: 0, age65OrBlindCount: 0,
  });
  // (30,000 - 243.75) x 4.95% = 1,472.934375
  assert.equal(out.withholdingCents, 147293);
  assert.ok(out.assumptions.some((line) => line.includes("$250,000")));
  const joint = compute(pack.params, {
    periodWagesCents: 3000000, payPeriodsPerYear: 12, filingStatus: "marriedJoint", dependents: 0, age65OrBlindCount: 0,
  });
  assert.ok(!joint.assumptions.some((line) => line.includes("$500,000")));
});

test("IL 2026: invalid certificate values are rejected", () => {
  assert.throws(() => withhold(800, 52, -1), TypeError);
  assert.throws(() => withhold(800, 52, 1.5), TypeError);
});
