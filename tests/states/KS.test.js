"use strict";

// Kansas withholding tests.
//
// Expected values are official Kansas Department of Revenue figures read on 2026-11-29:
//   * the worked example of the "Percentage Formula" section of the Kansas Withholding Tax Guide,
//     KW-100 (Rev. 10-24; rates for wages paid on or after July 1, 2024, still in force in 2026),
//   * rows of the Department's wage-bracket withholding tables (KW-100 from p. 21; also published
//     separately as https://ksrevenue.gov/pdf/whtables.pdf). KW-100 states that "the wage bracket
//     tables are calculated using the percentage formula, with the results rounded and placed in
//     convenient brackets"; each printed amount is the formula result for the MIDPOINT of the wage
//     bracket, rounded to the whole dollar, so rows are reproduced by feeding the midpoint wage.
//     Row format below: [at least, but less than, amounts for 0..10 allowances].

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/KS/formula");
const pack = require("../../services/tax-engine/states/KS/2026");
const { D } = require("../../services/tax-engine/decimal");

function withhold(periodWagesCents, payPeriodsPerYear, allowanceRate, allowances, extra = {}) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { allowanceRate, allowances, ...extra },
  });
}

test("KS 2026: rule pack metadata (KW-100 tables in force since July 1, 2024)", () => {
  assert.equal(pack.stateCode, "KS");
  assert.equal(pack.stateName, "KANSAS");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.params.personalAllowance, 9160);
  assert.equal(pack.params.additionalAllowance, 2320);
  assert.deepEqual(Object.keys(pack.params.percentageTables).map(Number).sort((a, b) => a - b), [1, 2, 4, 12, 24, 26, 52, 260]);
});

test("KS 2026: official example, KW-100 Percentage Formula (Esmeralda Espinoza: $2,000 semi-monthly, married, spouse no income, 3 allowances)", () => {
  const out = withhold(200000, 24, "joint", 3);
  assert.equal(out.detail.annualAllowanceAmount, "20640.00"); // "$18,320 + $2,320 = $20,640"
  assert.equal(out.detail.periodAllowanceAmount, "860.00"); // "$20,640 / 24 = $860"
  assert.equal(out.detail.netWages, "1140.00"); // "$2,000 - $860 = $1,140"
  assert.equal(out.detail.perPeriodTaxUnrounded, "41.444"); // "$797 x 5.2% = $41.44"
  assert.equal(out.withholdingCents, 4100); // "which may be rounded to $41"
});

test("KS 2026: KW-100 allowance table (per payroll period, to the cent)", () => {
  // [pay periods, married filing joint $18,320, single/HoH/MFS $9,160, each dependent $2,320]
  const table = [
    [260, "70.46", "35.23", "8.92"],
    [52, "352.31", "176.15", "44.62"],
    [26, "704.62", "352.31", "89.23"],
    [24, "763.33", "381.67", "96.67"],
    [12, "1526.67", "763.33", "193.33"],
    [4, "4580.00", "2290.00", "580.00"],
    [2, "9160.00", "4580.00", "1160.00"],
    [1, "18320.00", "9160.00", "2320.00"],
  ];
  for (const [periods, joint, single, dependent] of table) {
    assert.equal(withhold(100000, periods, "joint", 2).detail.periodAllowanceAmount, joint, `joint, ${periods}`);
    assert.equal(withhold(100000, periods, "single", 1).detail.periodAllowanceAmount, single, `single, ${periods}`);
    assert.equal(D(pack.params.additionalAllowance).div(periods).toFixed(2), dependent, `dependent, ${periods}`);
    // Each further allowance adds $2,320 a year to the personal exemption amount.
    assert.equal(withhold(100000, periods, "single", 2).detail.annualAllowanceAmount, "11480.00");
    assert.equal(withhold(100000, periods, "joint", 3).detail.annualAllowanceAmount, "20640.00");
  }
  // First allowance at the joint rate is one $9,160 exemption; zero allowances give nothing.
  assert.equal(withhold(100000, 1, "joint", 1).detail.annualAllowanceAmount, "9160.00");
  assert.equal(withhold(100000, 1, "joint", 0).detail.annualAllowanceAmount, "0.00");
  assert.equal(withhold(100000, 1, "single", 0).detail.annualAllowanceAmount, "0.00");
});

