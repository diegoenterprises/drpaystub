"use strict";

// Oregon personal income tax withholding, wages paid in 2026.
// Official source: Oregon Department of Revenue, "Oregon Withholding Tax Formulas, effective
// January 1, 2026" (150-206-436, Rev. 12-31-25): computer formula and examples p. 5,
// formulas pp. 6-7, FAQ p. 8.
// Cross-check: "Oregon Withholding Tax Tables" (150-206-430, Rev. 12-18-25).

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/OR/formula");
const pack = require("../../services/tax-engine/states/OR/2026");

function withhold({ wagesCents, periods, federalCents = 0, certificate }) {
  return compute(pack.params, {
    periodWagesCents: wagesCents,
    payPeriodsPerYear: periods,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    federalWithholdingCents: federalCents,
    certificate,
  });
}

const single = (allowances) => ({ stateFilingStatus: "single", allowances });
const married = (allowances) => ({ stateFilingStatus: "married", allowances });

// ---------------------------------------------------------------------------
// Worked examples printed in the formulas publication (p. 5)
// ---------------------------------------------------------------------------

test("OR 2026: publication p. 5 example 1, single, 0 allowances, $25,000 a year, $1,000 federal -> $1,789", () => {
  // BASE 21,090; tax on first 11,400 = 941; 0.0875 x 9,690 = 848; net tax 1,789
  const out = withhold({ wagesCents: 2500000, periods: 1, federalCents: 100000, certificate: single(0) });
  assert.equal(out.withholdingCents, 178900);
  assert.equal(out.detail.base, "21090");
  assert.equal(out.detail.formulaConstant, "941");
  assert.equal(out.detail.method, "annual-wages-up-to-50000");
});

// Example 2 divides the $1,789 of example 1 by the number of pay periods. The inputs below are
// the same $25,000 of wages and $1,000 of federal tax expressed per pay period, to the cent.
const EXAMPLE_2 = [
  { label: "monthly, divide by 12 = $149", periods: 12, wagesCents: 208333, federalCents: 8333, cents: 14900 },
  { label: "twice a month, divide by 24 = $75", periods: 24, wagesCents: 104167, federalCents: 4167, cents: 7500 },
  { label: "every two weeks, divide by 26 = $69", periods: 26, wagesCents: 96154, federalCents: 3846, cents: 6900 },
  { label: "weekly, divide by 52 = $34", periods: 52, wagesCents: 48077, federalCents: 1923, cents: 3400 },
  { label: "daily, divide by 260 = $7", periods: 260, wagesCents: 9615, federalCents: 385, cents: 700 },
];
for (const row of EXAMPLE_2) {
  test(`OR 2026: publication p. 5 example 2, ${row.label}`, () => {
    const out = withhold({ ...row, certificate: single(0) });
    assert.equal(out.withholdingCents, row.cents);
  });
}

test("OR 2026: publication p. 5 example 3, single, 4 allowances, $132,000: federal subtraction limited", () => {
  // The example's prose still prints the 2025 figure ($5,100). The 2026 phase-out table on p. 7
  // of the same publication gives $5,250 for wages of $130,000 to under $135,000.
  const out = withhold({ wagesCents: 13200000, periods: 1, federalCents: 2109800, certificate: single(4) });
  assert.equal(out.detail.federalTaxSubtraction, "5250");
  assert.equal(out.detail.formulaSchedule, "married"); // single with 3 or more allowances
  assert.equal(out.detail.federalPhaseOutStatus, "single");
  assert.equal(out.detail.allowancesUsed, "0"); // wages over $100,000
  assert.equal(out.detail.base, "120930"); // 132,000 - 5,250 - 5,820
  // 1,357 + (120,930 - 22,800) x 0.0875 = 9,943.375
  assert.equal(out.withholdingCents, 994300);
});

test("OR 2026: publication p. 5 example 4, married at the higher single rate, 4 allowances, $175,000", () => {
  // "wouldn't give any subtraction for federal tax withheld"; "would also not allow any allowances"
  const out = withhold({
    wagesCents: 17500000,
    periods: 1,
    federalCents: 3000000,
    certificate: { stateFilingStatus: "marriedWithholdAtSingleRate", allowances: 4 },
  });
  assert.equal(out.detail.federalTaxSubtraction, "0");
  assert.equal(out.detail.allowancesUsed, "0");
  assert.equal(out.detail.base, "169180"); // 175,000 - 0 - 5,820
  // 1,357 + (169,180 - 22,800) x 0.0875 = 14,165.25
  assert.equal(out.withholdingCents, 1416500);
});

