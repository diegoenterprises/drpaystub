"use strict";

// Nebraska withholding tests.
//
// The Nebraska Circular EN has no worked examples, so the expected values are rows of the
// Department of Revenue's own "Nebraska Income Tax Withholding Wage Bracket Tables", read on
// 2026-11-29 from the 2026 Circular EN (Rev. 11-2025, wages paid on or after January 1, 2026) and
// the 2027 Circular EN (Rev. 8-2026, wages paid on or after January 1, 2027), plus rows of the
// Percentage Method Tables themselves for wages above the wage-bracket tables.
//
// Each printed wage-bracket amount is the percentage method result for the MIDPOINT of the wage
// bracket, in dollars and cents, so rows are reproduced by feeding the midpoint wage.
// Row format: [at least, but less than, amounts in cents for 0..10 allowances]. `null` is a cell
// the table prints as "-" although the percentage method yields a few cents (10, 31 and 23 cents
// in the three cells met here): the tables do not print amounts under about 50 cents.
//
// The wage-bracket tables print the unadjusted percentage amount and shade the cells that do not
// meet the special 1.5% withholding requirement, so table rows are reproduced with
// `lowerWithholdingDocumented: true` (the employee has documented the lower amount). The special
// procedure itself is tested separately against the rule on Circular EN p. 9.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/NE/formula");
const pack2026 = require("../../services/tax-engine/states/NE/2026");
const pack2027 = require("../../services/tax-engine/states/NE/2027");

function withhold(pack, periodWagesCents, payPeriodsPerYear, maritalStatus, allowances, extra = {}) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { maritalStatus, allowances, ...extra },
  });
}

const c = (...dollars) => dollars.map((value) => (value === null ? null : Math.round(value * 100)));

const TABLES_2026 = [
  {
    name: "Single Persons - Weekly Payroll Period (Circular EN 2026 pp. 14-15)",
    periods: 52,
    status: "single",
    rows: [
      [300, 310, ...c(7.09, 5.58, 4.07, 2.55, 1.16, null, 0, 0, 0, 0, 0)],
      [600, 610, ...c(18.59, 16.62, 14.64, 12.66, 10.7, 9.19, 7.68, 6.17, 4.66, 3.15, 1.64)],
      [900, 910, ...c(31.81, 29.71, 27.6, 25.52, 23.48, 21.43, 19.39, 17.39, 15.42, 13.44, 11.47)],
    ],
  },
  {
    name: "Married Persons - Weekly Payroll Period (Circular EN 2026 pp. 16-17)",
    periods: 52,
    status: "married",
    rows: [
      [495, 505, ...c(10.13, 8.62, 7.11, 5.6, 4.09, 2.58, 1.37, null, 0, 0, 0)],
      [795, 805, ...c(21.54, 19.57, 17.59, 15.62, 13.75, 12.24, 10.73, 9.21, 7.7, 6.19, 4.68)],
      [1195, 1205, ...c(38.71, 36.67, 34.63, 32.59, 30.54, 28.51, 26.53, 24.55, 22.58, 20.6, 18.63)],
      [1495, 1505, ...c(52.15, 50.04, 47.94, 45.84, 43.74, 41.64, 39.53, 37.47, 35.43, 33.39, 31.35)],
    ],
  },
  {
    name: "Single Persons - Biweekly Payroll Period (Circular EN 2026 pp. 18-19)",
    periods: 26,
    status: "single",
    rows: [
      [495, 505, ...c(10.64, 7.62, 4.6, 1.95, 0, 0, 0, 0, 0, 0, 0)],
      [995, 1005, ...c(28.34, 24.39, 20.7, 17.68, 14.65, 11.63, 8.61, 5.59, 2.65, 0.53, 0)],
    ],
  },
  {
    name: "Married Persons - Biweekly Payroll Period (Circular EN 2026 pp. 20-21)",
    periods: 26,
    status: "married",
    rows: [
      [1000, 1020, ...c(20.6, 17.58, 14.56, 11.54, 8.51, 5.49, 2.98, 0.86, 0, 0, 0)],
      [1500, 1520, ...c(39.31, 35.36, 31.41, 27.64, 24.61, 21.59, 18.57, 15.55, 12.53, 9.5, 6.48)],
      [2000, 2020, ...c(60.46, 56.41, 52.46, 48.51, 44.56, 40.61, 36.66, 32.71, 28.76, 25.6, 22.58)],
      [2500, 2520, ...c(82.34, 78.14, 74.05, 69.96, 65.88, 61.8, 57.72, 53.76, 49.81, 45.85, 41.9)],
    ],
  },
];

