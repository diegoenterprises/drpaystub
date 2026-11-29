"use strict";

// New York State, New York City and Yonkers withholding, wages paid in 2026.
//
// Official figures used here (all read on 2026-11-29):
//   NYS-50-T-NYS (1/26)  p. 14 Tables A-C; p. 16 single examples 1-4; p. 17 single
//                        Tables II-A..II-E and annual schedule; p. 18 married
//                        examples; pp. 4-13 Method I wage bracket tables.
//   NYS-50-T-Y (1/26)    pp. 16 and 18: the same eight examples carried through
//                        the 16.75% Yonkers step (and married examples 2 and 4,
//                        which NYS-50-T-NYS p. 18 shows only in part).
//   NYS-50-T-NYC (1/26)  pp. 4-11 Method I wage bracket tables (weekly, biweekly).
//   Form Y-203 (2025)    exclusion table and 0.5% rate (Yonkers nonresidents).
//   USDA NFC bulletins   married rows 6-12, top income rates, New York City schedule
//                        (pages 19-23 / 12-32 of the Department's PDFs could not be
//                        read in this session; see docs/certification/states/NY.md).

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  compute,
  defaultCertificate,
  derivePeriodTable,
  isNewYorkCity,
  isYonkers,
} = require("../../services/tax-engine/states/NY/formula");
const pack = require("../../services/tax-engine/states/NY/2026");

const P = pack.params;

function run(periodWagesCents, payPeriodsPerYear, certificate, extra = {}) {
  return compute(P, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate,
    ...extra,
  });
}

function local(out, code) {
  return out.localComponents.find((item) => item.code === code);
}

// ---------------------------------------------------------------------------
// Method II worked examples
// ---------------------------------------------------------------------------

test("NY 2026: NYS-50-T-NYS p. 16 single example 1 - weekly $400, 3 exemptions -> $8.01", () => {
  const out = run(40000, 52, { stateFilingStatus: "single", allowances: 3 });
  assert.equal(out.detail.state.totalAllowance, "200.05");
  assert.equal(out.detail.state.netWages, "199.95");
  assert.equal(out.detail.state.line, "2");
  assert.equal(out.withholdingCents, 801);
});

test("NY 2026: NYS-50-T-NYS p. 16 single example 2 - semimonthly $5,000, 1 exemption -> printed $258.51 (exact arithmetic $258.5045)", () => {
  // The publication prints $165.00 x 0.0753 as $12.43; the product is $12.4245,
  // so line 7 gives 246.08 + 12.4245 = 258.5045. One cent of tolerance covers
  // the publication's own rounding slip.
  const out = run(500000, 24, { stateFilingStatus: "single", allowances: 1 });
  assert.equal(out.detail.state.totalAllowance, "350.00");
  assert.equal(out.detail.state.netWages, "4650.00");
  assert.equal(out.detail.state.line, "7");
  assert.equal(out.detail.state.taxBeforeRounding, "258.5045");
  assert.ok(Math.abs(out.withholdingCents - 25851) <= 1, `got ${out.withholdingCents}`);
});

test("NY 2026: NYS-50-T-NYS p. 16 single example 3 - monthly $50,000, 3 exemptions -> $3,576.63", () => {
  const out = run(5000000, 12, { stateFilingStatus: "single", allowances: 3 });
  assert.equal(out.detail.state.totalAllowance, "866.60");
  assert.equal(out.detail.state.netWages, "49133.40");
  assert.equal(out.detail.state.line, "10");
  assert.equal(out.withholdingCents, 357663);
});

test("NY 2026: NYS-50-T-NYS p. 16 single example 4 - daily $750, 2 exemptions -> $44.10", () => {
  const out = run(75000, 260, { stateFilingStatus: "single", allowances: 2 });
  assert.equal(out.detail.state.totalAllowance, "36.15");
  assert.equal(out.detail.state.netWages, "713.85");
  assert.equal(out.detail.state.line, "8");
  assert.equal(out.withholdingCents, 4410);
});

test("NY 2026: NYS-50-T-NYS p. 18 married example 1 - weekly $400, 4 exemptions -> $6.69", () => {
  const out = run(40000, 52, { stateFilingStatus: "married", allowances: 4 });
  assert.equal(out.detail.state.totalAllowance, "229.90");
  assert.equal(out.detail.state.netWages, "170.10");
  assert.equal(out.detail.state.line, "2");
  assert.equal(out.withholdingCents, 669);
});

test("NY 2026: NYS-50-T-Y p. 18 married example 2 - semimonthly $5,000, 3 exemptions -> printed $248.11 (exact arithmetic $248.11716)", () => {
  // The publication prints $58.80 x 0.0707 as $4.15; the product is $4.15716,
  // so line 7 gives 243.96 + 4.15716 = 248.11716 -> $248.12. One cent of tolerance.
  const out = run(500000, 24, { stateFilingStatus: "married", allowances: 3 });
  assert.equal(out.detail.state.totalAllowance, "456.20");
  assert.equal(out.detail.state.netWages, "4543.80");
  assert.equal(out.detail.state.line, "7");
  assert.equal(out.detail.state.taxBeforeRounding, "248.11716");
  assert.ok(Math.abs(out.withholdingCents - 24811) <= 1, `got ${out.withholdingCents}`);
});

