"use strict";

// Virginia withholding tests.
//
// Official anchors (all read 2026-11-29):
//   * Virginia Tax, Income Tax Withholding Guide for Employers (Form 2614086, Rev. 10/26),
//     "Formula for Computing Tax to be Withheld" and its worked example (pp. 21-22).
//   * Virginia Tax, Employer Withholding Tables (July 2025 - December 2026):
//     "Virginia Income Tax Withholding Table For Wages Paid After July 1, 2025".
//   * Virginia Tax, Employer Withholding Tables (January 2027 and Later):
//     "Withholding Table for Wages Paid January 1, 2027, to December 31, 2027".
//
// How the official tables are built (verified against every row used here): each row
// ("at least" / "but less than") shows the formula amount for the row's upper limit.
// The Daily and Weekly tables are printed to the cent, so they are asserted exactly;
// the Bi-weekly, Semi-monthly and Monthly tables are printed in whole dollars, so the
// formula amount is compared after rounding to the nearest dollar.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/VA/formula");
const pack2026 = require("../../services/tax-engine/states/VA/2026");
const pack2027 = require("../../services/tax-engine/states/VA/2027");

const EXEMPTIONS = [0, 1, 2, 3, 4, 5];

function withholding(params, wageDollars, payPeriodsPerYear, personalExemptions, extra = {}) {
  return compute(params, {
    periodWagesCents: Math.round(wageDollars * 100),
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { personalExemptions, age65BlindExemptions: 0, ...extra },
  }).withholdingCents;
}

function nearestDollar(cents) {
  return Math.floor((cents + 50) / 100);
}

// ---------------------------------------------------------------------------
// 2026: official worked example
// ---------------------------------------------------------------------------

test("VA 2026: guide worked example p. 22 (semi-monthly $2,649, 5 exemptions; official $109.50 shown with W in whole dollars)", () => {
  const input = {
    periodWagesCents: 264900,
    payPeriodsPerYear: 24,
    filingStatus: "marriedJoint",
    dependents: 3,
    age65OrBlindCount: 0,
    certificate: { personalExemptions: 5, age65BlindExemptions: 0 },
  };
  const out = compute(pack2026.params, input);
  // ($2,649)24 - [$8,750 + ($930)5] = $63,576 - $13,400 = $50,176
  assert.equal(out.detail.annualGrossPay, "63576");
  assert.equal(out.detail.annualTaxableIncome, "50176");
  // $720 + 5.75% of $33,176 = $2,627.62; the guide prints "$720 + $1,908 = $2,628".
  assert.equal(out.detail.annualTax, "2627.62");
  // $2,627.62 / 24 = $109.48; the guide's $109.50 comes from the whole-dollar W.
  assert.equal(out.withholdingCents, 10948);
  assert.ok(Math.abs(out.withholdingCents - 10950) <= 2);
  // With W carried in whole dollars the printed figure is reproduced exactly.
  const asPrinted = compute({ ...pack2026.params, roundAnnualTaxToDollar: true }, input);
  assert.equal(asPrinted.detail.annualTax, "2628");
  assert.equal(asPrinted.withholdingCents, 10950);
});

// ---------------------------------------------------------------------------
// 2026: official tables for wages paid after July 1, 2025
// ---------------------------------------------------------------------------

test("VA 2026: Daily Payroll Period table, rows 98-100, 100-102, 198-200, 200-202 (0-5 exemptions, printed to the cent, P = 300)", () => {
  const rows = [
    [100, [321, 304, 286, 268, 250, 233]],
    [102, [333, 315, 297, 279, 262, 244]],
    [200, [896, 879, 861, 843, 825, 807]],
    [202, [908, 890, 872, 854, 837, 819]],
  ];
  for (const [upperLimit, expected] of rows) {
    for (const exemptions of EXEMPTIONS) {
      assert.equal(
        withholding(pack2026.params, upperLimit, 260, exemptions),
        expected[exemptions],
        `daily $${upperLimit}, ${exemptions} exemptions`
      );
    }
  }
});