const TABLES_2027 = [
  {
    name: "Single Persons - Biweekly Payroll Period (Circular EN 2027 pp. 18-19)",
    periods: 26,
    status: "single",
    rows: [
      [495, 505, ...c(10.47, 7.37, 4.26, 1.68, 0, 0, 0, 0, 0, 0, 0)],
      [995, 1005, ...c(27.22, 23.65, 20.36, 17.25, 14.14, 11.03, 7.92, 4.81, 2.07, 0, 0)],
      [1395, 1405, ...c(42.15, 38.47, 34.85, 31.29, 27.73, 24.16, 20.8, 17.69, 14.59, 11.48, 8.37)],
    ],
  },
  {
    name: "Married Persons - Biweekly Payroll Period (Circular EN 2027 pp. 20-21)",
    periods: 26,
    status: "married",
    rows: [
      [1000, 1020, ...c(20.26, 17.15, 14.04, 10.93, 7.82, 4.72, 2.41, null, 0, 0, 0)],
      [1500, 1520, ...c(37.43, 33.86, 30.3, 27.03, 23.92, 20.82, 17.71, 14.6, 11.49, 8.38, 5.27)],
      [2000, 2020, ...c(55.89, 52.31, 48.75, 45.19, 41.63, 38.06, 34.5, 30.94, 27.59, 24.48, 21.37)],
      [2500, 2520, ...c(74.99, 71.27, 67.59, 63.91, 60.23, 56.55, 52.95, 49.39, 45.83, 42.27, 38.7)],
      [2900, 2920, ...c(90.71, 86.91, 83.12, 79.32, 75.53, 71.79, 68.11, 64.44, 60.76, 57.08, 53.46)],
    ],
  },
  {
    name: "Single Persons - Monthly Payroll Period (Circular EN 2027 pp. 26-27)",
    periods: 12,
    status: "single",
    rows: [
      [1490, 1510, ...c(36.12, 29.39, 22.65, 15.92, 9.18, 3.62, 0, 0, 0, 0, 0)],
      [2490, 2510, ...c(71.28, 63.56, 55.84, 48.12, 41.38, 34.65, 27.91, 21.18, 14.44, 7.71, 2.58)],
    ],
  },
  {
    name: "Married Persons - Monthly Payroll Period (Circular EN 2027 pp. 28-29)",
    periods: 12,
    status: "married",
    rows: [
      [2475, 2505, ...c(53.57, 46.84, 40.1, 33.37, 26.63, 19.9, 13.16, 7.3, 2.57, 0, 0)],
      [3975, 4005, ...c(107.56, 99.84, 92.12, 84.4, 76.69, 68.97, 61.46, 54.73, 47.99, 41.26, 34.52)],
    ],
  },
];

for (const [pack, tables] of [
  [pack2026, TABLES_2026],
  [pack2027, TABLES_2027],
]) {
  for (const table of tables) {
    for (const [atLeast, lessThan, ...amounts] of table.rows) {
      test(`NE ${pack.taxYear}: Wage Bracket Table, ${table.name}, row ${atLeast}-${lessThan}, allowances 0-10 (bracket midpoint)`, () => {
        const midpointCents = ((atLeast + lessThan) / 2) * 100;
        amounts.forEach((cents, allowances) => {
          const out = withhold(pack, midpointCents, table.periods, table.status, allowances, { lowerWithholdingDocumented: true });
          if (cents === null) {
            // Printed as "-": the percentage method yields less than 50 cents here.
            assert.ok(out.withholdingCents > 0 && out.withholdingCents < 50, `${allowances} allowances: ${out.withholdingCents}`);
          } else {
            assert.equal(out.withholdingCents, cents, `${allowances} allowance(s)`);
          }
        });
      });
    }
  }
}

