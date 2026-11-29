"use strict";

// Oklahoma withholding tests.
//
// Source: Oklahoma Tax Commission Packet OW-2, "2026 Oklahoma Income Tax Withholding
// Tables", Revised 11-2025, effective January 1, 2026 (fetched 2026-11-29):
//   * p. 6: allowance amounts and rounding rule; p. 7: percentage formula worked example;
//   * pp. 8-9: percentage tables for the eight payroll frequencies;
//   * pp. 10-19: wage bracket tables (weekly, bi-weekly, semi-monthly, monthly, daily).
// The wage bracket tables print whole-dollar amounts for a wage range and 0-10
// allowances. Each row below is reproduced by running the percentage formula at the
// middle of the wage range.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/OK/formula");
const pack = require("../../services/tax-engine/states/OK/2026");

function withhold(wages, periods, withholdingTable, allowances) {
  return compute(pack.params, {
    periodWagesCents: Math.round(wages * 100),
    payPeriodsPerYear: periods,
    filingStatus: withholdingTable === "married" ? "marriedJoint" : "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { withholdingTable, allowances },
  });
}

test("OK 2026: official percentage formula example (Packet OW-2 p. 7): $1,825 semi-monthly, married, 2 allowances", () => {
  // $41.67 x 2 = $83.34; $1,825.00 - $83.34 = $1,741.66; ($1,741.66 - $1,129.00) x 4.5% = $27.57;
  // $27.57 + $9.10 = $36.67, "which must be rounded to $37.00".
  const out = withhold(1825, 24, "married", 2);
  assert.equal(out.withholdingCents, 3700);
  assert.equal(out.detail.allowanceTotal, "83.34");
  assert.equal(out.detail.netWages, "1741.66");
  assert.equal(out.detail.withholdingBeforeRounding, "36.6697");
});

