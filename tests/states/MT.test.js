"use strict";

// Montana wage withholding, wages paid in 2026.
// Official source: Montana Department of Revenue, "Montana Employer and Information Agent
// Guide with Montana Withholding Tax Tables" (V4 November 2025, for use beginning
// January 1, 2026), section "Montana Withholding Tax Formula", pp. 17-19.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/MT/formula");
const pack = require("../../services/tax-engine/states/MT/2026");

function withhold(periodWagesCents, payPeriodsPerYear, certificate, extra = {}) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate,
    ...extra,
  });
}

const BOX_1A = { stateFilingStatus: "single" };
const BOX_1B = { stateFilingStatus: "marriedJoint" };
const BOX_1C = { stateFilingStatus: "headOfHousehold" };
const LINE_2 = { stateFilingStatus: "marriedJoint", bothSpousesWorking: true };

// ---------------------------------------------------------------------------
// The nine worked examples printed in the guide (pp. 18-19)
// ---------------------------------------------------------------------------

test("MT 2026: guide p. 18 example 1, box 1a, $1,375 semi-monthly -> $33", () => {
  // $0 + (0.047 * ($1,375 - $671)) = $33
  assert.equal(withhold(137500, 24, BOX_1A).withholdingCents, 3300);
});

test("MT 2026: guide p. 18 example 2, line 2, $2,950 bi-weekly -> $114", () => {
  // $86 + (0.0565 * ($2,950 - $2,446)) = $114
  const out = withhold(295000, 26, LINE_2);
  assert.equal(out.withholdingCents, 11400);
  assert.equal(out.detail.table, "single");
});

test("MT 2026: guide p. 18 example 3, box 1a, $475 weekly -> $8", () => {
  // $0 + (0.047 * ($475 - $310)) = $8
  assert.equal(withhold(47500, 52, BOX_1A).withholdingCents, 800);
});

test("MT 2026: guide p. 19 example 1, box 1b, $1,375 semi-monthly -> $2", () => {
  // $0 + (0.047 * ($1,375 - $1,342)) = $2
  assert.equal(withhold(137500, 24, BOX_1B).withholdingCents, 200);
});

test("MT 2026: guide p. 19 example 2, box 1b, $5,950 bi-weekly -> $232", () => {
  // $172 + (0.0565 * ($5,950 - $4,892)) = $232
  assert.equal(withhold(595000, 26, BOX_1B).withholdingCents, 23200);
});

test("MT 2026: guide p. 19 example 3, box 1b, $725 weekly -> $5", () => {
  // $0 + (0.047 * ($725 - $619)) = $5
  assert.equal(withhold(72500, 52, BOX_1B).withholdingCents, 500);
});

test("MT 2026: guide p. 19 example 1, box 1c, $1,375 semi-monthly -> $17", () => {
  // $0 + (0.047 * ($1,375 - $1,006)) = $17 (17.343: nearest dollar, not a ceiling)
  assert.equal(withhold(137500, 24, BOX_1C).withholdingCents, 1700);
});

test("MT 2026: guide p. 19 example 2, box 1c, $4,950 bi-weekly -> $201", () => {
  // $129 + (0.0565 * ($4,950 - $3,669)) = $201 (201.3765)
  assert.equal(withhold(495000, 26, BOX_1C).withholdingCents, 20100);
});

test("MT 2026: guide p. 19 example 3, box 1c, $575 weekly -> $5", () => {
  // $0 + (0.047 * ($575 - $464)) = $5 (5.217)
  assert.equal(withhold(57500, 52, BOX_1C).withholdingCents, 500);
});

// ---------------------------------------------------------------------------
// Printed formula tables: monthly, daily and annual rows (pp. 18-19)
// ---------------------------------------------------------------------------

test("MT 2026: monthly formula table rows for all three filing groups", () => {
  // Single: $0 plus 4.7% over $1,342; $187 plus 5.65% over $5,300
  assert.equal(withhold(134200, 12, BOX_1A).withholdingCents, 0);
  assert.equal(withhold(400000, 12, BOX_1A).withholdingCents, 12500); // 0.047 * 2,658 = 124.926
  assert.equal(withhold(530000, 12, BOX_1A).withholdingCents, 18700);
  assert.equal(withhold(800000, 12, BOX_1A).withholdingCents, 34000); // 187 + 0.0565 * 2,700 = 339.55
  // Married filing jointly: 4.7% over $2,683; $372 plus 5.65% over $10,600
  assert.equal(withhold(268300, 12, BOX_1B).withholdingCents, 0);
  assert.equal(withhold(600000, 12, BOX_1B).withholdingCents, 15600); // 0.047 * 3,317 = 155.899
  assert.equal(withhold(1200000, 12, BOX_1B).withholdingCents, 45100); // 372 + 0.0565 * 1,400 = 451.10
  // Head of household: 4.7% over $2,013; $280 plus 5.65% over $7,950
  assert.equal(withhold(400000, 12, BOX_1C).withholdingCents, 9300); // 0.047 * 1,987 = 93.389
  assert.equal(withhold(900000, 12, BOX_1C).withholdingCents, 33900); // 280 + 0.0565 * 1,050 = 339.325
});