test("NE 2026: rule pack metadata and Withholding Allowance Table (Circular EN 2026 p. 9)", () => {
  assert.equal(pack2026.stateCode, "NE");
  assert.equal(pack2026.stateName, "NEBRASKA");
  assert.equal(pack2026.taxYear, 2026);
  assert.equal(pack2026.effectiveFrom, "2026-01-01");
  assert.deepEqual(pack2026.params.allowanceValue, { 260: 9.38, 52: 46.92, 26: 93.85, 24: 101.67, 12: 203.33, 4: 610, 2: 1220, 1: 2440 });
});

test("NE 2027: rule pack metadata and Withholding Allowance Table (Circular EN 2027 p. 9)", () => {
  assert.equal(pack2027.stateCode, "NE");
  assert.equal(pack2027.taxYear, 2027);
  assert.equal(pack2027.effectiveFrom, "2027-01-01");
  assert.equal(pack2027.status, "official");
  assert.deepEqual(pack2027.params.allowanceValue, { 260: 9.65, 52: 48.27, 26: 96.54, 24: 104.58, 12: 209.17, 4: 627.5, 2: 1255, 1: 2510 });
});

test("NE 2026: Percentage Method Tables, top rows for wages above the wage-bracket tables (pp. 12-13)", () => {
  // Table 1a Weekly Single: over $1,449 -> $56.18 plus 4.60% of excess over $1,449.
  assert.equal(withhold(pack2026, 144900, 52, "single", 0).withholdingCents, 5618);
  assert.equal(withhold(pack2026, 244900, 52, "single", 0).withholdingCents, 10218);
  // Table 2b Biweekly Married: over $3,189 -> $112.76 plus 4.60% of excess over $3,189.
  assert.equal(withhold(pack2026, 518900, 26, "married", 0).withholdingCents, 20476);
  // Table 4a Monthly Single: over $6,281 -> $243.53 plus 4.60% of excess over $6,281.
  assert.equal(withhold(pack2026, 1628100, 12, "single", 0).withholdingCents, 70353);
  // Table 7 Annual (same table as the NFC bulletin): Single over $75,370 -> $2,922.30 plus 4.60%;
  // Married over $82,920 -> $2,932.22 plus 4.60%.
  assert.equal(withhold(pack2026, 17537000, 1, "single", 0).withholdingCents, 752230);
  assert.equal(withhold(pack2026, 18292000, 1, "married", 0).withholdingCents, 753222);
});

test("NE 2026: Table 7 Annual with the $2,440 allowance (NFC bulletin steps 5-6): every bracket threshold", () => {
  const single = [[3430, 0], [6710, 7413], [21810, 56035], [31610, 97293], [40130, 134355], [75370, 292230]];
  const married = [[8190, 0], [13010, 10893], [32400, 73329], [50400, 149109], [62530, 201875], [82920, 293222]];
  for (const [threshold, cents] of single) {
    // one allowance: wages = threshold + $2,440
    assert.equal(withhold(pack2026, (threshold + 2440) * 100, 1, "single", 1).withholdingCents, cents, `single ${threshold}`);
  }
  for (const [threshold, cents] of married) {
    // two allowances: wages = threshold + $4,880
    assert.equal(withhold(pack2026, (threshold + 4880) * 100, 1, "married", 2).withholdingCents, cents, `married ${threshold}`);
  }
});

test("NE 2027: Percentage Method Tables, top rows for wages above the wage-bracket tables (pp. 12-13)", () => {
  // Table 2a Biweekly Single: over $2,984 -> $104.17 plus 4.03% of excess over $2,984.
  assert.equal(withhold(pack2027, 498400, 26, "single", 0).withholdingCents, 18477);
  // Table 4b Monthly Married: over $7,114 -> $228.28 plus 4.03% of excess over $7,114.
  assert.equal(withhold(pack2027, 1711400, 12, "married", 0).withholdingCents, 63128);
  // Table 7 Annual: Single over $77,590 -> $2,709.04 plus 4.03%; Married over $85,370 -> $2,739.68 plus 4.03%.
  assert.equal(withhold(pack2027, 17759000, 1, "single", 0).withholdingCents, 673904);
  assert.equal(withhold(pack2027, 18537000, 1, "married", 0).withholdingCents, 676968);
});

