"use strict";

// Idaho income tax withholding, wages paid in 2026.
//
// Idaho revised its tables during 2026, so ID/2026.js exports two packs:
//   EARLY (2026-01-01): EPB00744 / EPB00745 dated 04-28-2025, allowance $3,868 a year
//   LATE  (2026-07-31): EPB00744 / EPB00745 dated 07-23-2026, allowance $0
// Official sources: Idaho State Tax Commission, "Table for Percentage Computation Method of
// Withholding" (EPB00744), "Table for Wage Bracket Method of Withholding" (EPB00745) and the
// "Computing Withholding" web guide (worked examples, updated July 29, 2026).

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/ID/formula");
const packs = require("../../services/tax-engine/states/ID/2026");

const EARLY = packs.find((pack) => pack.effectiveFrom === "2026-01-01");
const LATE = packs.find((pack) => pack.effectiveFrom === "2026-07-31");

function withhold(pack, periodWagesCents, payPeriodsPerYear, certificate) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate,
  });
}

const SINGLE = "single";
const MARRIED = "married";

/** Wage-bracket rows: the tables are computed at the midpoint of each wage bracket. */
function assertWageBracketRow(pack, periods, status, atLeast, lessThan, amounts, label) {
  const midpointCents = ((atLeast + lessThan) / 2) * 100;
  amounts.forEach((dollars, allowances) => {
    const out = withhold(pack, midpointCents, periods, { stateFilingStatus: status, allowances });
    assert.equal(
      out.withholdingCents,
      dollars * 100,
      `${label}: wages $${atLeast}-$${lessThan}, ${allowances} allowances`
    );
  });
}

test("ID 2026: two packs, effective January 1 and July 31, 2026", () => {
  assert.equal(packs.length, 2);
  assert.ok(EARLY && LATE);
  assert.equal(EARLY.params.rate, 0.053);
  assert.equal(LATE.params.rate, 0.053);
  assert.equal(EARLY.params.annualAllowance, 3868);
  assert.equal(LATE.params.annualAllowance, 0);
});

// ---------------------------------------------------------------------------
// LATE pack: tables dated 07-23-2026
// ---------------------------------------------------------------------------

test("ID 2026 (from Jul 31): Computing Withholding web guide, Percentage Computation example -> $31", () => {
  // Unmarried employee, $1,212 biweekly, four allowances (worth $0): 5.3% of the amount over $619 = $31
  const out = withhold(LATE, 121200, 26, { stateFilingStatus: SINGLE, allowances: 4 });
  assert.equal(out.withholdingCents, 3100);
  assert.equal(out.detail.method, "percentage-computation");
  assert.equal(out.detail.amountSubjectToWithholding, "1212");
});

test("ID 2026 (from Jul 31): Computing Withholding web guide, Annualized Wage example -> $20 a week", () => {
  // Married person, $1,000 a week, four allowances: annual $52,000, weekly withholding $20
  const out = withhold(LATE, 100000, 52, { stateFilingStatus: MARRIED, allowances: 4 });
  assert.equal(out.withholdingCents, 2000);
});

test("ID 2026 (from Jul 31): EPB00745 07-23-2026 biweekly table, single", () => {
  const rows = [
    [620, 640, 1],
    [640, 660, 2],
    [660, 680, 3],
    [1000, 1020, 21],
    [1500, 1520, 47],
    [2000, 2020, 74],
  ];
  for (const [atLeast, lessThan, dollars] of rows) {
    // Every allowance column (0-10) prints the same amount.
    assertWageBracketRow(LATE, 26, SINGLE, atLeast, lessThan, new Array(11).fill(dollars), "biweekly single");
  }
});

test("ID 2026 (from Jul 31): EPB00745 07-23-2026 biweekly table, married", () => {
  const rows = [
    [1240, 1260, 1],
    [1260, 1280, 2],
    [1280, 1300, 3],
    [1500, 1520, 14],
    [2000, 2020, 41],
    [3000, 3020, 94],
  ];
  for (const [atLeast, lessThan, dollars] of rows) {
    assertWageBracketRow(LATE, 26, MARRIED, atLeast, lessThan, new Array(11).fill(dollars), "biweekly married");
  }
  // "$181 - $1,240: 0"
  assert.equal(withhold(LATE, 100000, 26, { stateFilingStatus: MARRIED, allowances: 0 }).withholdingCents, 0);
});