test("VA 2026: Weekly table, rows 490-500, 500-510, 990-1000, 1000-1010 (0-5 exemptions, printed to the cent)", () => {
  const rows = [
    [500, [1412, 1319, 1230, 1140, 1051, 962]],
    [510, [1470, 1369, 1280, 1190, 1101, 1012]],
    [1000, [4287, 4184, 4082, 3979, 3876, 3773]],
    [1010, [4345, 4242, 4139, 4036, 3933, 3831]],
  ];
  for (const [upperLimit, expected] of rows) {
    for (const exemptions of EXEMPTIONS) {
      assert.equal(
        withholding(pack2026.params, upperLimit, 52, exemptions),
        expected[exemptions],
        `weekly $${upperLimit}, ${exemptions} exemptions`
      );
    }
  }
});

test("VA 2026: Bi-weekly table, rows 990-1000, 1000-1010, 1490-1500, 1500-1510 (0-5 exemptions, whole dollars)", () => {
  const rows = [
    [1000, [28, 26, 25, 23, 21, 19]],
    [1010, [29, 27, 25, 23, 22, 20]],
    [1500, [57, 55, 53, 51, 49, 47]],
    [1510, [58, 56, 53, 51, 49, 47]],
  ];
  for (const [upperLimit, expected] of rows) {
    for (const exemptions of EXEMPTIONS) {
      assert.equal(
        nearestDollar(withholding(pack2026.params, upperLimit, 26, exemptions)),
        expected[exemptions],
        `bi-weekly $${upperLimit}, ${exemptions} exemptions`
      );
    }
  }
});

test("VA 2026: Semi-monthly table, rows 1485-1500 and 1500-1515 (0-5 exemptions, whole dollars)", () => {
  const rows = [
    [1500, [55, 52, 50, 48, 46, 43]],
    [1515, [55, 53, 51, 49, 47, 44]],
  ];
  for (const [upperLimit, expected] of rows) {
    for (const exemptions of EXEMPTIONS) {
      assert.equal(
        nearestDollar(withholding(pack2026.params, upperLimit, 24, exemptions)),
        expected[exemptions],
        `semi-monthly $${upperLimit}, ${exemptions} exemptions`
      );
    }
  }
});

test("VA 2026: Monthly table, rows 2975-3000 and 3000-3025 (0-5 exemptions, whole dollars)", () => {
  const rows = [
    [3000, [109, 105, 100, 96, 91, 87]],
    [3025, [111, 106, 102, 97, 93, 88]],
  ];
  for (const [upperLimit, expected] of rows) {
    for (const exemptions of EXEMPTIONS) {
      assert.equal(
        nearestDollar(withholding(pack2026.params, upperLimit, 12, exemptions)),
        expected[exemptions],
        `monthly $${upperLimit}, ${exemptions} exemptions`
      );
    }
  }
});

// ---------------------------------------------------------------------------
// 2026: rate schedule and formula mechanics
// ---------------------------------------------------------------------------

test("VA 2026: rate schedule anchors (guide p. 21): T = $3,000 -> $60, T = $5,000 -> $120, T = $17,000 -> $720", () => {
  // Annual pay period, one personal exemption: T = wages - $8,750 - $930.
  assert.equal(withholding(pack2026.params, 12680, 1, 1), 6000);
  assert.equal(withholding(pack2026.params, 14680, 1, 1), 12000);
  assert.equal(withholding(pack2026.params, 26680, 1, 1), 72000);
  // Each bracket: 2% of T; $60 + 3%; $120 + 5%; $720 + 5.75%.
  assert.equal(withholding(pack2026.params, 10680, 1, 1), 2000); // T = 1,000
  assert.equal(withholding(pack2026.params, 13680, 1, 1), 9000); // T = 4,000
  assert.equal(withholding(pack2026.params, 19680, 1, 1), 37000); // T = 10,000
  assert.equal(withholding(pack2026.params, 109680, 1, 1), 549250); // T = 100,000: 720 + 5.75% x 83,000
});

test("VA 2026: E2 (age 65 and over / blind) exemptions are worth $800 each, E1 $930 each", () => {
  const out = compute(pack2026.params, {
    periodWagesCents: 500000,
    payPeriodsPerYear: 12,
    filingStatus: "marriedJoint",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { personalExemptions: 2, age65BlindExemptions: 3 },
  });
  // 60,000 - [8,750 + 2 x 930 + 3 x 800] = 46,990; 720 + 5.75% x 29,990 = 2,444.425; / 12 = 203.70
  assert.equal(out.detail.exemptionAllowance, "4260");
  assert.equal(out.detail.annualTaxableIncome, "46990");
  assert.equal(out.withholdingCents, 20370);
});