const TABLES = [
  {
    name: "SINGLE Persons - WEEKLY Payroll Period",
    periods: 52,
    rate: "single",
    rows: [
      [395, 405, 17, 8, 6, 3, 1, 0],
      [605, 615, 28, 19, 17, 14, 12, 10, 7, 5, 3, 0, 0],
      [615, 625, 29, 19, 17, 15, 13, 10, 8, 6, 3, 1, 0],
      [695, 705, 33, 24, 21, 19, 17, 14],
      [995, 1005, 50, 40, 38, 35, 33, 30],
      [1085, 1095, 55, 45, 43, 40, 38, 35, 33, 30, 28, 26, 23],
    ],
  },
  {
    name: "MARRIED Persons - WEEKLY Payroll Period",
    periods: 52,
    rate: "joint",
    rows: [
      [600, 620, 24, 14, 5, 3, 1, 0],
      [1140, 1160, 52, 42, 33, 31, 29, 26, 24, 22, 19, 17, 15],
      [1160, 1180, 53, 43, 34, 32, 30, 27, 25, 23, 20, 18, 16],
      [1200, 1220, 55, 46, 36, 34, 32, 29, 27, 25, 22, 20, 18],
      [1500, 1520, 72, 62, 52, 50, 47, 45],
      [2120, 2140, 107, 97, 87, 85, 82, 80, 77, 75, 72, 70, 67],
    ],
  },
  {
    name: "SINGLE Persons - BI-WEEKLY Payroll Period",
    periods: 26,
    rate: "single",
    rows: [
      [1105, 1125, 51, 32, 28, 23, 19, 14, 9, 5, 0, 0, 0],
      [1125, 1145, 52, 33, 29, 24, 20, 15, 10, 6, 1, 0, 0],
      [1145, 1165, 53, 35, 30, 25, 21, 16, 11, 7, 2, 0, 0],
      [1165, 1185, 54, 36, 31, 26, 22, 17, 12, 8, 3, 0, 0],
      [1185, 1205, 56, 37, 32, 27, 23, 18, 13, 9, 4, 0, 0],
      // The printed 9-allowance cell of this row is 0; see the dedicated test below (null = not asserted here).
      [1205, 1225, 57, 38, 33, 28, 24, 19, 14, 10, 5, null, 0],
      [1225, 1245, 58, 39, 34, 29, 25, 20, 15, 11, 6, 2, 0],
      [1245, 1265, 59, 40, 35, 30, 26, 21, 17, 12, 7, 3, 0],
      [1265, 1285, 60, 41, 36, 31, 27, 22, 18, 13, 8, 4, 0],
      [1985, 2005, 100, 81, 76, 71, 66, 61],
      [2165, 2185, 110, 91, 86, 81, 76, 71, 66, 61, 56, 51, 46],
    ],
  },
  {
    name: "MARRIED Persons - BI-WEEKLY Payroll Period",
    periods: 26,
    rate: "joint",
    rows: [
      [970, 1010, 35, 17, 0, 0, 0, 0],
      [1970, 2010, 87, 69, 50, 46, 41, 36],
      [2290, 2330, 104, 85, 67, 62, 58, 53, 48, 44, 39, 35, 30],
      [2330, 2370, 107, 87, 69, 64, 60, 55, 51, 46, 41, 37, 32],
      [2970, 3010, 142, 123, 103, 98, 93, 88],
      [4210, 4250, 212, 192, 172, 167, 162, 157, 152, 147, 142, 137, 132],
    ],
  },
  {
    name: "SINGLE Persons - SEMI-MONTHLY Payroll Period",
    periods: 24,
    rate: "single",
    rows: [
      [1225, 1245, 57, 37, 32, 27, 21, 16, 11, 6, 1, 0, 0],
      [1245, 1265, 58, 38, 33, 28, 23, 18, 12, 7, 2, 0, 0],
      [2185, 2205, 110, 89, 84, 78, 73, 68, 62, 57, 51, 46, 41],
    ],
  },
  {
    name: "MARRIED Persons - SEMI-MONTHLY Payroll Period",
    periods: 24,
    rate: "joint",
    rows: [
      [1930, 1970, 84, 64, 44, 39],
      [1970, 2010, 86, 66, 46, 41], // the bracket KW-100 cites for its $2,000 example
      [2290, 2330, 102, 82, 63, 58, 53, 48, 42, 37, 32, 27, 22],
      [2330, 2370, 105, 85, 65, 60, 55, 50, 45, 40, 35, 29, 24],
      [4210, 4250, 210, 188, 167, 162, 156, 151, 145, 140, 135, 129, 124],
    ],
  },
  {
    name: "SINGLE Persons - MONTHLY Payroll Period",
    periods: 12,
    rate: "single",
    rows: [
      [1950, 2010, 87, 48, 38, 28, 18, 7],
      [2970, 3030, 143, 101, 91, 81, 71, 60],
      [3510, 3570, 173, 131, 120, 109, 99, 89, 79, 68, 58, 48, 38],
      [3570, 3630, 177, 134, 123, 113, 102, 92, 82, 72, 62, 51, 41],
      [6390, 6450, 334, 292, 281, 270, 259, 248, 238, 227, 216, 205, 195],
    ],
  },
  {
    name: "MARRIED Persons - MONTHLY Payroll Period",
    periods: 12,
    rate: "joint",
    rows: [
      [2500, 2580, 96, 57, 17, 7, 0, 0],
      [4580, 4660, 205, 165, 125, 115, 105, 95, 85, 75, 65, 55, 45],
      [4660, 4740, 209, 169, 129, 119, 109, 99, 89, 79, 69, 59, 49],
      [5940, 6020, 281, 238, 196, 186, 176, 166],
      [8420, 8500, 419, 377, 334, 323, 312, 302, 291, 280, 269, 258, 248],
    ],
  },
  {
    name: "SINGLE Persons - DAILY or MISC. Payroll Period",
    periods: 260,
    rate: "single",
    rows: [
      [295, 300, 16, 14, 13, 13, 12, 12, 11, 11, 10, 10, 9],
      [535, 540, 29, 27, 26, 26, 25, 25, 24, 24, 23, 23, 22],
    ],
  },
  {
    name: "MARRIED Persons - DAILY or MISC. Payroll Period",
    periods: 260,
    rate: "joint",
    rows: [
      [295, 300, 14, 12, 10, 10, 9, 9, 8, 8, 7, 7, 6],
      [370, 375, 18, 16, 14, 14, 13, 13, 12, 12, 11, 11, 10],
    ],
  },
];