test("ID 2026 (from Jul 31): EPB00745 07-23-2026 monthly table, single and married", () => {
  assertWageBracketRow(LATE, 12, SINGLE, 1390, 1440, [4], "monthly single");
  assertWageBracketRow(LATE, 12, SINGLE, 1990, 2040, [36], "monthly single");
  assertWageBracketRow(LATE, 12, SINGLE, 2990, 3040, [89], "monthly single");
  assertWageBracketRow(LATE, 12, SINGLE, 4990, 5040, [195], "monthly single");
  assertWageBracketRow(LATE, 12, MARRIED, 2980, 3030, [17], "monthly married");
  assertWageBracketRow(LATE, 12, MARRIED, 4980, 5030, [123], "monthly married");
  // "$390 - $2,680: 0"
  assert.equal(withhold(LATE, 200000, 12, { stateFilingStatus: MARRIED, allowances: 0 }).withholdingCents, 0);
});

test("ID 2026 (from Jul 31): EPB00745 07-23-2026 weekly table, single", () => {
  assertWageBracketRow(LATE, 52, SINGLE, 390, 410, [5], "weekly single");
  assertWageBracketRow(LATE, 52, SINGLE, 690, 710, [21], "weekly single");
  assertWageBracketRow(LATE, 52, SINGLE, 990, 1010, [37], "weekly single");
});

test("ID 2026 (from Jul 31): EPB00744 07-23-2026 charts for every printed payroll period", () => {
  const cases = [
    // periods, status, wages, expected dollars
    [1, SINGLE, 16100, 0],
    [1, SINGLE, 50000, 1797], // 5.3% of 33,900 = 1,796.70
    [1, MARRIED, 32200, 0],
    [1, MARRIED, 100000, 3593], // 5.3% of 67,800 = 3,593.40
    [12, SINGLE, 1342, 0],
    [12, MARRIED, 2683, 0],
    [24, SINGLE, 671, 0],
    [24, SINGLE, 2500, 97], // 5.3% of 1,829 = 96.937
    [24, MARRIED, 1342, 0],
    [24, MARRIED, 4000, 141], // 5.3% of 2,658 = 140.874
    [26, SINGLE, 619, 0],
    [26, MARRIED, 1238, 0],
    [52, SINGLE, 310, 0],
    [52, MARRIED, 619, 0],
    [260, SINGLE, 62, 0],
    [260, SINGLE, 200, 7], // 5.3% of 138 = 7.314
    [260, MARRIED, 124, 0],
    [260, MARRIED, 400, 15], // 5.3% of 276 = 14.628
  ];
  for (const [periods, status, wages, dollars] of cases) {
    const out = withhold(LATE, wages * 100, periods, { stateFilingStatus: status, allowances: 0 });
    assert.equal(out.withholdingCents, dollars * 100, `${periods}/${status}/$${wages}`);
    assert.equal(out.detail.method, "percentage-computation");
  }
});

test("ID 2026 (from Jul 31): quarterly and semiannual payrolls use the Annualized Wage method", () => {
  // $15,000 a quarter = $60,000: 5.3% of 43,900 = 2,326.70; / 4 = 581.675
  const quarterly = withhold(LATE, 1500000, 4, { stateFilingStatus: SINGLE, allowances: 0 });
  assert.equal(quarterly.withholdingCents, 58200);
  assert.equal(quarterly.detail.method, "annualized-wage");
  // $30,000 semiannual = $60,000, married: 5.3% of 27,800 = 1,473.40; / 2 = 736.70
  assert.equal(withhold(LATE, 3000000, 2, { stateFilingStatus: MARRIED, allowances: 0 }).withholdingCents, 73700);
});

test("ID 2026: status C (married, withhold at single rate) uses the single chart", () => {
  const c = withhold(LATE, 200000, 26, { stateFilingStatus: "marriedWithholdAtSingleRate", allowances: 0 });
  const a = withhold(LATE, 200000, 26, { stateFilingStatus: SINGLE, allowances: 0 });
  assert.equal(c.withholdingCents, a.withholdingCents);
  assert.equal(c.detail.chart, "single");
});

// ---------------------------------------------------------------------------
// EARLY pack: tables dated 04-28-2025, in force January 1 - July 30, 2026
// ---------------------------------------------------------------------------

