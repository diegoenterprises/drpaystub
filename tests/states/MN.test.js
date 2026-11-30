"use strict";

// Minnesota withholding. Spot values are rows of the official wage-bracket tables in
// the 2026 Minnesota Income Tax Withholding Instruction Booklet and Tax Tables
// (pp. 18-23). The Department builds each bracket row by running the computer
// formula at the midpoint of the bracket and rounding to the whole dollar, so the
// formula is evaluated at the midpoint and must match every printed cell exactly.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/MN/formula");
const pack = require("../../services/tax-engine/states/MN/2026");
const { D } = require("../../services/tax-engine/states/_lib");

const WEEKLY = 52;
const BIWEEKLY = 26;

function withhold(wagesDollars, payPeriodsPerYear, chart, allowances) {
  return compute(pack.params, {
    periodWagesCents: Math.round(wagesDollars * 100),
    payPeriodsPerYear,
    filingStatus: chart === "married" ? "marriedJoint" : "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { stateFilingStatus: chart, allowances },
  }).withholdingCents / 100;
}

/** Asserts one printed table row: columns are 0, 1, ... 10 withholding allowances. */
function assertRow(low, high, payPeriodsPerYear, chart, printed) {
  const midpoint = (low + high) / 2;
  const computed = printed.map((_, allowances) => withhold(midpoint, payPeriodsPerYear, chart, allowances));
  assert.deepEqual(computed, printed, `${chart} ${payPeriodsPerYear}: at least ${low} but less than ${high}`);
}

// ---------------------------------------------------------------------------
// Official wage-bracket table rows
// ---------------------------------------------------------------------------