test("NY 2026: NYS-50-T-NYS p. 18 married example 3 - monthly $50,000, 3 exemptions -> $3,622.09", () => {
  const out = run(5000000, 12, { stateFilingStatus: "married", allowances: 3 });
  assert.equal(out.detail.state.totalAllowance, "912.40");
  assert.equal(out.detail.state.netWages, "49087.60");
  assert.equal(out.detail.state.line, "11");
  assert.equal(out.withholdingCents, 362209);
});

test("NY 2026: NYS-50-T-Y p. 18 married example 4 - daily $750, 2 exemptions -> $44.58", () => {
  const out = run(75000, 260, { stateFilingStatus: "married", allowances: 2 });
  assert.equal(out.detail.state.totalAllowance, "38.30");
  assert.equal(out.detail.state.netWages, "711.70");
  assert.equal(out.detail.state.line, "8");
  assert.equal(out.withholdingCents, 4458);
});

test("NY 2026: NYS-50-T-Y pp. 16 and 18 - all eight Yonkers resident examples (New York State amount x 16.75%)", () => {
  const examples = [
    // [wages cents, periods, status, exemptions, Yonkers amount in cents]
    [40000, 52, "single", 3, 134],
    [500000, 24, "single", 1, 4330],
    [5000000, 12, "single", 3, 59908],
    [75000, 260, "single", 2, 739],
    [40000, 52, "married", 4, 112],
    [500000, 24, "married", 3, 4156],
    [5000000, 12, "married", 3, 60670],
    [75000, 260, "married", 2, 747],
  ];
  for (const [wages, periods, stateFilingStatus, allowances, expected] of examples) {
    const out = run(wages, periods, { stateFilingStatus, allowances }, { residentLocality: "Yonkers" });
    const yonkers = local(out, "NY-YONKERS");
    assert.equal(yonkers.label, "Yonkers Resident Tax Surcharge");
    assert.equal(yonkers.withholdingCents, expected, `${stateFilingStatus} ${wages}/${periods}`);
    assert.equal(local(out, "NY-NYC"), undefined);
  }
});

// ---------------------------------------------------------------------------
// Printed tables
// ---------------------------------------------------------------------------

// NYS-50-T-NYS p. 14, Table A: combined deduction and exemption allowance,
// exemptions 0..10.
const TABLE_A = [
  [260, "single", [28.45, 32.3, 36.15, 40.0, 43.85, 47.7, 51.55, 55.4, 59.25, 63.1, 66.95]],
  [260, "married", [30.6, 34.45, 38.3, 42.15, 46.0, 49.85, 53.7, 57.55, 61.4, 65.25, 69.1]],
  [52, "single", [142.3, 161.55, 180.8, 200.05, 219.3, 238.55, 257.8, 277.05, 296.3, 315.55, 334.8]],
  [52, "married", [152.9, 172.15, 191.4, 210.65, 229.9, 249.15, 268.4, 287.65, 306.9, 326.15, 345.4]],
  [26, "single", [284.6, 323.1, 361.6, 400.1, 438.6, 477.1, 515.6, 554.1, 592.6, 631.1, 669.6]],
  [26, "married", [305.8, 344.3, 382.8, 421.3, 459.8, 498.3, 536.8, 575.3, 613.8, 652.3, 690.8]],
  [24, "single", [308.35, 350.0, 391.65, 433.3, 474.95, 516.6, 558.25, 599.9, 641.55, 683.2, 724.85]],
  [24, "married", [331.25, 372.9, 414.55, 456.2, 497.85, 539.5, 581.15, 622.8, 664.45, 706.1, 747.75]],
  [12, "single", [616.7, 700.0, 783.3, 866.6, 949.9, 1033.2, 1116.5, 1199.8, 1283.1, 1366.4, 1449.7]],
  [12, "married", [662.5, 745.8, 829.1, 912.4, 995.7, 1079.0, 1162.3, 1245.6, 1328.9, 1412.2, 1495.5]],
  [1, "single", [7400, 8400, 9400, 10400, 11400, 12400, 13400, 14400, 15400, 16400, 17400]],
  [1, "married", [7950, 8950, 9950, 10950, 11950, 12950, 13950, 14950, 15950, 16950, 17950]],
];

test("NY 2026: NYS-50-T-NYS p. 14 - Table A equals Table B plus exemptions x Table C in all 132 cells", () => {
  for (const [periods, status, values] of TABLE_A) {
    values.forEach((printedTotal, exemptions) => {
      const out = run(100000000, periods, { stateFilingStatus: status, allowances: exemptions });
      assert.equal(
        out.detail.state.totalAllowance,
        printedTotal.toFixed(2),
        `Table A ${status} ${periods} periods, ${exemptions} exemptions`
      );
    });
  }
});

test("NY 2026: NYS-50-T-NYS p. 17 - every printed single payroll-period line equals the annual schedule under the printing convention (50 lines, 5 Method III thresholds)", () => {
  const annual = P.state.annualSchedule.single;
  for (const periods of [52, 26, 24, 12, 260]) {
    const printedTable = P.state.periodTables.single[periods];
    const derived = derivePeriodTable(annual, periods);
    assert.equal(printedTable.rows.length, 10);
    printedTable.rows.forEach((row, index) => {
      assert.equal(derived[index].over.toString(), String(row.over), `periods ${periods} line ${index + 1} column 1`);
      assert.equal(derived[index].base.toFixed(2), row.base.toFixed(2), `periods ${periods} line ${index + 1} column 5`);
      assert.equal(derived[index].rate, row.rate, `periods ${periods} line ${index + 1} column 4`);
    });
    assert.equal(Math.round(P.state.topIncome.single.fromAnnual / periods), printedTable.topIncomeFrom, `periods ${periods} line 11`);
  }
});