test("ID 2026 (Jan 1 - Jul 30): EPB00745 04-28-2025 biweekly table, single, allowances 0-10", () => {
  assertWageBracketRow(EARLY, 26, SINGLE, 1000, 1020, [23, 15, 7, 0, 0, 0, 0, 0, 0, 0, 0], "biweekly single");
  assertWageBracketRow(EARLY, 26, SINGLE, 1500, 1520, [49, 42, 34, 26, 18, 10, 2, 0, 0, 0, 0], "biweekly single");
  assertWageBracketRow(EARLY, 26, SINGLE, 2000, 2020, [76, 68, 60, 52, 44, 37, 29, 21, 13, 5, 0], "biweekly single");
});

test("ID 2026 (Jan 1 - Jul 30): EPB00745 04-28-2025 biweekly table, married, allowances 0-10", () => {
  assertWageBracketRow(EARLY, 26, MARRIED, 1490, 1510, [18, 10, 3, 0, 0, 0, 0, 0, 0, 0, 0], "biweekly married");
  assertWageBracketRow(EARLY, 26, MARRIED, 1990, 2010, [45, 37, 29, 21, 13, 5, 0, 0, 0, 0, 0], "biweekly married");
  assertWageBracketRow(EARLY, 26, MARRIED, 2990, 3010, [98, 90, 82, 74, 66, 58, 51, 43, 35, 27, 19], "biweekly married");
});

test("ID 2026 (Jan 1 - Jul 30): EPB00745 04-28-2025 monthly table, single and married", () => {
  assertWageBracketRow(EARLY, 12, SINGLE, 2000, 2050, [41, 24, 7, 0, 0, 0, 0, 0, 0, 0, 0], "monthly single");
  assertWageBracketRow(EARLY, 12, SINGLE, 3000, 3050, [94, 77, 60, 43, 26, 9, 0, 0, 0, 0, 0], "monthly single");
  assertWageBracketRow(EARLY, 12, SINGLE, 5000, 5050, [200, 183, 166, 149, 132, 115, 98, 80, 63, 46, 29], "monthly single");
  assertWageBracketRow(EARLY, 12, MARRIED, 3000, 3050, [28, 11, 0, 0, 0, 0, 0, 0, 0, 0, 0], "monthly married");
  assertWageBracketRow(EARLY, 12, MARRIED, 5000, 5050, [134, 117, 100, 83, 65, 48, 31, 14, 0, 0, 0], "monthly married");
});

test("ID 2026 (Jan 1 - Jul 30): EPB00745 04-28-2025 weekly table, single", () => {
  assertWageBracketRow(EARLY, 52, SINGLE, 690, 710, [22, 18, 14, 10, 6, 2, 0, 0, 0, 0, 0], "weekly single");
  assertWageBracketRow(EARLY, 52, SINGLE, 990, 1010, [38, 34, 30, 26, 22, 18, 14, 10, 6, 2, 0], "weekly single");
});

test("ID 2026 (Jan 1 - Jul 30): EPB00744 04-28-2025 charts for every printed payroll period", () => {
  const cases = [
    [1, SINGLE, 15000, 0],
    [1, SINGLE, 50000, 1855], // 5.3% of 35,000
    [1, MARRIED, 30000, 0],
    [1, MARRIED, 100000, 3710], // 5.3% of 70,000
    [12, SINGLE, 1250, 0],
    [12, MARRIED, 2500, 0],
    [24, SINGLE, 625, 0],
    [24, SINGLE, 2500, 99], // 5.3% of 1,875 = 99.375
    [24, MARRIED, 1250, 0],
    [26, SINGLE, 577, 0],
    [26, MARRIED, 1154, 0],
    [52, SINGLE, 288, 0],
    [52, MARRIED, 577, 0],
    [260, SINGLE, 58, 0],
    [260, SINGLE, 200, 8], // 5.3% of 142 = 7.526
    [260, MARRIED, 115, 0],
  ];
  for (const [periods, status, wages, dollars] of cases) {
    const out = withhold(EARLY, wages * 100, periods, { stateFilingStatus: status, allowances: 0 });
    assert.equal(out.withholdingCents, dollars * 100, `${periods}/${status}/$${wages}`);
  }
});

test("ID 2026 (Jan 1 - Jul 30): NFC-25-1747930413 annualized formula, $3,868 per allowance", () => {
  // Biweekly $2,500, single, 2 allowances: 65,000 - 7,736 - 15,000 = 42,264; x 5.3% = 2,239.992; / 26 = 86.15
  const out = withhold(EARLY, 250000, 26, { stateFilingStatus: SINGLE, allowances: 2 });
  assert.equal(out.withholdingCents, 8600);
  assert.equal(out.detail.method, "annualized-wage");
  assert.equal(out.detail.allowanceTotal, "7736");
});