test("MN 2026: 'Single employees paid once a week' table rows (booklet pp. 18-19)", () => {
  assertRow(300, 310, WEEKLY, "single", [11, 6, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  assertRow(500, 510, WEEKLY, "single", [22, 17, 11, 6, 0, 0, 0, 0, 0, 0, 0]);
  assertRow(740, 750, WEEKLY, "single", [35, 30, 24, 19, 13, 8, 2, 0, 0, 0, 0]);
  assertRow(1000, 1010, WEEKLY, "single", [53, 46, 39, 33, 27, 22, 16, 11, 5, 0, 0]);
  assertRow(1180, 1190, WEEKLY, "single", [65, 58, 51, 44, 37, 31, 26, 20, 15, 9, 4]);
  assertRow(1190, 1200, WEEKLY, "single", [66, 59, 52, 45, 38, 32, 26, 21, 15, 10, 5]);
});

test("MN 2026: 'Married employees paid once a week' table rows (booklet pp. 20-21)", () => {
  assertRow(300, 310, WEEKLY, "married", [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  assertRow(500, 510, WEEKLY, "married", [12, 6, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  assertRow(740, 750, WEEKLY, "married", [25, 19, 14, 8, 3, 0, 0, 0, 0, 0, 0]);
  assertRow(1000, 1010, WEEKLY, "married", [39, 33, 28, 22, 17, 11, 6, 0, 0, 0, 0]);
  assertRow(1200, 1210, WEEKLY, "married", [49, 44, 38, 33, 28, 22, 17, 11, 6, 0, 0]);
  assertRow(1210, 1220, WEEKLY, "married", [50, 44, 39, 34, 28, 23, 17, 12, 6, 1, 0]);
});

test("MN 2026: 'Single employees paid every two weeks' table rows (booklet pp. 22-23)", () => {
  assertRow(600, 620, BIWEEKLY, "single", [23, 12, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  assertRow(1000, 1020, BIWEEKLY, "single", [44, 33, 23, 12, 1, 0, 0, 0, 0, 0, 0]);
  assertRow(1500, 1520, BIWEEKLY, "single", [72, 60, 49, 38, 27, 17, 6, 0, 0, 0, 0]);
  assertRow(2000, 2020, BIWEEKLY, "single", [106, 92, 78, 65, 54, 43, 32, 22, 11, 0, 0]);
});

// ---------------------------------------------------------------------------
// "PERCENT OF THE EXCESS OVER $X PLUS" rows for wages above the bracket rows.
// The "PLUS" amounts are the withholding at $X itself, so the formula at $X must
// reproduce the whole printed row.
// ---------------------------------------------------------------------------

test("MN 2026: weekly single 'percent of the excess' rows - PLUS amounts at $1,200, $2,195 and $3,997 (pp. 18-19)", () => {
  const at = (wages) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => withhold(wages, WEEKLY, "single", n));
  // "6.80 PERCENT OF THE EXCESS OVER $1,200 PLUS"
  assert.deepEqual(at(1200), [66, 59, 52, 45, 38, 32, 27, 21, 16, 10, 5]);
  // "7.85 PERCENT OF THE EXCESS OVER $2,195 PLUS"
  assert.deepEqual(at(2195), [134, 127, 120, 113, 106, 99, 92, 85, 78, 71, 65]);
  // "9.85 PERCENT OF THE EXCESS OVER $3,997 PLUS" ("3,997 and over")
  assert.deepEqual(at(3997), [275, 267, 259, 251, 243, 235, 227, 219, 211, 203, 195]);
});

test("MN 2026: weekly married 'percent of the excess' rows - PLUS amounts at $1,220, $4,003 and $6,781 (pp. 20-21)", () => {
  const at = (wages) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => withhold(wages, WEEKLY, "married", n));
  assert.deepEqual(at(1220), [50, 45, 39, 34, 28, 23, 17, 12, 7, 1, 0]);
  assert.deepEqual(at(4003), [239, 232, 226, 219, 212, 205, 198, 191, 184, 177, 170]);
  assert.deepEqual(at(6781), [457, 449, 441, 433, 425, 417, 409, 401, 393, 385, 377]);
});

test("MN 2026: biweekly single 'percent of the excess' rows - PLUS amounts at $2,400, $4,390 and $7,994 (pp. 22-23)", () => {
  const at = (wages) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => withhold(wages, BIWEEKLY, "single", n));
  assert.deepEqual(at(2400), [132, 118, 105, 91, 77, 64, 53, 42, 31, 21, 10]);
  assert.deepEqual(at(4390), [268, 254, 240, 226, 212, 198, 184, 171, 157, 143, 129]);
  assert.deepEqual(at(7994), [551, 535, 519, 503, 487, 471, 455, 439, 423, 407, 391]);
});

test("MN 2026: high wages, zero allowances - formula vs the table's own 'PLUS + percent of excess' rule (within $1)", () => {
  // The tables round each threshold to a whole dollar (e.g. $114,130 / 52 = $2,194.81
  // is printed as $2,195) and each PLUS amount to a whole dollar, so the table rule
  // can differ from the exact formula by up to $1; with allowances the table rule is
  // only an approximation, so only the zero-allowance column is compared here.
  const cases = [
    // [weekly wages, chart, PLUS, percent, threshold]
    [1600, "single", 66, 0.068, 1200],
    [3000, "single", 134, 0.0785, 2195],
    [5000, "single", 275, 0.0985, 3997],
    [9000, "single", 275, 0.0985, 3997],
    [2500, "married", 50, 0.068, 1220],
    [5200, "married", 239, 0.0785, 4003],
    [8000, "married", 457, 0.0985, 6781],
  ];
  for (const [wages, chart, plus, percent, threshold] of cases) {
    const tableRule = Math.round(plus + percent * (wages - threshold));
    const formula = withhold(wages, WEEKLY, chart, 0);
    assert.ok(Math.abs(formula - tableRule) <= 1, `${chart} weekly $${wages}: formula ${formula} vs table rule ${tableRule}`);
  }
});

// ---------------------------------------------------------------------------
// The charts themselves
// ---------------------------------------------------------------------------

test("MN 2026: chart thresholds equal DOR standard deduction - built-in allowances x $5,300 + DOR bracket limits", () => {
  const { charts, crossCheck, allowanceAmount } = pack.params;
  for (const chart of ["single", "married"]) {
    const zeroBracket =
      crossCheck.standardDeduction[chart] - crossCheck.builtInAllowances[chart] * allowanceAmount;
    const expectedOver = [zeroBracket, ...crossCheck.bracketUpperLimits[chart].map((limit) => zeroBracket + limit)];
    assert.deepEqual(charts[chart].map((row) => row.over), expectedOver, chart);
    assert.deepEqual(charts[chart].map((row) => row.rate), crossCheck.rates, chart);
    // each "add" amount is the tax accumulated through the lower brackets, to the cent
    let cumulative = D(0);
    charts[chart].forEach((row, index) => {
      assert.equal(D(row.base).toFixed(2), cumulative.toFixed(2), `${chart} base ${index}`);
      const next = charts[chart][index + 1];
      if (next) cumulative = cumulative.plus(D(next.over).minus(row.over).times(row.rate));
    });
  }
  assert.deepEqual(charts.single.map((row) => row.over), [4700, 38010, 114130, 207850]);
  assert.deepEqual(charts.married.map((row) => row.over), [14700, 63400, 208180, 352630]);
});

test("MN 2026: 'Single employees paid every day' table rows match with 360 payroll periods (booklet p. 16)", () => {
  const DAILY = 260; // the engine's daily frequency; Minnesota annualizes it with 360
  assertRow(60, 64, DAILY, "single", [3, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0]);
  assertRow(96, 100, DAILY, "single", [5, 4, 3, 2, 1, 1, 0, 0, 0, 0, 0]);
  assertRow(100, 104, DAILY, "single", [5, 4, 3, 2, 2, 1, 0, 0, 0, 0, 0]);
  assertRow(104, 108, DAILY, "single", [5, 4, 3, 3, 2, 1, 0, 0, 0, 0, 0]);
  assertRow(108, 112, DAILY, "single", [5, 4, 4, 3, 2, 1, 0, 0, 0, 0, 0]);
  const at = (wages, chart) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => withhold(wages, DAILY, chart, n));
  // "6.80% OF THE EXCESS OVER $160 PLUS", "7.85% ... $317 PLUS", "9.85% ... $577 PLUS"
  assert.deepEqual(at(160, "single"), [9, 8, 7, 6, 5, 4, 3, 2, 2, 1, 0]);
  assert.deepEqual(at(317, "single"), [19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9]);
  assert.deepEqual(at(577, "single"), [40, 39, 37, 36, 35, 34, 33, 32, 30, 29, 28]);
  // married daily table (p. 17) PLUS rows: "164 578", "578 980", "980 and over"
  assert.deepEqual(at(164, "married"), [7, 6, 5, 4, 3, 3, 2, 1, 0, 0, 0]);
  assert.deepEqual(at(578, "married"), [35, 34, 33, 32, 31, 30, 29, 28, 27, 26, 25]);
  assert.deepEqual(at(980, "married"), [66, 65, 64, 63, 61, 60, 59, 58, 57, 56, 55]);
});

test("MN 2026: 'Married employees paid every day' bracket rows (booklet p. 17) agree within $1", () => {
  // The printed married daily rows run a few cents a day above the annualized formula
  // at the nominal midpoint: the six cells below where the formula lands on x.48-x.49
  // are printed one dollar higher. Wage-bracket rows are only accurate to the bracket
  // (the formula itself is the Department's exact method), so +/- $1 is asserted and
  // the number of exact cells is pinned.
  const DAILY = 260;
  const rows = [
    [88, 92, [3, 2, 1, 0, 0, 0, 0, 0, 0, 0, 0]],
    [92, 96, [3, 2, 1, 1, 0, 0, 0, 0, 0, 0, 0]],
    [96, 100, [3, 2, 2, 1, 0, 0, 0, 0, 0, 0, 0]],
    [100, 104, [3, 3, 2, 1, 0, 0, 0, 0, 0, 0, 0]],
    [104, 108, [4, 3, 2, 1, 0, 0, 0, 0, 0, 0, 0]],
    [108, 112, [4, 3, 2, 1, 1, 0, 0, 0, 0, 0, 0]],
    [112, 116, [4, 3, 2, 2, 1, 0, 0, 0, 0, 0, 0]],
    [116, 120, [4, 3, 3, 2, 1, 0, 0, 0, 0, 0, 0]],
    [152, 156, [6, 5, 5, 4, 3, 2, 1, 1, 0, 0, 0]],
    [156, 160, [6, 6, 5, 4, 3, 2, 2, 1, 0, 0, 0]],
  ];
  let exact = 0;
  let cells = 0;
  for (const [low, high, printed] of rows) {
    printed.forEach((value, allowances) => {
      const computed = withhold((low + high) / 2, DAILY, "married", allowances);
      assert.ok(Math.abs(computed - value) <= 1, `married daily ${low}-${high}, ${allowances} allowances: ${computed} vs ${value}`);
      assert.ok(computed <= value, "the formula is never above the printed daily cell");
      cells += 1;
      if (computed === value) exact += 1;
    });
  }
  assert.equal(cells, 110);
  assert.equal(exact, 104);
});

test("MN 2026: the daily tables are built on 360 payroll periods ('577 and over', booklet p. 16)", () => {
  // "9.85 PERCENT OF THE EXCESS OVER $577" on the single daily table = $207,850 / 360.
  const top = pack.params.charts.single[3].over;
  assert.equal(D(top).div(360).roundToDollar().toString(), "577");
  assert.equal(pack.params.payrollPeriodsPerYear[260], 360);
  // daily $300, single chart, 0 allowances: 300 x 360 = 108,000;
  // 1,782.09 + 6.8% x (108,000 - 38,010) = 6,541.41; / 360 = 18.17 -> $18
  const out = compute(pack.params, {
    periodWagesCents: 30000,
    payPeriodsPerYear: 260,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { stateFilingStatus: "single", allowances: 0 },
  });
  assert.equal(out.detail.payrollPeriodsPerYear, "360");
  assert.equal(out.detail.annualWages, "108000.00");
  assert.equal(out.withholdingCents, 1800);
});

test("MN 2026: other pay frequencies annualize with their own period count", () => {
  // semimonthly $2,500, single chart, 2 allowances: 60,000 - 10,600 = 49,400;
  // 1,782.09 + 6.8% x 11,390 = 2,556.61; / 24 = 106.53 -> $107
  assert.equal(withhold(2500, 24, "single", 2), 107);
  // monthly $5,000, married chart, 3 allowances: 60,000 - 15,900 = 44,100;
  // 5.35% x (44,100 - 14,700) = 1,572.90; / 12 = 131.08 -> $131
  assert.equal(withhold(5000, 12, "married", 3), 131);
  // annual $300,000, single chart, 2 allowances: 289,400;
  // 14,315.27 + 9.85% x (289,400 - 207,850) = 22,347.95 -> $22,348
  assert.equal(withhold(300000, 1, "single", 2), 22348);
  // quarterly $15,000, single chart, 2 allowances: same annual tax 2,556.61; / 4 = 639.15 -> $639
  assert.equal(withhold(15000, 4, "single", 2), 639);
});

// ---------------------------------------------------------------------------
// Default Form W-4MN mapping from the wizard facts (no certificate)
// ---------------------------------------------------------------------------

function wizard(filingStatus, wagesDollars, payPeriodsPerYear, extra = {}) {
  return compute(pack.params, {
    periodWagesCents: Math.round(wagesDollars * 100),
    payPeriodsPerYear,
    filingStatus,
    dependents: 0,
    age65OrBlindCount: 0,
    ...extra,
  });
}

test("MN 2026 defaults: single -> single chart, 2 allowances (weekly $1,005 = table row 1,000-1,010, column 2)", () => {
  assert.deepEqual(defaultCertificate(pack.params, { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 }), {
    stateFilingStatus: "single",
    allowances: 2,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  const out = wizard("single", 1005, WEEKLY);
  assert.equal(out.withholdingCents, 3900);
  assert.ok(out.assumptions.length >= 2);
});

test("MN 2026 defaults: married filing jointly -> married chart, 3 allowances + dependents (table row 1,000-1,010)", () => {
  assert.equal(defaultCertificate(pack.params, { filingStatus: "marriedJoint", dependents: 0 }).allowances, 3);
  assert.equal(wizard("marriedJoint", 1005, WEEKLY).withholdingCents, 2200); // column 3
  assert.equal(wizard("marriedJoint", 1005, WEEKLY, { dependents: 2 }).withholdingCents, 1100); // column 5
});

test("MN 2026 defaults: head of household -> single chart, 3 allowances + dependents (table row 1,000-1,010)", () => {
  const cert = defaultCertificate(pack.params, { filingStatus: "headOfHousehold", dependents: 1 });
  assert.equal(cert.stateFilingStatus, "single");
  assert.equal(cert.allowances, 4);
  assert.equal(wizard("headOfHousehold", 1005, WEEKLY, { dependents: 1 }).withholdingCents, 2700); // column 4
});

test("MN 2026 defaults: married filing separately -> single chart ('withhold at higher Single rate'), 2 allowances", () => {
  const cert = defaultCertificate(pack.params, { filingStatus: "marriedSeparate", dependents: 0 });
  assert.equal(cert.stateFilingStatus, "single");
  assert.equal(cert.allowances, 2);
  assert.equal(wizard("marriedSeparate", 1005, WEEKLY).withholdingCents, 3900);
  assert.equal(wizard("marriedSeparate", 2010, BIWEEKLY).withholdingCents, 7800); // biweekly row 2,000-2,020, column 2
});

test("MN 2026 defaults: age 65 / blind exemptions do not change the W-4MN allowances", () => {
  const plain = wizard("single", 1510, BIWEEKLY);
  const senior = wizard("single", 1510, BIWEEKLY, { age65OrBlindCount: 2 });
  assert.equal(plain.withholdingCents, 4900); // biweekly row 1,500-1,520, column 2
  assert.equal(senior.withholdingCents, 4900);
  assert.ok(senior.assumptions.some((line) => line.includes("age 65")));
});

// ---------------------------------------------------------------------------
// Edge cases
// ---------------------------------------------------------------------------

test("MN 2026: zero wages, wages below the chart, exempt and additional withholding", () => {
  assert.equal(wizard("single", 0, WEEKLY).withholdingCents, 0);
  // weekly $290 single with 2 allowances: 15,080 - 10,600 = 4,480, below the $4,700 chart start
  assert.equal(wizard("single", 290, WEEKLY).withholdingCents, 0);
  const base = { periodWagesCents: 100500, payPeriodsPerYear: WEEKLY, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.equal(compute(pack.params, { ...base, certificate: { exempt: true } }).withholdingCents, 0);
  // Form W-4MN line 2: $15 extra per pay period on top of $39
  assert.equal(compute(pack.params, { ...base, certificate: { additionalWithholdingCents: 1500 } }).withholdingCents, 5400);
  // no valid W-4MN on file: the booklet says withhold as single with zero allowances -> column 0 = $53
  assert.equal(
    compute(pack.params, { ...base, certificate: { stateFilingStatus: "single", allowances: 0 } }).withholdingCents,
    5300
  );
});