test("NY 2026: married payroll-period lines quoted in the Department's examples match the derived married tables", () => {
  const annual = P.state.annualSchedule.married;
  const quoted = [
    // [periods, line, column 1, column 2, rate, column 5] from NYS-50-T-NYS p. 18 and NYS-50-T-Y p. 18
    [52, 2, 163, 225, 0.044, 6.38],
    [24, 7, 4485, 6569, 0.0707, 243.96],
    [12, 11, 31100, 89796, 0.0735, 2300.0],
    [260, 8, 606, 814, 0.0801, 36.11],
  ];
  for (const [periods, line, over, next, rate, base] of quoted) {
    const derived = derivePeriodTable(annual, periods);
    assert.equal(derived[line - 1].over.toString(), String(over), `periods ${periods} line ${line} column 1`);
    assert.equal(derived[line].over.toString(), String(next), `periods ${periods} line ${line} column 2`);
    assert.equal(derived[line - 1].rate, rate);
    assert.equal(derived[line - 1].base.toFixed(2), base.toFixed(2));
  }
});

test("NY 2026: annual schedules are internally consistent (each column 5 amount within $3 of the running total, as on the printed single schedule)", () => {
  for (const status of ["single", "married"]) {
    const rows = P.state.annualSchedule[status];
    for (let i = 1; i < rows.length; i += 1) {
      const running = rows[i - 1].base + (rows[i].over - rows[i - 1].over) * rows[i - 1].rate;
      assert.ok(Math.abs(rows[i].base - running) <= 3, `${status} row ${i + 1}: ${rows[i].base} vs ${running}`);
    }
  }
  const nyc = P.nyc.annualSchedule.single;
  for (let i = 1; i < nyc.length; i += 1) {
    const running = nyc[i - 1].base + (nyc[i].over - nyc[i - 1].over) * nyc[i - 1].rate;
    assert.ok(Math.abs(nyc[i].base - running) <= 1, `NYC row ${i + 1}`);
  }
});

// ---------------------------------------------------------------------------
// Method I wage bracket tables (official tables, printed to the nearest 10 cents)
// ---------------------------------------------------------------------------