test("MT 2026: daily formula table rows", () => {
  assert.equal(withhold(6200, 260, BOX_1A).withholdingCents, 0);
  assert.equal(withhold(20000, 260, BOX_1A).withholdingCents, 600); // 0.047 * 138 = 6.486
  assert.equal(withhold(30000, 260, BOX_1A).withholdingCents, 1200); // 9 + 0.0565 * 55 = 12.1075
  assert.equal(withhold(60000, 260, BOX_1B).withholdingCents, 2400); // 18 + 0.0565 * 111 = 24.2715
  assert.equal(withhold(40000, 260, BOX_1C).withholdingCents, 1500); // 13 + 0.0565 * 33 = 14.8645
});

test("MT 2026: annual formula table rows (same figures as NFC bulletin NFC-26-1767632355)", () => {
  assert.equal(withhold(1610000, 1, BOX_1A).withholdingCents, 0);
  assert.equal(withhold(5000000, 1, BOX_1A).withholdingCents, 159300); // 0.047 * 33,900 = 1,593.30
  assert.equal(withhold(6360000, 1, BOX_1A).withholdingCents, 223300);
  assert.equal(withhold(10000000, 1, BOX_1A).withholdingCents, 429000); // 2,233 + 0.0565 * 36,400 = 4,289.60
  assert.equal(withhold(20000000, 1, BOX_1B).withholdingCents, 857800); // 4,465 + 0.0565 * 72,800 = 8,578.20
  assert.equal(withhold(12000000, 1, BOX_1C).withholdingCents, 473900); // 3,349 + 0.0565 * 24,600 = 4,738.90
});

test("MT 2026: quarterly and semiannual payrolls annualize on the annual table", () => {
  // $20,000 a quarter = $80,000 a year: 2,233 + 0.0565 * 16,400 = 3,159.60; / 4 = 789.90
  const quarterly = withhold(2000000, 4, BOX_1A);
  assert.equal(quarterly.withholdingCents, 79000);
  assert.equal(quarterly.detail.method, "annualized");
  // $30,000 semiannual = $60,000 a year, box 1b: 0.047 * 27,800 = 1,306.60; / 2 = 653.30
  assert.equal(withhold(3000000, 2, BOX_1B).withholdingCents, 65300);
});

// ---------------------------------------------------------------------------
// Wage-bracket tables in the same guide. The department computes them at the top of each
// wage bracket and rounds up, so they equal the formula amount or run exactly $1 above it.
// Columns: Single/MFS, MFJ/QSS, Head of Household, MFJ with both spouses working.
// ---------------------------------------------------------------------------

const WAGE_BRACKET_ROWS = [
  { periods: 26, lessThan: 1100, amounts: [23, 0, 9, 23] },
  { periods: 26, lessThan: 1300, amounts: [32, 3, 18, 32] },
  { periods: 26, lessThan: 2100, amounts: [70, 41, 56, 70] },
  { periods: 26, lessThan: 3100, amounts: [123, 88, 103, 123] },
  { periods: 12, lessThan: 1500, amounts: [8, 0, 0, 8] },
  { periods: 12, lessThan: 3250, amounts: [90, 27, 59, 90] },
  { periods: 12, lessThan: 6250, amounts: [241, 168, 200, 241] },
  { periods: 12, lessThan: 10250, amounts: [467, 356, 410, 467] },
  { periods: 12, lessThan: 10500, amounts: [481, 368, 425, 481] },
];

test("MT 2026: wage-bracket table rows are the formula amount or $1 above it (tables round up)", () => {
  const columns = [BOX_1A, BOX_1B, BOX_1C, LINE_2];
  for (const row of WAGE_BRACKET_ROWS) {
    const topOfBracketCents = row.lessThan * 100 - 1;
    row.amounts.forEach((tableDollars, index) => {
      const formulaDollars =
        withhold(topOfBracketCents, row.periods, columns[index]).withholdingCents / 100;
      const difference = tableDollars - formulaDollars;
      assert.ok(
        difference === 0 || difference === 1,
        `periods ${row.periods}, wages under $${row.lessThan}, column ${index}: table ${tableDollars}, formula ${formulaDollars}`
      );
    });
  }
});