// ---------------------------------------------------------------------------
// Formula lines printed on pp. 6-7
// ---------------------------------------------------------------------------

test("OR 2026: p. 6 annual wages up to $50,000, single with fewer than 3 allowances", () => {
  // BASE 4,550: WH = 479 - 263 x 1 = 216
  assert.equal(withhold({ wagesCents: 746000, periods: 1, certificate: single(1) }).withholdingCents, 21600);
  // BASE 11,400: WH = 941 - 263 x 2 = 415
  assert.equal(withhold({ wagesCents: 1431000, periods: 1, certificate: single(2) }).withholdingCents, 41500);
  // BASE 2,000 (first row): WH = 263 + 2,000 x 0.0475 - 263 = 95
  assert.equal(withhold({ wagesCents: 491000, periods: 1, certificate: single(1) }).withholdingCents, 9500);
  // BASE 8,000 (second row): WH = 479 + 3,450 x 0.0675 - 263 = 448.875
  assert.equal(withhold({ wagesCents: 1091000, periods: 1, certificate: single(1) }).withholdingCents, 44900);
});

test("OR 2026: p. 6 annual wages up to $50,000, single with 3 or more allowances, or married", () => {
  // BASE 9,100: WH = 695 - 263 x 2 = 169
  assert.equal(withhold({ wagesCents: 1492000, periods: 1, certificate: married(2) }).withholdingCents, 16900);
  // BASE 22,800: WH = 1,620 - 263 x 2 = 1,094
  assert.equal(withhold({ wagesCents: 2862000, periods: 1, certificate: married(2) }).withholdingCents, 109400);
  // Single with 3 allowances uses the same formulas and the $5,820 standard deduction:
  // BASE 22,800: WH = 1,620 - 263 x 3 = 831
  const out = withhold({ wagesCents: 2862000, periods: 1, certificate: single(3) });
  assert.equal(out.withholdingCents, 83100);
  assert.equal(out.detail.standardDeduction, "5820");
});

test("OR 2026: p. 6 federal tax withheld is subtracted only up to $8,750", () => {
  // Wages 48,000, federal 9,500 (limit 8,750): BASE = 48,000 - 8,750 - 2,910 = 36,340
  // WH = 941 + 24,940 x 0.0875 - 263 = 2,860.25
  const out = withhold({ wagesCents: 4800000, periods: 1, federalCents: 950000, certificate: single(1) });
  assert.equal(out.detail.federalTaxSubtraction, "8750");
  assert.equal(out.withholdingCents, 286000);
});

test("OR 2026: p. 7 annual wages of $50,000 or higher, single with fewer than 3 allowances", () => {
  // Wages 60,000, federal 9,000 (limit 8,750): BASE 48,340; WH = 678 + 36,940 x 0.0875 - 263 = 3,647.25
  const mid = withhold({ wagesCents: 6000000, periods: 1, federalCents: 900000, certificate: single(1) });
  assert.equal(mid.withholdingCents, 364700);
  assert.equal(mid.detail.method, "annual-wages-50000-or-higher");
  // Wages 127,910, no federal: BASE 125,000; WH = 10,618; allowances = 0 over $100,000
  const top = withhold({ wagesCents: 12791000, periods: 1, certificate: single(1) });
  assert.equal(top.withholdingCents, 1061800);
  assert.equal(top.detail.allowancesUsed, "0");
  // Wages 200,000, no federal: BASE 197,090; WH = 10,618 + 72,090 x 0.099 = 17,754.91
  assert.equal(withhold({ wagesCents: 20000000, periods: 1, certificate: single(2) }).withholdingCents, 1775500);
});

test("OR 2026: p. 7 annual wages of $50,000 or higher, single with 3 or more allowances, or married", () => {
  // Wages 150,000, federal 20,000 (limit 8,750): BASE 135,430
  // WH = 1,357 + 112,630 x 0.0875 - 263 x 3 = 10,423.125
  assert.equal(
    withhold({ wagesCents: 15000000, periods: 1, federalCents: 2000000, certificate: married(3) }).withholdingCents,
    1042300
  );
  // Wages 300,000, federal 50,000 (limit 0 at $290,000 or more): BASE 294,180
  // WH = 21,237 + 44,180 x 0.099 = 25,610.82; allowances = 0 over $200,000
  const top = withhold({ wagesCents: 30000000, periods: 1, federalCents: 5000000, certificate: married(2) });
  assert.equal(top.withholdingCents, 2561100);
  assert.equal(top.detail.allowancesUsed, "0");
  assert.equal(top.detail.federalTaxSubtraction, "0");
});