// [periods, status, at least, but less than, tax for exemptions 0..10 (null = blank)]
const STATE_BRACKET_ROWS = [
  // Table I weekly (pp. 4-5)
  [52, "single", 300, 310, [6.3, 5.6, 4.8, 4.1, 3.3, 2.6, 1.8, 1.1, 0.3, null, null]],
  [52, "single", 490, 500, [15.9, 14.8, 13.8, 12.8, 11.7, 10.7, 9.7, 8.8, 7.9, 7.1, 6.3]],
  [52, "single", 500, 510, [16.4, 15.4, 14.3, 13.3, 12.3, 11.2, 10.2, 9.3, 8.4, 7.5, 6.7]],
  [52, "single", 510, 520, [17.0, 15.9, 14.9, 13.8, 12.8, 11.8, 10.8, 9.8, 8.8, 8.0, 7.1]],
  [52, "single", 630, 640, [23.4, 22.4, 21.4, 20.3, 19.3, 18.2, 17.2, 16.2, 15.1, 14.1, 13.1]],
  [52, "single", 640, 650, [24.0, 22.9, 21.9, 20.9, 19.8, 18.8, 17.7, 16.7, 15.7, 14.6, 13.6]],
  [52, "married", 300, 310, [5.9, 5.2, 4.4, 3.7, 2.9, 2.2, 1.4, 0.7, 0.0, null, null]],
  [52, "married", 500, 510, [15.8, 14.8, 13.8, 12.7, 11.7, 10.7, 9.7, 8.8, 7.9, 7.1, 6.2]],
  [52, "married", 630, 640, [22.9, 21.8, 20.8, 19.8, 18.7, 17.7, 16.6, 15.6, 14.6, 13.5, 12.5]],
  [52, "married", 640, 650, [23.4, 22.4, 21.3, 20.3, 19.3, 18.2, 17.2, 16.1, 15.1, 14.1, 13.0]],
  // Table II biweekly (pp. 6-7)
  [26, "single", 600, 620, [12.7, 11.2, 9.7, 8.2, 6.7, 5.2, 3.7, 2.2, 0.7, null, null]],
  [26, "single", 980, 1000, [31.8, 29.7, 27.6, 25.5, 23.5, 21.4, 19.5, 17.6, 15.9, 14.2, 12.5]],
  [26, "single", 1000, 1020, [32.8, 30.8, 28.7, 26.6, 24.5, 22.5, 20.5, 18.5, 16.8, 15.1, 13.4]],
  [26, "single", 1020, 1040, [33.9, 31.8, 29.8, 27.7, 25.6, 23.5, 21.5, 19.5, 17.6, 16.0, 14.3]],
  [26, "single", 1260, 1280, [46.9, 44.8, 42.7, 40.6, 38.6, 36.5, 34.4, 32.3, 30.3, 28.2, 26.1]],
  [26, "single", 1280, 1300, [48.0, 45.9, 43.8, 41.7, 39.7, 37.6, 35.5, 33.4, 31.3, 29.3, 27.2]],
  [26, "married", 600, 620, [11.9, 10.4, 8.9, 7.4, 5.9, 4.4, 2.9, 1.4, 0.0, null, null]],
  [26, "married", 980, 1000, [30.6, 28.5, 26.5, 24.4, 22.3, 20.4, 18.4, 16.6, 15.0, 13.3, 11.7]],
  [26, "married", 1000, 1020, [31.7, 29.6, 27.5, 25.5, 23.4, 21.4, 19.4, 17.5, 15.8, 14.1, 12.5]],
  [26, "married", 1020, 1040, [32.8, 30.7, 28.6, 26.5, 24.5, 22.4, 20.4, 18.4, 16.7, 15.0, 13.3]],
  [26, "married", 1260, 1280, [45.7, 43.7, 41.6, 39.5, 37.4, 35.4, 33.3, 31.2, 29.1, 27.0, 25.0]],
  [26, "married", 1280, 1300, [46.8, 44.7, 42.7, 40.6, 38.5, 36.4, 34.4, 32.3, 30.2, 28.1, 26.0]],
  // Table III semimonthly (pp. 8-9)
  [24, "single", 1000, 1020, [31.0, 28.8, 26.5, 24.3, 22.2, 20.0, 18.1, 16.3, 14.5, 12.7, 11.1]],
  [24, "single", 1340, 1360, [49.4, 47.1, 44.9, 42.6, 40.4, 38.1, 35.9, 33.6, 31.4, 29.1, 26.9]],
  [24, "married", 1000, 1020, [29.8, 27.5, 25.3, 23.1, 21.0, 18.9, 17.1, 15.3, 13.5, 11.8, 10.2]],
  [24, "married", 1340, 1360, [48.2, 45.9, 43.7, 41.4, 39.2, 36.9, 34.7, 32.4, 30.2, 27.9, 25.7]],
  // Table IV monthly (pp. 10-11)
  [12, "single", 2000, 2040, [62.1, 57.6, 53.1, 48.6, 44.3, 40.0, 36.2, 32.6, 28.9, 25.5, 22.2]],
  [12, "single", 2680, 2720, [98.8, 94.3, 89.8, 85.3, 80.8, 76.3, 71.8, 67.3, 62.8, 58.3, 53.8]],
  [12, "married", 2000, 2040, [59.6, 55.1, 50.6, 46.2, 41.9, 37.9, 34.2, 30.6, 26.9, 23.7, 20.4]],
  [12, "married", 2680, 2720, [96.3, 91.8, 87.3, 82.8, 78.3, 73.8, 69.3, 64.8, 60.3, 55.8, 51.3]],
  // Table V daily (pp. 12-13)
  [260, "single", 100, 102, [3.3, 3.1, 2.9, 2.7, 2.5, 2.2, 2.0, 1.9, 1.7, 1.5, 1.3]],
  [260, "single", 128, 130, [4.8, 4.6, 4.4, 4.2, 4.0, 3.8, 3.5, 3.3, 3.1, 2.9, 2.7]],
  [260, "married", 100, 102, [3.2, 3.0, 2.8, 2.5, 2.3, 2.1, 1.9, 1.8, 1.6, 1.4, 1.2]],
  [260, "married", 128, 130, [4.7, 4.5, 4.3, 4.1, 3.9, 3.6, 3.4, 3.2, 3.0, 2.8, 2.6]],
];

function forEachCell(rows, visit) {
  let cells = 0;
  for (const [periods, status, atLeast, lessThan, values] of rows) {
    const midpoint = (atLeast + lessThan) / 2;
    values.forEach((printedTax, exemptions) => {
      if (printedTax === null) return;
      cells += 1;
      visit({ periods, status, midpoint, exemptions, printedTax, label: `${status} ${periods} periods ${atLeast}-${lessThan}, ${exemptions} exemptions` });
    });
  }
  return cells;
}

test("NY 2026: NYS-50-T-NYS pp. 4-13 Method I wage bracket tables - Method II at the bracket midpoint agrees with 366 printed cells (within $0.09; third bracket see note)", () => {
  // Tolerance budget, all three parts measured on the publication itself:
  //   $0.05  the bracket tables are printed to the nearest ten cents;
  //   $0.04  they are generated from unrounded annual figures, while the exact
  //          method uses whole-dollar bracket bounds and nickel allowances;
  //   $1 a year (divided by the pay periods) in the 11,700-13,900 bracket only,
  //          where the bracket tables run $1 a year above the printed Method II
  //          schedule (see the next test).
  const cells = forEachCell(STATE_BRACKET_ROWS, ({ periods, status, midpoint, exemptions, printedTax, label }) => {
    const out = run(Math.round(midpoint * 100), periods, { stateFilingStatus: status, allowances: exemptions });
    const annualNet = midpoint * periods - P.state.deductionAllowance[status][1] - P.state.exemptionAllowance[1] * exemptions;
    const inThirdBracket = annualNet >= 11700 && annualNet < 13900;
    const allowed = 0.09 + (inThirdBracket ? 1 / periods : 0);
    const difference = Math.abs(out.withholdingCents / 100 - printedTax);
    assert.ok(difference <= allowed + 1e-9, `${label}: Method II ${out.withholdingCents / 100} vs table ${printedTax}`);
  });
  assert.equal(cells, 366);
});