for (const table of TABLES) {
  for (const [atLeast, lessThan, ...amounts] of table.rows) {
    test(`KS 2026: wage-bracket table ${table.name}, row ${atLeast}-${lessThan}, allowances 0-${amounts.length - 1} (bracket midpoint)`, () => {
      const midpointCents = Math.round(((atLeast + lessThan) / 2) * 100);
      amounts.forEach((dollars, allowances) => {
        if (dollars === null) return;
        const out = withhold(midpointCents, table.periods, table.rate, allowances);
        assert.equal(out.withholdingCents, dollars * 100, `${allowances} allowance(s)`);
      });
    });
  }
}

test("KS 2026: wage-bracket table SINGLE BI-WEEKLY row 1,205-1,225, 9 allowances: printed 0, formula $0.51 (table accurate to $1)", () => {
  // The only cell of the 400+ table cells checked here that the percentage formula does not
  // reproduce: at the $1,215 midpoint the formula gives (1,215 - 1,066.15 - 139) x 5.2% = $0.5122,
  // which rounds to $1, while the printed table shows 0 (re-read twice from the Department's PDF).
  // KW-100 says the wage-bracket tables are the percentage formula "with the results rounded and
  // placed in convenient brackets", so the two methods can differ by a dollar; the formula is the rule.
  const out = withhold(121500, 26, "single", 9);
  assert.equal(out.detail.perPeriodTaxUnrounded, "0.5122");
  assert.ok(Math.abs(out.withholdingCents - 0) <= 100);
  assert.equal(out.withholdingCents, 100);
});