test("OR 2026: p. 7 [S] and [M] federal tax phase-out tables", () => {
  const limit = (wages, certificate) =>
    withhold({ wagesCents: wages * 100, periods: 1, federalCents: 9000000, certificate }).detail
      .federalTaxSubtractionLimit;
  const singleSteps = [
    [50000, "8750"],
    [124999, "8750"],
    [125000, "7000"],
    [130000, "5250"],
    [135000, "3500"],
    [140000, "1750"],
    [145000, "0"],
  ];
  for (const [wages, expected] of singleSteps) assert.equal(limit(wages, single(1)), expected, `single ${wages}`);
  const marriedSteps = [
    [50000, "8750"],
    [249999, "8750"],
    [250000, "7000"],
    [260000, "5250"],
    [270000, "3500"],
    [280000, "1750"],
    [290000, "0"],
  ];
  for (const [wages, expected] of marriedSteps) assert.equal(limit(wages, married(2)), expected, `married ${wages}`);
  // FAQ 7: single with three or more exemptions uses the single phase-out amounts.
  assert.equal(limit(130000, single(3)), "5250");
});

test("OR 2026: p. 7 allowances are kept at exactly $100,000 / $200,000 and dropped above", () => {
  const used = (wagesCents, certificate) =>
    withhold({ wagesCents, periods: 1, certificate }).detail.allowancesUsed;
  assert.equal(used(10000000, single(2)), "2");
  assert.equal(used(10000100, single(2)), "0");
  assert.equal(used(20000000, married(4)), "4");
  assert.equal(used(20000100, married(4)), "0");
});

test("OR 2026: the two printed formula sets meet at $50,000 with a one-credit step down", () => {
  // Monthly $4,166.66 (annual $49,999.92): WH = 941 + ... - 263; monthly $4,166.67 (annual
  // $50,000.04): WH = 678 + ... - 263. The constants differ by one $263 credit.
  const below = withhold({ wagesCents: 416666, periods: 12, federalCents: 30000, certificate: single(1) });
  const above = withhold({ wagesCents: 416667, periods: 12, federalCents: 30000, certificate: single(1) });
  assert.equal(below.withholdingCents, 29000);
  assert.equal(above.withholdingCents, 26900);
});

test("OR 2026: FAQ 10 negative result is zero; BASE below zero withholds nothing", () => {
  // Single, 2 allowances, $800 monthly: BASE = 9,600 - 2,910 = 6,690
  // WH = 479 + 2,140 x 0.0675 - 526 = 97.45 a year -> $8 a month
  assert.equal(withhold({ wagesCents: 80000, periods: 12, certificate: single(2) }).withholdingCents, 800);
  // Married, 4 allowances, $1,000 monthly: 263 + 6,180 x 0.0475 - 1,052 is negative -> 0
  assert.equal(withhold({ wagesCents: 100000, periods: 12, certificate: married(4) }).withholdingCents, 0);
  // Zero allowances, wages under the standard deduction: BASE below zero -> 0
  assert.equal(withhold({ wagesCents: 20000, periods: 12, certificate: single(0) }).withholdingCents, 0);
});

test("OR 2026: no withholding statement on file -> 8 percent of wages", () => {
  const out = withhold({ wagesCents: 123456, periods: 26, certificate: { noWithholdingStatement: true } });
  assert.equal(out.withholdingCents, 9876); // 1,234.56 x 0.08 = 98.7648
});

test("OR 2026: Form OR-W-4 line 3 additional amount and exemption", () => {
  const base = withhold({ wagesCents: 208333, periods: 12, federalCents: 8333, certificate: single(0) });
  const extra = withhold({
    wagesCents: 208333,
    periods: 12,
    federalCents: 8333,
    certificate: { ...single(0), additionalWithholdingCents: 2500 },
  });
  assert.equal(extra.withholdingCents, base.withholdingCents + 2500);
  assert.equal(
    withhold({ wagesCents: 208333, periods: 12, certificate: { ...single(0), exempt: true } }).withholdingCents,
    0
  );
});