test("NY 2026: NYS-50-T-NYS Method I tables pin the annual figures - annualized schedule rounds to the printed value in every cell (third bracket printed $1 a year higher)", () => {
  // Independent check of the rule-pack numbers (deduction 7,400 / 7,950, exemption
  // 1,000, schedule rows 1-4 for both statuses) against 366 printed cells. The
  // Department's bracket tables use 473 where the Method II schedule prints 472
  // for the 11,700-13,900 bracket; every other cell matches with no offset.
  const cells = forEachCell(STATE_BRACKET_ROWS, ({ periods, status, midpoint, exemptions, printedTax, label }) => {
    const net = Math.max(0, midpoint * periods - P.state.deductionAllowance[status][1] - P.state.exemptionAllowance[1] * exemptions);
    const rows = P.state.annualSchedule[status];
    let row = rows[0];
    for (const candidate of rows) if (net >= candidate.over) row = candidate;
    const inThirdBracket = net >= 11700 && net < 13900;
    const annualTax = row.base + (net - row.over) * row.rate + (inThirdBracket ? 1 : 0);
    const difference = Math.abs(annualTax / periods - printedTax);
    assert.ok(difference <= 0.05 + 1e-6, `${label}: annualized ${(annualTax / periods).toFixed(4)} vs table ${printedTax}`);
  });
  assert.equal(cells, 366);
});

// NYS-50-T-NYC pp. 4-11, New York City resident tax, printed to the nearest 5 cents.
const NYC_BRACKET_ROWS = [
  [52, "single", 150, 160, [1.2, 0.8, 0.4, null, null, null, null, null, null, null, null]],
  [52, "single", 300, 310, [4.9, 4.25, 3.65, 3.1, 2.7, 2.3, 1.9, 1.5, 1.15, 0.75, 0.35]],
  [52, "single", 500, 510, [12.2, 11.45, 10.7, 9.95, 9.2, 8.4, 7.65, 7.0, 6.4, 5.75, 5.15]],
  [52, "single", 800, 810, [24.5, 23.7, 22.95, 22.15, 21.35, 20.55, 19.75, 18.95, 18.15, 17.35, 16.55]],
  [52, "single", 1100, 1110, [36.95, 36.15, 35.4, 34.6, 33.8, 33.0, 32.2, 31.4, 30.6, 29.8, 29.0]],
  [52, "single", 1400, 1410, [49.6, 48.75, 47.95, 47.15, 46.3, 45.5, 44.7, 43.85, 43.05, 42.25, 41.45]],
  [52, "single", 1450, 1460, [51.7, 50.9, 50.1, 49.25, 48.45, 47.65, 46.8, 46.0, 45.15, 44.35, 43.55]],
  [52, "married", 150, 160, [1.0, 0.6, 0.2, null, null, null, null, null, null, null, null]],
  [52, "married", 300, 310, [4.6, 3.95, 3.35, 2.9, 2.5, 2.1, 1.7, 1.3, 0.95, 0.55, 0.15]],
  [52, "married", 500, 510, [11.85, 11.1, 10.3, 9.55, 8.8, 8.05, 7.35, 6.7, 6.1, 5.45, 4.85]],
  [52, "married", 800, 810, [24.1, 23.35, 22.55, 21.75, 20.95, 20.15, 19.35, 18.55, 17.75, 16.95, 16.15]],
  [52, "married", 1100, 1110, [36.55, 35.8, 35.0, 34.2, 33.4, 32.6, 31.8, 31.0, 30.2, 29.4, 28.6]],
  [52, "married", 1400, 1410, [49.2, 48.35, 47.55, 46.75, 45.9, 45.1, 44.3, 43.45, 42.65, 41.85, 41.05]],
  [52, "married", 1450, 1460, [51.3, 50.5, 49.65, 48.85, 48.05, 47.2, 46.4, 45.6, 44.75, 43.95, 43.15]],
  [26, "single", 400, 420, [4.45, 3.65, 2.9, 2.1, 1.3, 0.5, null, null, null, null, null]],
  [26, "single", 800, 820, [16.55, 15.0, 13.8, 12.55, 11.3, 10.05, 8.8, 7.55, 6.35, 5.55, 4.8]],
  [26, "single", 1200, 1220, [32.45, 30.85, 29.3, 27.8, 26.25, 24.75, 23.2, 21.7, 20.2, 18.65, 17.15]],
  [26, "single", 1800, 1820, [57.35, 55.75, 54.15, 52.55, 50.95, 49.35, 47.75, 46.15, 44.6, 43.0, 41.4]],
  [26, "single", 2400, 2420, [82.25, 80.65, 79.05, 77.45, 75.85, 74.25, 72.65, 71.05, 69.5, 67.9, 66.3]],
  [26, "single", 2900, 2920, [103.45, 101.8, 100.15, 98.5, 96.9, 95.25, 93.6, 92.0, 90.35, 88.7, 87.1]],
  [26, "married", 400, 420, [4.05, 3.3, 2.5, 1.7, 0.9, 0.15, null, null, null, null, null]],
  [26, "married", 800, 820, [15.75, 14.4, 13.15, 11.9, 10.65, 9.4, 8.15, 6.9, 5.95, 5.15, 4.4]],
  [26, "married", 1200, 1220, [31.65, 30.05, 28.55, 27.0, 25.5, 24.0, 22.45, 20.95, 19.4, 17.9, 16.4]],
  [26, "married", 1800, 1820, [56.55, 54.95, 53.35, 51.75, 50.15, 48.55, 46.95, 45.35, 43.8, 42.2, 40.6]],
  [26, "married", 2400, 2420, [81.45, 79.85, 78.25, 76.65, 75.05, 73.45, 71.85, 70.25, 68.7, 67.1, 65.5]],
  [26, "married", 2900, 2920, [102.6, 100.95, 99.35, 97.7, 96.05, 94.45, 92.8, 91.15, 89.55, 87.9, 86.25]],
];