// ---------------------------------------------------------------------------
// Wizard facts only (no certificate): default Form ID W-4 mapping
// ---------------------------------------------------------------------------

function wizard(pack, filingStatus, periodWagesCents, payPeriodsPerYear, dependents = 0, age65OrBlindCount = 0) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus,
    dependents,
    age65OrBlindCount,
  });
}

test("ID 2026 wizard (from Jul 31): single -> status A, single chart", () => {
  // 5.3% of (2,000 - 619) = 73.193
  const out = wizard(LATE, "single", 200000, 26);
  assert.equal(out.withholdingCents, 7300);
  assert.equal(out.detail.chart, "single");
});

test("ID 2026 wizard (from Jul 31): married filing jointly -> status B, dependents change nothing", () => {
  // 5.3% of (6,000 - 2,683) = 175.801
  assert.equal(wizard(LATE, "marriedJoint", 600000, 12, 0).withholdingCents, 17600);
  assert.equal(wizard(LATE, "marriedJoint", 600000, 12, 3, 1).withholdingCents, 17600);
});

test("ID 2026 wizard (from Jul 31): head of household -> status A; married separately -> status C", () => {
  // 5.3% of (900 - 310) = 31.27
  const hoh = wizard(LATE, "headOfHousehold", 90000, 52, 2);
  assert.equal(hoh.withholdingCents, 3100);
  assert.equal(hoh.detail.chart, "single");
  // 5.3% of (2,500 - 671) = 96.937
  const mfs = wizard(LATE, "marriedSeparate", 250000, 24);
  assert.equal(mfs.withholdingCents, 9700);
  assert.equal(mfs.detail.chart, "single");
});

test("ID 2026 wizard (Jan 1 - Jul 30): dependents are ID W-4 allowances, head of household adds 2", () => {
  // Single, no dependents, $1,000 weekly: EPB00745 04-28-2025 weekly single 990-1,010, column 0 = $38
  assert.equal(wizard(EARLY, "single", 100000, 52).withholdingCents, 3800);
  // Married filing jointly, 2 dependents, $5,025 monthly: monthly married 5,000-5,050, column 2 = $100
  assert.equal(wizard(EARLY, "marriedJoint", 502500, 12, 2).withholdingCents, 10000);
  // Head of household, 1 dependent -> 3 allowances, $2,010 biweekly: biweekly single 2,000-2,020, column 3 = $52
  const hoh = wizard(EARLY, "headOfHousehold", 201000, 26, 1);
  assert.equal(hoh.withholdingCents, 5200);
  assert.equal(hoh.detail.allowances, "3");
});

test("ID 2026: default certificate mapping", () => {
  const facts = { dependents: 2, age65OrBlindCount: 1 };
  assert.deepEqual(defaultCertificate(LATE.params, { ...facts, filingStatus: "single" }), {
    stateFilingStatus: "single",
    allowances: 2,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  assert.equal(defaultCertificate(LATE.params, { ...facts, filingStatus: "marriedJoint" }).stateFilingStatus, "married");
  assert.equal(
    defaultCertificate(LATE.params, { ...facts, filingStatus: "marriedSeparate" }).stateFilingStatus,
    "marriedWithholdAtSingleRate"
  );
  const hoh = defaultCertificate(LATE.params, { ...facts, filingStatus: "headOfHousehold" });
  assert.equal(hoh.stateFilingStatus, "single");
  assert.equal(hoh.allowances, 4);
});

test("ID 2026: zero wages, exemption and line 2 additional withholding", () => {
  for (const pack of packs) {
    for (const status of ["single", "marriedJoint", "marriedSeparate", "headOfHousehold"]) {
      for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
        assert.equal(wizard(pack, status, 0, periods, 2).withholdingCents, 0);
      }
    }
  }
  assert.equal(
    withhold(LATE, 121200, 26, { stateFilingStatus: SINGLE, allowances: 0, exempt: true }).withholdingCents,
    0
  );
  assert.equal(
    withhold(LATE, 121200, 26, { stateFilingStatus: SINGLE, allowances: 0, additionalWithholdingCents: 1500 })
      .withholdingCents,
    3100 + 1500
  );
});