// ---------------------------------------------------------------------------
// Cross-check against the department's wage-bracket tables (150-206-430, Rev. 12-18-25).
// The tables are computed at the midpoint of each wage bracket and, for wages under
// $50,000, do not contain the $263 that the formulas publication adds as the constant of
// each formula. A table column for n allowances therefore equals the formula result for
// n + 1 allowances. Rows with no federal withholding are used so the federal tax
// subtraction does not enter. See docs/certification/states/OR.md.
// ---------------------------------------------------------------------------

test("OR 2026: wage-bracket tables 150-206-430 agree with the formula brackets, rates and deductions", () => {
  const rows = [
    // periods, wage bracket, table column (status, allowances), printed dollars
    { periods: 52, atLeast: 60, lessThan: 80, status: "single", column: 0, dollars: 1 },
    { periods: 52, atLeast: 120, lessThan: 140, status: "single", column: 0, dollars: 4 },
    { periods: 52, atLeast: 120, lessThan: 140, status: "married", column: 0, dollars: 1 },
    { periods: 52, atLeast: 140, lessThan: 160, status: "single", column: 0, dollars: 5 },
    { periods: 52, atLeast: 140, lessThan: 160, status: "married", column: 0, dollars: 2 },
    { periods: 12, atLeast: 300, lessThan: 400, status: "single", column: 0, dollars: 5 },
    { periods: 12, atLeast: 400, lessThan: 500, status: "single", column: 0, dollars: 10 },
    { periods: 12, atLeast: 500, lessThan: 600, status: "single", column: 0, dollars: 15 },
    { periods: 12, atLeast: 500, lessThan: 600, status: "married", column: 0, dollars: 3 },
    { periods: 12, atLeast: 500, lessThan: 600, status: "single", column: 1, dollars: 0 },
  ];
  for (const row of rows) {
    const midpointCents = ((row.atLeast + row.lessThan) / 2) * 100;
    const out = withhold({
      wagesCents: midpointCents,
      periods: row.periods,
      certificate: { stateFilingStatus: row.status, allowances: row.column + 1 },
    });
    assert.equal(
      out.withholdingCents,
      row.dollars * 100,
      `${row.periods} periods, $${row.atLeast}-$${row.lessThan}, ${row.status} column ${row.column}`
    );
  }
});

// ---------------------------------------------------------------------------
// Wizard facts only (no certificate): default Form OR-W-4 mapping
// ---------------------------------------------------------------------------

function wizard(filingStatus, wagesCents, periods, federalCents, dependents = 0, age65OrBlindCount = 0) {
  return compute(pack.params, {
    periodWagesCents: wagesCents,
    payPeriodsPerYear: periods,
    filingStatus,
    dependents,
    age65OrBlindCount,
    federalWithholdingCents: federalCents,
  });
}

test("OR 2026 wizard: single, no dependents -> Single box, 1 allowance", () => {
  // Biweekly $2,000, federal $150: annual 52,000 / 3,900; BASE 45,190
  // WH = 678 + 33,790 x 0.0875 - 263 = 3,371.625; / 26 = 129.68
  const out = wizard("single", 200000, 26, 15000);
  assert.equal(out.withholdingCents, 13000);
  assert.equal(out.detail.allowancesClaimed, "1");
  assert.equal(out.detail.formulaSchedule, "single");
});

test("OR 2026 wizard: married filing jointly, 2 dependents -> Married box, 4 allowances", () => {
  // Monthly $6,000, federal $400: annual 72,000 / 4,800; BASE 61,380
  // WH = 1,357 + 38,580 x 0.0875 - 263 x 4 = 3,680.75; / 12 = 306.73
  const out = wizard("marriedJoint", 600000, 12, 40000, 2);
  assert.equal(out.withholdingCents, 30700);
  assert.equal(out.detail.allowancesClaimed, "4");
  assert.equal(out.detail.federalPhaseOutStatus, "married");
});

test("OR 2026 wizard: head of household, 2 dependents -> Single box, 3 allowances, [M] formulas", () => {
  // Weekly $900, federal $40: annual 46,800 / 2,080; BASE = 46,800 - 2,080 - 5,820 = 38,900
  // WH = 1,620 + 16,100 x 0.0875 - 263 x 3 = 2,239.75; / 52 = 43.07
  const out = wizard("headOfHousehold", 90000, 52, 4000, 2);
  assert.equal(out.withholdingCents, 4300);
  assert.equal(out.detail.allowancesClaimed, "3");
  assert.equal(out.detail.formulaSchedule, "married");
  assert.equal(out.detail.federalPhaseOutStatus, "single");
});