test("NE 2026 vs 2027: the same pay stub changes on the first 2027 payment date (biweekly $2,010, married, 2 allowances)", () => {
  // 2026 Married Biweekly row 2,000-2,020: 52.46; 2027 Married Biweekly row 2,000-2,020: 48.75.
  assert.equal(withhold(pack2026, 201000, 26, "married", 2).withholdingCents, 5246);
  assert.equal(withhold(pack2027, 201000, 26, "married", 2).withholdingCents, 4875);
});

test("NE 2026: special withholding procedure (Circular EN p. 9), single, biweekly $1,000", () => {
  // Wage-bracket row 995-1,005 (Single): 1 allowance 24.39; 3 allowances 17.68; 4 allowances 14.65;
  // 5 allowances 11.63. 1.5% of the taxable wage is $15.00.
  // 3 allowances: 17.68 is not below 1.5% of wages -> unchanged.
  assert.equal(withhold(pack2026, 100000, 26, "single", 3).withholdingCents, 1768);
  // 4 allowances: 14.65 is below $15.00 but is at least 50% of the one-allowance amount (12.195) -> unchanged.
  const four = withhold(pack2026, 100000, 26, "single", 4);
  assert.equal(four.withholdingCents, 1465);
  assert.equal(four.detail.specialProcedureAdjusted, "false");
  // 5 allowances: 11.63 is below $15.00 and below 50% of 24.39 -> raised to at least 50% of 24.39 = 12.195 -> 12.20.
  const five = withhold(pack2026, 100000, 26, "single", 5);
  assert.equal(five.withholdingCents, 1220);
  assert.equal(five.detail.specialProcedureAdjusted, "true");
  assert.ok(five.assumptions.some((line) => /raised/.test(line)));
  // 9 allowances: 0.53 -> 12.20.
  assert.equal(withhold(pack2026, 100000, 26, "single", 9).withholdingCents, 1220);
});

test("NE 2026: special withholding procedure, married, biweekly $1,010 (reference = two allowances, 14.56)", () => {
  // Wage-bracket row 1,000-1,020 (Married): 2 allowances 14.56; 4 allowances 8.51; 5 allowances 5.49.
  // 1.5% of the taxable wage is $15.15; 50% of 14.56 is 7.28.
  assert.equal(withhold(pack2026, 101000, 26, "married", 2).withholdingCents, 1456);
  assert.equal(withhold(pack2026, 101000, 26, "married", 4).withholdingCents, 851);
  assert.equal(withhold(pack2026, 101000, 26, "married", 5).withholdingCents, 728);
});

test("NE 2026: special withholding procedure is lifted by employee documentation or for employers with 24 or fewer employees", () => {
  assert.equal(withhold(pack2026, 100000, 26, "single", 5, { lowerWithholdingDocumented: true }).withholdingCents, 1163);
  assert.equal(withhold(pack2026, 100000, 26, "single", 5, { employerSubjectToSpecialWithholding: false }).withholdingCents, 1163);
});

test("NE 2027: special withholding procedure uses the 2027 tables (single, biweekly $1,000)", () => {
  // 2027 Single Biweekly row 995-1,005: 1 allowance 23.65; 5 allowances 11.03. 50% of 23.65 = 11.825 -> 11.83.
  assert.equal(withhold(pack2027, 100000, 26, "single", 5).withholdingCents, 1183);
  assert.equal(withhold(pack2027, 100000, 26, "single", 5, { lowerWithholdingDocumented: true }).withholdingCents, 1103);
});