test("VA 2026: Pay Period Conversion Table (P) is applied for all eight frequencies (Daily = 300)", () => {
  const expectedPeriods = { 1: "1", 2: "2", 4: "4", 12: "12", 24: "24", 26: "26", 52: "52", 260: "300" };
  for (const [periods, used] of Object.entries(expectedPeriods)) {
    const out = compute(pack2026.params, {
      periodWagesCents: 120000,
      payPeriodsPerYear: Number(periods),
      filingStatus: "single",
      dependents: 0,
      age65OrBlindCount: 0,
    });
    assert.equal(out.detail.payPeriodsUsed, used);
    assert.ok(Number.isSafeInteger(out.withholdingCents) && out.withholdingCents >= 0);
  }
  // Quarterly $15,000, 1 exemption: 60,000 - 9,680 = 50,320; 720 + 5.75% x 33,320 = 2,635.90; / 4 = 658.975
  assert.equal(withholding(pack2026.params, 15000, 4, 1), 65898);
  // Semiannual $30,000, 1 exemption: same annual tax / 2 = 1,317.95
  assert.equal(withholding(pack2026.params, 30000, 2, 1), 131795);
});

test("VA 2026: nothing is withheld when annualized wages do not exceed the deductions, or on zero wages", () => {
  assert.equal(withholding(pack2026.params, 0, 26, 1), 0);
  // Weekly $186: 9,672 annualized is below $8,750 + $930 = $9,680.
  assert.equal(withholding(pack2026.params, 186, 52, 1), 0);
  // Weekly $200: T = 720; 2% = 14.40; / 52 = 0.28
  assert.equal(withholding(pack2026.params, 200, 52, 1), 28);
});

test("VA 2026: certificate options (exempt, additional withholding)", () => {
  assert.equal(withholding(pack2026.params, 2000, 26, 1, { exempt: true }), 0);
  assert.equal(
    withholding(pack2026.params, 2000, 26, 1, { additionalWithholdingCents: 2500 }),
    withholding(pack2026.params, 2000, 26, 1) + 2500
  );
});

// ---------------------------------------------------------------------------
// 2026: default mapping from wizard facts only (no certificate)
// ---------------------------------------------------------------------------