test("OR 2026 wizard: married filing separately -> Single box, 1 allowance", () => {
  // Semimonthly $1,500, federal $100: annual 36,000 / 2,400; BASE 30,690
  // WH = 941 + 19,290 x 0.0875 - 263 = 2,365.875; / 24 = 98.58
  const out = wizard("marriedSeparate", 150000, 24, 10000);
  assert.equal(out.withholdingCents, 9900);
  assert.equal(out.detail.formulaSchedule, "single");
});

test("OR 2026 wizard: age 65 / blind goes through Form OR-W-4 Worksheet B (divide by $3,200, round)", () => {
  const cert = (filingStatus, age65OrBlindCount) =>
    defaultCertificate(pack.params, { filingStatus, dependents: 0, age65OrBlindCount });
  // Not married: $1,200 each. 1,200 / 3,200 = 0.375 -> 0; 2,400 / 3,200 = 0.75 -> 1
  assert.equal(cert("single", 1).allowances, 1);
  assert.equal(cert("single", 2).allowances, 2);
  assert.equal(cert("headOfHousehold", 2).allowances, 2);
  // Married: $1,000 per taxpayer. 1,000 / 3,200 = 0.3125 -> 0; 2,000 / 3,200 = 0.625 -> 1
  assert.equal(cert("marriedJoint", 1).allowances, 2);
  assert.equal(cert("marriedJoint", 2).allowances, 3);
  assert.equal(cert("marriedSeparate", 2).allowances, 2);

  // One exemption changes nothing; two add one $263 allowance:
  // 3,371.625 - 263 = 3,108.625 a year; / 26 = 119.56
  const plain = wizard("single", 200000, 26, 15000, 0, 0);
  assert.equal(wizard("single", 200000, 26, 15000, 0, 1).withholdingCents, plain.withholdingCents);
  assert.equal(wizard("single", 200000, 26, 15000, 0, 2).withholdingCents, 12000);
});

test("OR 2026 wizard: zero wages withhold zero for every status and frequency", () => {
  for (const status of ["single", "marriedJoint", "marriedSeparate", "headOfHousehold"]) {
    for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
      assert.equal(wizard(status, 0, periods, 0).withholdingCents, 0);
    }
  }
});

test("OR 2026: default certificate mapping (Form OR-W-4 Worksheet A)", () => {
  const facts = { dependents: 2, age65OrBlindCount: 1 };
  const cert = (filingStatus) => defaultCertificate(pack.params, { ...facts, filingStatus });
  assert.equal(cert("single").stateFilingStatus, "single");
  assert.equal(cert("single").allowances, 3);
  assert.equal(cert("marriedJoint").stateFilingStatus, "married");
  assert.equal(cert("marriedJoint").allowances, 4);
  assert.equal(cert("marriedSeparate").stateFilingStatus, "single");
  assert.equal(cert("marriedSeparate").allowances, 3);
  assert.equal(cert("headOfHousehold").stateFilingStatus, "single");
  assert.equal(cert("headOfHousehold").allowances, 3);
});

test("OR 2026: rule pack numbers match the publication and the NFC bulletin", () => {
  const p = pack.params;
  assert.equal(pack.effectiveFrom, "2026-01-01");
  assert.deepEqual(p.standardDeduction, { single: 2910, married: 5820 });
  assert.equal(p.allowanceCredit, 263);
  assert.equal(p.federalTaxSubtractionLimit, 8750);
  // The printed lower ends of the $50,000-or-higher BASE ranges equal
  // 50,000 - 8,750 - standard deduction.
  assert.equal(p.highWageFormulas.single[0].baseAtLeast, 50000 - 8750 - 2910);
  assert.equal(p.highWageFormulas.married[0].baseAtLeast, 50000 - 8750 - 5820);
  // The constants of the two formula sets differ by exactly one allowance credit.
  assert.equal(p.lowWageFormulas.single[2].base - p.highWageFormulas.single[0].base, p.allowanceCredit);
  assert.equal(p.lowWageFormulas.married[2].base - p.highWageFormulas.married[0].base, p.allowanceCredit);
  // Each phase-out step removes one fifth of the $8,750 limit.
  assert.deepEqual(
    p.federalTaxPhaseOut.single.map((row) => row.limit),
    [8750, 7000, 5250, 3500, 1750, 0]
  );
});