test("KS 2026: wages above the last wage bracket use the percentage formula (Table 7 Annual and Table 4 Monthly rows)", () => {
  // Table 7(a) Annual, Single: over $26,605 -> $1,196.00 plus 5.58% of excess over $26,605.
  assert.equal(withhold(2660500, 1, "single", 0).withholdingCents, 119600);
  assert.equal(withhold(12660500, 1, "single", 0).withholdingCents, 677600); // 1,196 + 5.58% x 100,000
  // Table 7(b) Annual, Married: over $54,240 -> $2,392.00 plus 5.58% of excess over $54,240.
  assert.equal(withhold(5424000, 1, "joint", 0).withholdingCents, 239200);
  assert.equal(withhold(15424000, 1, "joint", 0).withholdingCents, 797200); // 2,392 + 5.58% x 100,000
  // Table 4(b) Monthly, Married: over $4,520 -> $199.33 plus 5.58% of excess over $4,520.
  assert.equal(withhold(1452000, 12, "joint", 0).withholdingCents, 75700); // 199.33 + 558.00 = 757.33
  // Table 4(a) Monthly, Single: over $2,217 -> $99.67 plus 5.58% of excess over $2,217.
  assert.equal(withhold(1221700, 12, "single", 0).withholdingCents, 65800); // 99.67 + 558.00 = 657.67
});

test("KS 2026: no Form K-4 on file means the Single rate with no allowances (KW-100; K-4 instructions)", () => {
  // SINGLE WEEKLY row 695-705, column 0.
  assert.equal(withhold(70000, 52, "single", 0).withholdingCents, 3300);
});