test("NE 2026: wizard facts only, single with no dependents (Single Biweekly row 995-1,005, 1 allowance)", () => {
  const out = compute(pack2026.params, { periodWagesCents: 100000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(out.withholdingCents, 2439);
  assert.equal(out.detail.maritalStatus, "single");
  assert.equal(out.detail.allowances, "1");
  assert.deepEqual(out.localComponents, []);
});

test("NE 2026: wizard facts only, married filing jointly (Married Biweekly row 2,000-2,020: 2 allowances, and 4 with two dependents)", () => {
  const base = { periodWagesCents: 201000, payPeriodsPerYear: 26, filingStatus: "marriedJoint", age65OrBlindCount: 0 };
  const noKids = compute(pack2026.params, { ...base, dependents: 0 });
  assert.equal(noKids.detail.maritalStatus, "married");
  assert.equal(noKids.detail.allowances, "2");
  assert.equal(noKids.withholdingCents, 5246);
  const twoKids = compute(pack2026.params, { ...base, dependents: 2 });
  assert.equal(twoKids.detail.allowances, "4");
  assert.equal(twoKids.withholdingCents, 4456);
});

test("NE 2026: wizard facts only, head of household with one dependent uses the Single table with 3 allowances (row 995-1,005)", () => {
  const out = compute(pack2026.params, { periodWagesCents: 100000, payPeriodsPerYear: 26, filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 0 });
  assert.equal(out.detail.maritalStatus, "single");
  assert.equal(out.detail.allowances, "3");
  assert.equal(out.withholdingCents, 1768);
});

test("NE 2026: wizard facts only, married filing separately checks Single (row 995-1,005, 1 allowance); age-65/blind count has no W-4N allowance", () => {
  const out = compute(pack2026.params, { periodWagesCents: 100000, payPeriodsPerYear: 26, filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 2 });
  assert.equal(out.detail.maritalStatus, "single");
  assert.equal(out.detail.allowances, "1");
  assert.equal(out.withholdingCents, 2439);
  assert.ok(out.assumptions.some((line) => /age 65 or blindness/.test(line)));
});

test("NE 2027: wizard facts only (Single Monthly row 2,490-2,510, 1 allowance; Married Monthly row 3,975-4,005, 3 allowances)", () => {
  const single = compute(pack2027.params, { periodWagesCents: 250000, payPeriodsPerYear: 12, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(single.withholdingCents, 6356);
  const married = compute(pack2027.params, { periodWagesCents: 399000, payPeriodsPerYear: 12, filingStatus: "marriedJoint", dependents: 1, age65OrBlindCount: 0 });
  assert.equal(married.withholdingCents, 8440);
});

test("NE: default certificate", () => {
  const cert = (filingStatus, dependents) => defaultCertificate(pack2026.params, { filingStatus, dependents, age65OrBlindCount: 0 });
  assert.deepEqual([cert("single", 0).maritalStatus, cert("single", 0).allowances, cert("single", 2).allowances], ["single", 1, 3]);
  assert.deepEqual([cert("marriedJoint", 0).maritalStatus, cert("marriedJoint", 0).allowances, cert("marriedJoint", 3).allowances], ["married", 2, 5]);
  assert.deepEqual([cert("marriedSeparate", 1).maritalStatus, cert("marriedSeparate", 1).allowances], ["single", 2]);
  assert.deepEqual([cert("headOfHousehold", 0).maritalStatus, cert("headOfHousehold", 0).allowances, cert("headOfHousehold", 2).allowances], ["single", 2, 4]);
  assert.equal(cert("single", 0).lowerWithholdingDocumented, false);
  assert.equal(cert("single", 0).employerSubjectToSpecialWithholding, true);
});

test("NE 2026: no Form W-4N on file means single with no allowances (Circular EN; Form W-4N instructions)", () => {
  // Single Weekly row 600-610, column 0.
  assert.equal(withhold(pack2026, 60500, 52, "single", 0).withholdingCents, 1859);
});

test("NE 2026: Form W-4N line 2 additional withholding and line 3 exempt", () => {
  assert.equal(withhold(pack2026, 100000, 26, "single", 1, { additionalWithholdingCents: 1000 }).withholdingCents, 3439);
  assert.equal(withhold(pack2026, 100000, 26, "single", 1, { exempt: true }).withholdingCents, 0);
});

test("NE 2026 and 2027: zero and very low wages withhold nothing; every pay frequency is supported", () => {
  for (const pack of [pack2026, pack2027]) {
    for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
      assert.equal(withhold(pack, 0, periods, "single", 1).withholdingCents, 0);
      // $5,000 a year with one allowance is below the allowance plus the zero bracket.
      assert.equal(withhold(pack, Math.floor(500000 / periods), periods, "single", 1).withholdingCents, 0);
    }
  }
});

test("NE: an unknown marital status is rejected", () => {
  assert.throws(() => withhold(pack2026, 100000, 26, "joint", 1), /maritalStatus/);
});