test("NY 2026: NYS-50-T-NYC pp. 4-11 Method I wage bracket tables - New York City resident tax at the bracket midpoint rounds to the printed 5-cent value in 260 cells", () => {
  const cells = forEachCell(NYC_BRACKET_ROWS, ({ periods, status, midpoint, exemptions, printedTax, label }) => {
    const out = run(
      Math.round(midpoint * 100),
      periods,
      { stateFilingStatus: status, allowances: exemptions, nycAllowances: exemptions },
      { residentLocality: "New York City" }
    );
    const nyc = local(out, "NY-NYC");
    // Printed to the nearest 5 cents: half a step (2.5 cents) plus the half cent of our own rounding.
    const difference = Math.abs(nyc.withholdingCents / 100 - printedTax);
    assert.ok(difference <= 0.03 + 1e-9, `${label}: computed ${nyc.withholdingCents / 100} vs table ${printedTax}`);
  });
  assert.equal(cells, 260);
});

// ---------------------------------------------------------------------------
// Method III, other pay frequencies
// ---------------------------------------------------------------------------

test("NY 2026: Method III boundary - single weekly net wages of $20,722 (table II-A line 11) switch to the top income rate", () => {
  // Just below line 11: line 10, 367.13 + 0.0735 x (20,721.99 - 5,104) = 1,515.05
  const below = run(2086429, 52, { stateFilingStatus: "single", allowances: 0 });
  assert.equal(below.detail.state.netWages, "20721.99");
  assert.equal(below.detail.state.line, "10");
  assert.equal(below.withholdingCents, 151505);
  // At line 11: 20,722.00 x 10.45% = 2,165.449 (rate from the NFC bulletin)
  const at = run(2086430, 52, { stateFilingStatus: "single", allowances: 0 });
  assert.equal(at.detail.state.netWages, "20722.00");
  assert.equal(at.detail.state.method, "Method III top income rate");
  assert.equal(at.withholdingCents, 216545);
});

test("NY 2026: Method III rates (NFC bulletin) - 10.45%, 11.10% and 11.70% of net wages by annualized net wages", () => {
  // weekly $25,000 single: net 24,857.70 (annualized 1,292,600.40) x 10.45% = 2,597.62965
  assert.equal(run(2500000, 52, { stateFilingStatus: "single", allowances: 0 }).withholdingCents, 259763);
  // monthly $500,000 single: net 499,383.30 (annualized 5,992,599.60) x 11.10% = 55,431.5463
  assert.equal(run(50000000, 12, { stateFilingStatus: "single", allowances: 0 }).withholdingCents, 5543155);
  // monthly $2,500,000 single: net 2,499,383.30 (annualized 29,992,599.60) x 11.70% = 292,427.8461
  assert.equal(run(250000000, 12, { stateFilingStatus: "single", allowances: 0 }).withholdingCents, 29242785);
});

test("NY 2026: married between $1,077,550 and $2,155,350 uses line 12 (7.65%, NFC bulletin); Method III starts at $2,155,350 (NYS-50-T-NYS p. 18)", () => {
  // weekly $25,000 married: net 24,847.10; line 12 = 1,526.33 + 0.0765 x (24,847.10 - 20,722) = 1,841.90015
  const line12 = run(2500000, 52, { stateFilingStatus: "married", allowances: 0 });
  assert.equal(line12.detail.state.line, "12");
  assert.equal(line12.withholdingCents, 184190);
  // weekly $45,000 married: net 44,847.10 >= 41,449 -> 10.45% = 4,686.52195
  const top = run(4500000, 52, { stateFilingStatus: "married", allowances: 0 });
  assert.equal(top.detail.state.method, "Method III top income rate");
  assert.equal(top.withholdingCents, 468652);
});

test("NY 2026: quarterly, semiannual and annual payrolls use the annual tax rate schedule (NYS-50-T-NYS p. 17)", () => {
  // annual $60,000 single, 1 exemption: 586 + 0.054 x (51,600 - 13,900) = 2,621.80
  const annual = run(6000000, 1, { stateFilingStatus: "single", allowances: 1 });
  assert.equal(annual.detail.state.basis, "annual tax rate schedule on annualized wages");
  assert.equal(annual.withholdingCents, 262180);
  // quarterly $30,000 married, 2 exemptions: [5,855 + 0.0707 x (110,050 - 107,650)] / 4 = 1,506.17
  assert.equal(run(3000000, 4, { stateFilingStatus: "married", allowances: 2 }).withholdingCents, 150617);
  // semiannual $700,000 single: (1,400,000 - 7,400) x 10.45% / 2 = 72,763.35
  assert.equal(run(70000000, 2, { stateFilingStatus: "single", allowances: 0 }).withholdingCents, 7276335);
});

// ---------------------------------------------------------------------------
// Yonkers nonresident earnings tax (Form Y-203 exclusion table, 0.5%)
// ---------------------------------------------------------------------------