test("MT 2026: monthly wage-bracket rows above $10,600 (known $1 anomaly in the married column)", () => {
  // The last two monthly wage-bracket rows: $10,500-$10,750 and $10,750-$11,000.
  // Single and head of household behave like every other row (formula or formula + $1).
  // The married filing jointly column runs one more dollar high: it is consistent with a base
  // amount of $373, while the formula table prints "$372 plus 5.65% ... over $10,600". The
  // rule pack keeps the printed $372. See docs/certification/states/MT.md.
  const rows = [
    { lessThan: 10750, amounts: [495, 382, 439] },
    { lessThan: 11000, amounts: [510, 396, 453] },
  ];
  const columns = [BOX_1A, BOX_1B, BOX_1C];
  for (const row of rows) {
    row.amounts.forEach((tableDollars, index) => {
      const formulaDollars = withhold(row.lessThan * 100 - 1, 12, columns[index]).withholdingCents / 100;
      const difference = tableDollars - formulaDollars;
      const allowed = index === 1 ? [1, 2] : [0, 1];
      assert.ok(
        allowed.includes(difference),
        `monthly wages under $${row.lessThan}, column ${index}: table ${tableDollars}, formula ${formulaDollars}`
      );
    });
  }
});

test("MT 2026: MW-4 line 2 (both spouses working) always equals the box 1a result", () => {
  for (const cents of [50000, 150000, 295000, 600000]) {
    for (const periods of [12, 24, 26, 52]) {
      assert.equal(
        withhold(cents, periods, LINE_2).withholdingCents,
        withhold(cents, periods, BOX_1A).withholdingCents
      );
    }
  }
});

test("MT 2026: MW-4 line 3 extra withholding is added, line 5 exemption withholds nothing", () => {
  const extra = withhold(137500, 24, { ...BOX_1A, additionalWithholdingCents: 2500 });
  assert.equal(extra.withholdingCents, 3300 + 2500);
  assert.equal(withhold(137500, 24, { ...BOX_1A, exempt: true }).withholdingCents, 0);
});

// ---------------------------------------------------------------------------
// Wizard facts only (no certificate): default Form MW-4 mapping
// ---------------------------------------------------------------------------

function wizard(filingStatus, periodWagesCents, payPeriodsPerYear, dependents = 0, age65OrBlindCount = 0) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus,
    dependents,
    age65OrBlindCount,
  });
}

test("MT 2026 wizard: single uses box 1a", () => {
  // 0.047 * (2,000 - 619) = 64.907
  const out = wizard("single", 200000, 26);
  assert.equal(out.withholdingCents, 6500);
  assert.equal(out.detail.table, "single");
  assert.ok(out.assumptions.length > 0);
});

test("MT 2026 wizard: married filing jointly uses box 1b and dependents change nothing", () => {
  // 0.047 * (2,000 - 1,238) = 35.814
  const none = wizard("marriedJoint", 200000, 26, 0);
  const three = wizard("marriedJoint", 200000, 26, 3, 2);
  assert.equal(none.withholdingCents, 3600);
  assert.equal(three.withholdingCents, 3600);
  assert.equal(none.detail.table, "marriedJoint");
});

test("MT 2026 wizard: head of household uses box 1c", () => {
  // 0.047 * (4,000 - 2,013) = 93.389
  const out = wizard("headOfHousehold", 400000, 12, 1);
  assert.equal(out.withholdingCents, 9300);
  assert.equal(out.detail.table, "headOfHousehold");
});

test("MT 2026 wizard: married filing separately uses box 1a", () => {
  // 43 + 0.0565 * (1,500 - 1,223) = 58.6505
  const out = wizard("marriedSeparate", 150000, 52);
  assert.equal(out.withholdingCents, 5900);
  assert.equal(out.detail.table, "single");
});

test("MT 2026 wizard: zero wages withhold zero for every status and frequency", () => {
  for (const status of ["single", "marriedJoint", "marriedSeparate", "headOfHousehold"]) {
    for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
      assert.equal(wizard(status, 0, periods).withholdingCents, 0);
    }
  }
});

test("MT 2026: default certificate mapping", () => {
  const base = { dependents: 2, age65OrBlindCount: 1 };
  assert.equal(defaultCertificate(pack.params, { ...base, filingStatus: "single" }).stateFilingStatus, "single");
  assert.equal(defaultCertificate(pack.params, { ...base, filingStatus: "marriedSeparate" }).stateFilingStatus, "single");
  assert.equal(defaultCertificate(pack.params, { ...base, filingStatus: "marriedJoint" }).stateFilingStatus, "marriedJoint");
  assert.equal(defaultCertificate(pack.params, { ...base, filingStatus: "headOfHousehold" }).stateFilingStatus, "headOfHousehold");
  assert.equal(defaultCertificate(pack.params, { ...base, filingStatus: "marriedJoint" }).bothSpousesWorking, false);
});

test("MT 2026: rule pack carries the printed rates and the HB 337 brackets", () => {
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.effectiveFrom, "2026-01-01");
  assert.equal(pack.params.lowerRate, 0.047);
  assert.equal(pack.params.upperRate, 0.0565);
  // Width of the 4.7% bracket in the annual tables: $47,500 / $95,000 / $71,250.
  const annual = pack.params.periodTables[1];
  assert.equal(annual.single[2].over - annual.single[1].over, 47500);
  assert.equal(annual.marriedJoint[2].over - annual.marriedJoint[1].over, 95000);
  assert.equal(annual.headOfHousehold[2].over - annual.headOfHousehold[1].over, 71250);
});