test("VA 2026 default mapping: single, no dependents -> E1 = 1 (bi-weekly $2,000)", () => {
  const out = compute(pack2026.params, {
    periodWagesCents: 200000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  // 52,000 - [8,750 + 930] = 42,320; 720 + 5.75% x 25,320 = 2,175.90; / 26 = 83.69
  assert.equal(out.detail.personalExemptions, "1");
  assert.equal(out.withholdingCents, 8369);
});

test("VA 2026 default mapping: married filing jointly, 2 dependents -> E1 = 4 (semi-monthly $3,000)", () => {
  const out = compute(pack2026.params, {
    periodWagesCents: 300000,
    payPeriodsPerYear: 24,
    filingStatus: "marriedJoint",
    dependents: 2,
    age65OrBlindCount: 0,
  });
  // 72,000 - [8,750 + 4 x 930] = 59,530; 720 + 5.75% x 42,530 = 3,165.475; / 24 = 131.89
  assert.equal(out.detail.personalExemptions, "4");
  assert.equal(out.withholdingCents, 13189);
});

test("VA 2026 default mapping: head of household, 1 dependent, 1 age-65/blind -> E1 = 2, E2 = 1 (weekly $900)", () => {
  const out = compute(pack2026.params, {
    periodWagesCents: 90000,
    payPeriodsPerYear: 52,
    filingStatus: "headOfHousehold",
    dependents: 1,
    age65OrBlindCount: 1,
  });
  // 46,800 - [8,750 + 2 x 930 + 800] = 35,390; 720 + 5.75% x 18,390 = 1,777.425; / 52 = 34.18
  assert.equal(out.detail.personalExemptions, "2");
  assert.equal(out.detail.age65BlindExemptions, "1");
  assert.equal(out.withholdingCents, 3418);
});

test("VA 2026 default mapping: married filing separately, no dependents -> E1 = 1 (monthly $4,000)", () => {
  const out = compute(pack2026.params, {
    periodWagesCents: 400000,
    payPeriodsPerYear: 12,
    filingStatus: "marriedSeparate",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  // 48,000 - 9,680 = 38,320; 720 + 5.75% x 21,320 = 1,945.90; / 12 = 162.16
  assert.equal(out.withholdingCents, 16216);
  assert.deepEqual(
    defaultCertificate(pack2026.params, { filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 0 }),
    { personalExemptions: 1, age65BlindExemptions: 0, additionalWithholdingCents: 0, exempt: false }
  );
});

// ---------------------------------------------------------------------------
// 2027: Withholding Table for Wages Paid January 1, 2027, to December 31, 2027
// ---------------------------------------------------------------------------

test("VA 2027: pack metadata and the only changed number (standard deduction $9,200)", () => {
  assert.equal(pack2027.taxYear, 2027);
  assert.equal(pack2027.effectiveFrom, "2027-01-01");
  assert.equal(pack2027.params.standardDeduction, 9200);
  assert.equal(pack2026.params.standardDeduction, 8750);
  assert.deepEqual(pack2027.params.rateSchedule, pack2026.params.rateSchedule);
  assert.equal(pack2027.params.personalExemption, pack2026.params.personalExemption);
  assert.equal(pack2027.params.age65BlindExemption, pack2026.params.age65BlindExemption);
});

test("VA 2027: worked example (semi-monthly $2,649, 5 exemptions; official $108.42 shown with W in whole dollars)", () => {
  const input = {
    periodWagesCents: 264900,
    payPeriodsPerYear: 24,
    filingStatus: "marriedJoint",
    dependents: 3,
    age65OrBlindCount: 0,
    certificate: { personalExemptions: 5, age65BlindExemptions: 0 },
  };
  const out = compute(pack2027.params, input);
  // ($2,649)24 - [$9,200 + ($930)5] = $63,576 - $13,850 = $49,726
  assert.equal(out.detail.annualTaxableIncome, "49726");
  // $720 + 5.75% of $32,726 = $2,601.745; the table document prints "$720 + $1,882 = $2,602".
  assert.equal(out.detail.annualTax, "2601.745");
  assert.equal(out.withholdingCents, 10841);
  assert.ok(Math.abs(out.withholdingCents - 10842) <= 1);
  const asPrinted = compute({ ...pack2027.params, roundAnnualTaxToDollar: true }, input);
  assert.equal(asPrinted.withholdingCents, 10842);
});

test("VA 2027: Weekly table, rows 500-510 and 1000-1010 (0-5 exemptions, printed to the cent)", () => {
  const rows = [
    [510, [1420, 1326, 1237, 1147, 1058, 968]],
    [1010, [4295, 4192, 4089, 3986, 3884, 3781]],
  ];
  for (const [upperLimit, expected] of rows) {
    for (const exemptions of EXEMPTIONS) {
      assert.equal(
        withholding(pack2027.params, upperLimit, 52, exemptions),
        expected[exemptions],
        `weekly $${upperLimit}, ${exemptions} exemptions`
      );
    }
  }
});

test("VA 2027: Bi-weekly 1000-1010 and 1500-1510, Semi-monthly 1500-1515, Monthly 3000-3025 (0-5 exemptions, whole dollars)", () => {
  const rows = [
    [26, 1010, [28, 26, 24, 22, 21, 19]],
    [26, 1510, [57, 55, 52, 50, 48, 46]],
    [24, 1515, [54, 52, 50, 48, 45, 43]],
    [12, 3025, [108, 104, 99, 95, 91, 86]],
  ];
  for (const [periods, upperLimit, expected] of rows) {
    for (const exemptions of EXEMPTIONS) {
      assert.equal(
        nearestDollar(withholding(pack2027.params, upperLimit, periods, exemptions)),
        expected[exemptions],
        `P=${periods} $${upperLimit}, ${exemptions} exemptions`
      );
    }
  }
});

test("VA 2027 default mapping: single, no dependents (bi-weekly $2,000) withholds less than 2026 by 5.75% of $450 / 26", () => {
  const input = {
    periodWagesCents: 200000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  };
  // 52,000 - [9,200 + 930] = 41,870; 720 + 5.75% x 24,870 = 2,150.025; / 26 = 82.69
  assert.equal(compute(pack2027.params, input).withholdingCents, 8269);
  assert.equal(compute(pack2026.params, input).withholdingCents, 8369);
});