test("NY 2026: Yonkers nonresident earnings tax - (annualized wages - exclusion) x 0.5% / pay periods", () => {
  const cases = [
    // [wages cents, periods, expected cents, explanation]
    [5000, 52, 0, "2,600 a year, exclusion 3,000 -> 0"],
    [15000, 52, 46, "7,800 - 3,000 = 4,800 x .005 = 24.00 / 52 = 0.4615"],
    [70000, 26, 312, "18,200 - 2,000 = 16,200 x .005 = 81.00 / 26 = 3.1154"],
    [50000, 52, 240, "26,000 - 1,000 = 25,000 x .005 = 125.00 / 52 = 2.4038"],
    [3000000, 1, 14500, "30,000 - 1,000 = 29,000 x .005 = 145.00"],
    [3000001, 1, 15000, "30,000.01, no exclusion: 150.00005"],
    [200000, 26, 1000, "52,000 x .005 = 260.00 / 26 = 10.00"],
    [1000000, 12, 5000, "120,000 x .005 = 600.00 / 12 = 50.00"],
  ];
  for (const [wages, periods, expected, why] of cases) {
    const out = run(wages, periods, { stateFilingStatus: "single", allowances: 0 }, { residentLocality: "White Plains", workLocality: "Yonkers" });
    const yonkers = local(out, "NY-YONKERS");
    assert.equal(yonkers.label, "Yonkers Nonresident Earnings Tax");
    assert.equal(yonkers.withholdingCents, expected, why);
  }
});

test("NY 2026: Yonkers resident working in Yonkers pays only the resident surcharge; New York City resident working in Yonkers pays both local taxes", () => {
  const resident = run(100000, 52, { stateFilingStatus: "single", allowances: 0 }, { residentLocality: "Yonkers", workLocality: "Yonkers" });
  assert.equal(resident.localComponents.length, 1);
  assert.equal(resident.localComponents[0].label, "Yonkers Resident Tax Surcharge");

  const commuter = run(100000, 52, { stateFilingStatus: "single", allowances: 0 }, { residentLocality: "Bronx", workLocality: "Yonkers, NY" });
  assert.deepEqual(commuter.localComponents.map((item) => item.code), ["NY-NYC", "NY-YONKERS"]);
  assert.equal(local(commuter, "NY-YONKERS").label, "Yonkers Nonresident Earnings Tax");
  assert.equal(local(commuter, "NY-YONKERS").withholdingCents, 500); // 52,000 x .005 / 52
});

// ---------------------------------------------------------------------------
// Localities
// ---------------------------------------------------------------------------

test("NY 2026: locality matching for New York City, its boroughs and Yonkers", () => {
  for (const name of ["New York City", "New York", "NYC", "new york, ny", "New York, New York", "Manhattan", "Brooklyn", "Brooklyn, NY", "Queens", "Bronx", "The Bronx", "Staten Island", "City of New York"]) {
    assert.equal(isNewYorkCity(name), true, name);
    assert.equal(isYonkers(name), false, name);
  }
  for (const name of ["Yonkers", "yonkers, NY", "City of Yonkers", "Yonkers, New York"]) {
    assert.equal(isYonkers(name), true, name);
    assert.equal(isNewYorkCity(name), false, name);
  }
  for (const name of ["", "Albany", "Buffalo", "New Rochelle", "White Plains", "NY", "Newark", "York"]) {
    assert.equal(isNewYorkCity(name), false, name);
    assert.equal(isYonkers(name), false, name);
  }
});

test("NY 2026: no local component outside New York City and Yonkers", () => {
  const out = run(200000, 26, { stateFilingStatus: "single", allowances: 0 }, { residentLocality: "Albany", workLocality: "Albany" });
  assert.deepEqual(out.localComponents, []);
});

// ---------------------------------------------------------------------------
// Wizard defaults (no certificate)
// ---------------------------------------------------------------------------