test("KS 2026: wizard facts only, single with no dependents (SINGLE WEEKLY row 695-705, 1 allowance)", () => {
  const out = compute(pack.params, { periodWagesCents: 70000, payPeriodsPerYear: 52, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(out.withholdingCents, 2400);
  assert.equal(out.detail.allowanceRate, "single");
  assert.equal(out.detail.allowances, "1");
  assert.deepEqual(out.localComponents, []);
});

test("KS 2026: wizard facts only, married filing jointly with one dependent reproduces the KW-100 example ($41)", () => {
  const out = compute(pack.params, { periodWagesCents: 200000, payPeriodsPerYear: 24, filingStatus: "marriedJoint", dependents: 1, age65OrBlindCount: 0 });
  assert.equal(out.withholdingCents, 4100);
  assert.equal(out.detail.allowanceRate, "joint");
  assert.equal(out.detail.allowances, "3");
  assert.ok(out.assumptions.some((line) => /Joint/.test(line)));
});

test("KS 2026: wizard facts only, head of household with one dependent (K-4 lines B + D + E = 4; SINGLE WEEKLY row 695-705, 4 allowances)", () => {
  const out = compute(pack.params, { periodWagesCents: 70000, payPeriodsPerYear: 52, filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 0 });
  assert.equal(out.detail.allowanceRate, "single");
  assert.equal(out.detail.allowances, "4");
  assert.equal(out.withholdingCents, 1700);
});

test("KS 2026: wizard facts only, married filing separately with two dependents (SINGLE BI-WEEKLY row 1,985-2,005, 3 allowances)", () => {
  const out = compute(pack.params, { periodWagesCents: 199500, payPeriodsPerYear: 26, filingStatus: "marriedSeparate", dependents: 2, age65OrBlindCount: 1 });
  assert.equal(out.detail.allowanceRate, "single");
  assert.equal(out.detail.allowances, "3");
  assert.equal(out.withholdingCents, 7100);
  assert.ok(out.assumptions.some((line) => /age 65 or blindness/.test(line)));
});

test("KS 2026: default certificate", () => {
  const cert = (filingStatus, dependents) => defaultCertificate(pack.params, { filingStatus, dependents, age65OrBlindCount: 0 });
  assert.deepEqual(
    [cert("single", 0).allowanceRate, cert("single", 0).allowances, cert("single", 2).allowances],
    ["single", 1, 3]
  );
  assert.deepEqual([cert("marriedJoint", 0).allowanceRate, cert("marriedJoint", 0).allowances, cert("marriedJoint", 2).allowances], ["joint", 2, 4]);
  assert.deepEqual([cert("marriedSeparate", 1).allowanceRate, cert("marriedSeparate", 1).allowances], ["single", 2]);
  assert.deepEqual([cert("headOfHousehold", 0).allowanceRate, cert("headOfHousehold", 0).allowances, cert("headOfHousehold", 2).allowances], ["single", 3, 5]);
});

test("KS 2026: Form K-4 line 5 additional withholding and line 6 exempt", () => {
  assert.equal(withhold(200000, 24, "joint", 3, { additionalWithholdingCents: 1500 }).withholdingCents, 5600);
  assert.equal(withhold(200000, 24, "joint", 3, { exempt: true }).withholdingCents, 0);
});

test("KS 2026: zero and very low wages withhold nothing; every pay frequency is supported", () => {
  for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
    assert.equal(withhold(0, periods, "single", 0).withholdingCents, 0);
    // $12,000 a year with one allowance is below $9,160 + the $3,605 zero bracket.
    assert.equal(withhold(Math.floor(1200000 / periods), periods, "single", 1).withholdingCents, 0);
  }
  assert.equal(withhold(1000, 52, "single", 0, { additionalWithholdingCents: 5000 }).withholdingCents, 1000);
});

test("KS 2026: an unknown allowance rate is rejected", () => {
  assert.throws(() => withhold(100000, 52, "married", 1), /allowanceRate/);
});

// ---------------------------------------------------------------------------------------------
// 2027: carried forward. Kansas Department of Revenue Notice 26-11 (October 15, 2026): "there will
// be no rate reduction for tax year 2027"; K.S.A. 79-32,110, 79-32,119 and 79-32,121 fix the rates,
// standard deduction and exemptions; the KW-100 tables (wages paid on and after July 1, 2024) have
// no end date.
// ---------------------------------------------------------------------------------------------

const pack2027 = require("../../services/tax-engine/states/KS/2027");

test("KS 2027: carried-forward pack has the KW-100 numbers still in force", () => {
  assert.equal(pack2027.stateCode, "KS");
  assert.equal(pack2027.taxYear, 2027);
  assert.equal(pack2027.effectiveFrom, "2027-01-01");
  assert.equal(pack2027.status, "carried-forward");
  assert.deepEqual(pack2027.params, pack.params);
});

test("KS 2027: KW-100 Percentage Formula example and wage-bracket row still reproduce ($41; MARRIED SEMI-MONTHLY 1,970-2,010)", () => {
  const input = { periodWagesCents: 200000, payPeriodsPerYear: 24, filingStatus: "marriedJoint", dependents: 1, age65OrBlindCount: 0 };
  assert.equal(compute(pack2027.params, { ...input, certificate: { allowanceRate: "joint", allowances: 3 } }).withholdingCents, 4100);
  assert.equal(compute(pack2027.params, input).withholdingCents, 4100);
  [86, 66, 46, 41].forEach((dollars, allowances) => {
    const out = compute(pack2027.params, { ...input, periodWagesCents: 199000, certificate: { allowanceRate: "joint", allowances } });
    assert.equal(out.withholdingCents, dollars * 100);
  });
});