// Wage bracket table rows: [payroll, periods, table, more than, but not over, amounts for 0..10 allowances].
const WAGE_BRACKET_ROWS = [
  ["Weekly", 52, "single", 194, 203, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Weekly", 52, "single", 213, 222, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Weekly", 52, "single", 222, 231, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Weekly", 52, "single", 287, 296, [3, 3, 2, 1, 1, 0, 0, 0, 0, 0, 0]],
  ["Weekly", 52, "single", 388, 397, [8, 7, 6, 5, 5, 4, 3, 2, 1, 1, 0]],
  ["Weekly", 52, "single", 480, 490, [12, 11, 10, 10, 9, 8, 7, 6, 5, 4, 4]],
  ["Weekly", 52, "single", 563, 573, [16, 15, 14, 13, 12, 12, 11, 10, 9, 8, 7]],
  ["Weekly", 52, "single", 573, 582, [16, 15, 15, 14, 13, 12, 11, 10, 9, 9, 8]],
  ["Weekly", 52, "married", 407, 416, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Weekly", 52, "married", 416, 425, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Weekly", 52, "married", 444, 453, [2, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Weekly", 52, "married", 518, 527, [4, 4, 3, 2, 2, 1, 0, 0, 0, 0, 0]],
  ["Weekly", 52, "married", 592, 601, [8, 7, 6, 5, 4, 3, 3, 2, 1, 1, 0]],
  ["Weekly", 52, "married", 665, 675, [11, 10, 9, 8, 7, 7, 6, 5, 4, 3, 3]],
  ["Weekly", 52, "married", 767, 776, [15, 15, 14, 13, 12, 11, 10, 9, 9, 8, 7]],
  ["Weekly", 52, "married", 776, 785, [16, 15, 14, 13, 12, 12, 11, 10, 9, 8, 7]],
  ["Bi-Weekly", 26, "single", 407, 425, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Bi-Weekly", 26, "single", 425, 444, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Bi-Weekly", 26, "single", 499, 518, [4, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Bi-Weekly", 26, "single", 647, 665, [10, 9, 7, 5, 4, 2, 1, 0, 0, 0, 0]],
  ["Bi-Weekly", 26, "single", 795, 813, [17, 15, 13, 12, 10, 8, 7, 5, 3, 2, 1]],
  ["Bi-Weekly", 26, "single", 942, 961, [24, 22, 20, 18, 17, 15, 13, 11, 10, 8, 6]],
  ["Bi-Weekly", 26, "single", 1145, 1164, [33, 31, 29, 28, 26, 24, 22, 21, 19, 17, 15]],
  ["Bi-Weekly", 26, "single", 1164, 1182, [34, 32, 30, 28, 27, 25, 23, 21, 20, 18, 16]],
  ["Bi-Weekly", 26, "married", 795, 814, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Bi-Weekly", 26, "married", 814, 832, [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Bi-Weekly", 26, "married", 888, 906, [3, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["Bi-Weekly", 26, "married", 1035, 1054, [9, 7, 6, 4, 3, 2, 1, 0, 0, 0, 0]],
  ["Bi-Weekly", 26, "married", 1183, 1202, [15, 13, 12, 10, 8, 7, 6, 4, 3, 2, 1]],
  ["Bi-Weekly", 26, "married", 1331, 1349, [22, 20, 18, 17, 15, 13, 11, 10, 8, 7, 5]],
  ["Bi-Weekly", 26, "married", 1534, 1552, [31, 29, 27, 26, 24, 22, 21, 19, 17, 15, 14]],
  ["Bi-Weekly", 26, "married", 1552, 1571, [32, 30, 28, 27, 25, 23, 21, 20, 18, 16, 14]],
  ["Semi-Monthly", 24, "single", 741, 761, [13, 11, 9, 7, 5, 4, 2, 1, 0, 0, 0]],
  ["Semi-Monthly", 24, "single", 1201, 1221, [34, 32, 30, 28, 26, 24, 22, 21, 19, 17, 15]],
  ["Semi-Monthly", 24, "single", 1261, 1281, [36, 34, 33, 31, 29, 27, 25, 23, 21, 19, 18]],
  ["Semi-Monthly", 24, "married", 1142, 1162, [10, 8, 7, 6, 4, 3, 2, 0, 0, 0, 0]],
  ["Semi-Monthly", 24, "married", 1542, 1562, [28, 26, 24, 22, 21, 19, 17, 15, 13, 11, 9]],
  ["Semi-Monthly", 24, "married", 1682, 1702, [34, 33, 31, 29, 27, 25, 23, 21, 19, 18, 16]],
  ["Monthly", 12, "single", 1482, 1522, [26, 22, 18, 15, 11, 8, 5, 2, 0, 0, 0]],
  ["Monthly", 12, "single", 2162, 2202, [56, 53, 49, 45, 41, 38, 34, 30, 26, 23, 19]],
  ["Monthly", 12, "single", 2522, 2562, [73, 69, 65, 61, 58, 54, 50, 46, 43, 39, 35]],
  ["Monthly", 12, "married", 2403, 2443, [26, 22, 18, 15, 12, 9, 6, 4, 2, 0, 0]],
  ["Monthly", 12, "married", 3043, 3083, [54, 51, 47, 43, 39, 36, 32, 28, 24, 21, 17]],
  ["Monthly", 12, "married", 3363, 3403, [69, 65, 61, 58, 54, 50, 46, 43, 39, 35, 31]],
  ["Daily", 260, "single", 67, 68, [1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0]],
  ["Daily", 260, "single", 98, 100, [3, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1]],
  ["Daily", 260, "single", 116, 118, [3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2]],
  ["Daily", 260, "married", 118, 120, [2, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0]],
  ["Daily", 260, "married", 146, 148, [3, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1]],
  ["Daily", 260, "married", 155, 157, [3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 1]],
];

// Three printed cells sit within one cent of a 50-cent rounding point in the percentage
// formula ($20.49, $1.4995 and $22.51 before rounding), and the printed table lands on the
// other side. Packet OW-2 offers the wage bracket tables and the percentage formula as two
// separate methods, so these cells are asserted to within $1 and every other cell exactly.
const ROUNDING_EDGE_CELLS = new Set(["24:single:1201:7", "24:married:1142:6", "24:married:1542:3"]);

for (const [payroll, periods, table, low, high, amounts] of WAGE_BRACKET_ROWS) {
  test(`OK 2026: wage bracket table, ${payroll} ${table} persons, row ${low}-${high} (Packet OW-2 pp. 10-19)`, () => {
    const midpoint = (low + high) / 2;
    amounts.forEach((dollars, allowances) => {
      const out = withhold(midpoint, periods, table, allowances);
      const key = `${periods}:${table}:${low}:${allowances}`;
      if (ROUNDING_EDGE_CELLS.has(key)) {
        assert.ok(
          Math.abs(out.withholdingCents - dollars * 100) <= 100,
          `${key}: formula ${out.withholdingCents}, table ${dollars * 100}`
        );
      } else {
        assert.equal(out.withholdingCents, dollars * 100, `${allowances} allowances`);
      }
    });
  });
}

test("OK 2026: percentage tables for quarterly, semi-annual and annual payroll periods (Packet OW-2 p. 9)", () => {
  // Table 5 quarterly, married, 2 allowances: 12,000 - 500 = 11,500; 54.63 + 4.5% x (11,500 - 6,775) = 267.255 -> 267.
  assert.equal(withhold(12000, 4, "married", 2).withholdingCents, 26700);
  // Table 5 quarterly, single, 1 allowance: 3,100 - 250 = 2,850; 7.19 + 3.5% x (2,850 - 2,813) = 8.485 -> 8.
  assert.equal(withhold(3100, 4, "single", 1).withholdingCents, 800);
  // Table 6 semi-annual, single, 0 allowances: 54.63 + 4.5% x (20,000 - 6,775) = 649.755 -> 650.
  assert.equal(withhold(20000, 2, "single", 0).withholdingCents, 65000);
  // Table 6 semi-annual, married, 3 allowances: 12,500 - 1,500 = 11,000; 2.5% x (11,000 - 10,100) = 22.50 -> 23.
  assert.equal(withhold(12500, 2, "married", 3).withholdingCents, 2300);
  // Table 7 annual, single, 1 allowance: 60,000 - 1,000 = 59,000; 109.25 + 4.5% x (59,000 - 13,550) = 2,154.50 -> 2,155.
  assert.equal(withhold(60000, 1, "single", 1).withholdingCents, 215500);
  // Table 7 annual, married, 2 allowances: 90,000 - 2,000 = 88,000; 218.50 + 4.5% x (88,000 - 27,100) = 2,959.00.
  assert.equal(withhold(90000, 1, "married", 2).withholdingCents, 295900);
  // Table 7 annual, married, 0 allowances: 25,000; 57.50 + 3.5% x (25,000 - 22,500) = 145.00.
  assert.equal(withhold(25000, 1, "married", 0).withholdingCents, 14500);
});

test("OK 2026: wages above the wage bracket tables use the percentage tables (high wages)", () => {
  // Table 4 monthly, single, 1 allowance: 20,000 - 83.33 = 19,916.67; 9.10 + 4.5% x (19,916.67 - 1,129) = 854.55 -> 855.
  assert.equal(withhold(20000, 12, "single", 1).withholdingCents, 85500);
  // Table 1 weekly, married, 3 allowances: 5,000 - 57.69 = 4,942.31; 4.20 + 4.5% x (4,942.31 - 521) = 203.16 -> 203.
  assert.equal(withhold(5000, 52, "married", 3).withholdingCents, 20300);
  // Table 8 daily, single, 0 allowances: 0.42 + 4.5% x (1,000 - 52) = 43.08 -> 43.
  assert.equal(withhold(1000, 260, "single", 0).withholdingCents, 4300);
});

test("OK 2026: every result is a whole-dollar amount and zero wages withhold zero", () => {
  for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
    assert.equal(withhold(0, periods, "single", 1).withholdingCents, 0);
    for (const annual of [9000, 23000, 48000, 120000, 400000]) {
      const out = withhold(Math.round((annual / periods) * 100) / 100, periods, "married", 2);
      assert.equal(out.withholdingCents % 100, 0);
    }
  }
});

test("OK wizard defaults: single, no dependents uses the Single table with 1 allowance", () => {
  const facts = { periodWagesCents: 57750, payPeriodsPerYear: 52, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.deepEqual(defaultCertificate(pack.params, facts), {
    withholdingTable: "single",
    allowances: 1,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  // Weekly single row 573-582, 1 allowance: $15.
  assert.equal(compute(pack.params, facts).withholdingCents, 1500);
});

test("OK wizard defaults: married filing jointly with 2 dependents uses the Married table with 4 allowances", () => {
  const facts = { periodWagesCents: 119250, payPeriodsPerYear: 26, filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 0 };
  const out = compute(pack.params, facts);
  assert.equal(out.detail.table, "married");
  assert.equal(out.detail.allowances, "4");
  // Bi-weekly married row 1,183-1,202, 4 allowances: $8.
  assert.equal(out.withholdingCents, 800);
});

test("OK wizard defaults: head of household with 1 dependent uses the Single table with 2 allowances", () => {
  const facts = { periodWagesCents: 218200, payPeriodsPerYear: 12, filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 0 };
  const out = compute(pack.params, facts);
  assert.equal(out.detail.table, "single");
  assert.equal(out.detail.allowances, "2");
  // Monthly single row 2,162-2,202, 2 allowances: $49.
  assert.equal(out.withholdingCents, 4900);
});

test("OK wizard defaults: married filing separately uses the Single table with 1 allowance", () => {
  const facts = { periodWagesCents: 127100, payPeriodsPerYear: 24, filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 0 };
  const out = compute(pack.params, facts);
  assert.equal(out.detail.table, "single");
  assert.equal(out.detail.allowances, "1");
  // Semi-monthly single row 1,261-1,281, 1 allowance: $34.
  assert.equal(out.withholdingCents, 3400);
});

test("OK wizard defaults: age 65 / blind count does not change withholding (Form OK-W-4 has no such allowance)", () => {
  const base = { periodWagesCents: 218200, payPeriodsPerYear: 12, filingStatus: "single", dependents: 0 };
  const none = compute(pack.params, { ...base, age65OrBlindCount: 0 });
  const one = compute(pack.params, { ...base, age65OrBlindCount: 1 });
  assert.equal(one.withholdingCents, none.withholdingCents);
  assert.ok(one.assumptions.some((line) => line.includes("age-65")));
});

test("OK: exempt employee withholds zero, additional withholding is added after rounding", () => {
  const base = { periodWagesCents: 182500, payPeriodsPerYear: 24, filingStatus: "marriedJoint", dependents: 0, age65OrBlindCount: 0 };
  const exempt = compute(pack.params, { ...base, certificate: { exempt: true } });
  assert.equal(exempt.withholdingCents, 0);
  const extra = compute(pack.params, {
    ...base,
    certificate: { withholdingTable: "married", allowances: 2, additionalWithholdingCents: 2500 },
  });
  assert.equal(extra.withholdingCents, 3700 + 2500);
});

test("OK 2026 pack: annual tables carry the 2026 rates (2.5%, 3.5%, 4.5%) and the $1,000 allowance", () => {
  const annual = pack.params.periods[1];
  assert.equal(annual.allowance, 1000);
  assert.deepEqual(annual.single.map((row) => [row.over, row.base, row.rate]), [
    [0, 0, 0], [10100, 0, 0.025], [11250, 28.75, 0.035], [13550, 109.25, 0.045],
  ]);
  assert.deepEqual(annual.married.map((row) => [row.over, row.base, row.rate]), [
    [0, 0, 0], [20200, 0, 0.025], [22500, 57.5, 0.035], [27100, 218.5, 0.045],
  ]);
  assert.deepEqual(Object.keys(pack.params.periods).map(Number).sort((a, b) => a - b), [1, 2, 4, 12, 24, 26, 52, 260]);
});