test("NY 2026 wizard defaults: single, no dependents, $2,500.00 biweekly -> 0 allowances -> $113.28 (22.54 + 0.054 x 1,680.40)", () => {
  const out = compute(P, {
    periodWagesCents: 250000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(out.detail.stateFilingStatus, "single");
  assert.equal(out.detail.allowances, "0");
  assert.equal(out.withholdingCents, 11328);
  assert.deepEqual(out.localComponents, []);
});

test("NY 2026 wizard defaults: married filing jointly, 2 dependents, $4,000.00 semimonthly -> married, 2 allowances -> $187.88", () => {
  // net 4,000 - (331.25 + 2 x 41.65) = 3,585.45; married line 5: 174.58 + 0.059 x (3,585.45 - 3,360) = 187.88155
  const out = compute(P, {
    periodWagesCents: 400000,
    payPeriodsPerYear: 24,
    filingStatus: "marriedJoint",
    dependents: 2,
    age65OrBlindCount: 1,
  });
  assert.equal(out.detail.stateFilingStatus, "married");
  assert.equal(out.detail.allowances, "2");
  assert.equal(out.withholdingCents, 18788);
});

test("NY 2026 wizard defaults: head of household, 1 dependent, $1,200.00 weekly -> single tables, 1 + 2 allowances (IT-2104 line 15) -> $50.85", () => {
  // net 1,200 - (142.30 + 3 x 19.25) = 999.95; line 4: 11.27 + 0.054 x (999.95 - 267) = 50.8493
  const out = compute(P, {
    periodWagesCents: 120000,
    payPeriodsPerYear: 52,
    filingStatus: "headOfHousehold",
    dependents: 1,
    age65OrBlindCount: 0,
  });
  assert.equal(out.detail.stateFilingStatus, "single");
  assert.equal(out.detail.allowances, "3");
  assert.equal(out.withholdingCents, 5085);
});

test("NY 2026 wizard defaults: married filing separately, $6,000.00 monthly -> higher single rate -> $277.00", () => {
  // net 6,000 - 616.70 = 5,383.30; line 4: 48.83 + 0.054 x (5,383.30 - 1,158) = 276.9962
  const out = compute(P, {
    periodWagesCents: 600000,
    payPeriodsPerYear: 12,
    filingStatus: "marriedSeparate",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(out.detail.stateFilingStatus, "single");
  assert.equal(out.withholdingCents, 27700);
});

test("NY 2026 wizard defaults: Brooklyn resident, single, $2,500.00 biweekly -> state $113.28 plus New York City $86.00", () => {
  // New York City: 65,000 - 5,000 = 60,000 -> 2,236.00 a year / 26 = 86.00
  const out = compute(P, {
    periodWagesCents: 250000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    residentLocality: "Brooklyn",
    workLocality: "Manhattan",
  });
  assert.equal(out.withholdingCents, 11328);
  assert.deepEqual(out.localComponents, [{ code: "NY-NYC", label: "New York City Resident Tax", withholdingCents: 8600 }]);
});

test("NY 2026 wizard defaults: married, 2 dependents, New York City resident, $4,000.00 semimonthly -> New York City $143.64", () => {
  // 96,000 - 5,500 - 2,000 = 88,500 -> 2,236 + 0.0425 x 28,500 = 3,447.25 / 24 = 143.6354
  const out = compute(P, {
    periodWagesCents: 400000,
    payPeriodsPerYear: 24,
    filingStatus: "marriedJoint",
    dependents: 2,
    age65OrBlindCount: 0,
    residentLocality: "New York City",
  });
  assert.equal(out.withholdingCents, 18788);
  assert.equal(local(out, "NY-NYC").withholdingCents, 14364);
});

test("NY 2026 wizard defaults: Yonkers resident, single, $1,000.00 weekly -> state $43.17, Yonkers surcharge $7.23", () => {
  // net 857.70; line 4: 11.27 + 0.054 x 590.70 = 43.1678; x 16.75% = 7.2306
  const out = compute(P, {
    periodWagesCents: 100000,
    payPeriodsPerYear: 52,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    residentLocality: "Yonkers",
    workLocality: "Yonkers",
  });
  assert.equal(out.withholdingCents, 4317);
  assert.deepEqual(out.localComponents, [{ code: "NY-YONKERS", label: "Yonkers Resident Tax Surcharge", withholdingCents: 723 }]);
});

test("NY 2026: defaultCertificate follows the IT-2104 worksheet (dependents only; +2 head of household; no self/spouse or age allowances)", () => {
  assert.deepEqual(defaultCertificate(P, { filingStatus: "single", dependents: 0, age65OrBlindCount: 2 }), {
    stateFilingStatus: "single",
    allowances: 0,
    nycAllowances: 0,
    additionalWithholdingCents: 0,
    nycAdditionalWithholdingCents: 0,
    yonkersAdditionalWithholdingCents: 0,
    exempt: false,
  });
  assert.equal(defaultCertificate(P, { filingStatus: "marriedJoint", dependents: 3, age65OrBlindCount: 0 }).allowances, 3);
  assert.equal(defaultCertificate(P, { filingStatus: "marriedJoint", dependents: 3, age65OrBlindCount: 0 }).stateFilingStatus, "married");
  assert.equal(defaultCertificate(P, { filingStatus: "headOfHousehold", dependents: 2, age65OrBlindCount: 0 }).allowances, 4);
  assert.equal(defaultCertificate(P, { filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 0 }).stateFilingStatus, "single");
});

// ---------------------------------------------------------------------------
// Certificate options
// ---------------------------------------------------------------------------

test("NY 2026: certificate exemption (IT-2104-E) zeroes state, New York City and Yonkers resident tax; additional amounts are added per line", () => {
  const exempt = run(250000, 26, { exempt: true }, { residentLocality: "Queens" });
  assert.equal(exempt.withholdingCents, 0);
  assert.equal(local(exempt, "NY-NYC").withholdingCents, 0);

  const extra = run(
    250000,
    26,
    { stateFilingStatus: "single", allowances: 0, additionalWithholdingCents: 1000, nycAdditionalWithholdingCents: 500 },
    { residentLocality: "Queens" }
  );
  assert.equal(extra.withholdingCents, 11328 + 1000);
  assert.equal(local(extra, "NY-NYC").withholdingCents, 8600 + 500);
});

test("NY 2026: New York City allowances (IT-2104 line 2) can differ from the state allowances (line 1)", () => {
  // State with 4 allowances; New York City with 1: 65,000 - 5,000 - 1,000 = 59,000 -> 783 + 0.0415 x 34,000 = 2,194 / 26 = 84.3846
  const out = run(250000, 26, { stateFilingStatus: "single", allowances: 4, nycAllowances: 1 }, { residentLocality: "Manhattan" });
  assert.equal(out.detail.allowances, "4");
  assert.equal(out.detail.nyc.allowances, "1");
  assert.equal(local(out, "NY-NYC").withholdingCents, 8438);
});

test("NY 2026: zero wages withhold nothing anywhere", () => {
  const out = run(0, 26, undefined, { residentLocality: "Yonkers" });
  assert.equal(out.withholdingCents, 0);
  assert.equal(local(out, "NY-YONKERS").withholdingCents, 0);
});
