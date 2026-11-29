"use strict";

// Arkansas withholding tests.
//
// Sources (Arkansas Department of Finance and Administration, fetched 2026-11-29):
//   * Withholding Tax Formula Method, Tax Year 2026, "Effective 01/01/2026", top rate 3.9%
//     (whformula_2026.pdf) and its Regular Income Tax Tables;
//   * Withholding Tax Formula, Tax Year 2026, top rate 3.7%, posted 05/29/2026 after Act 1 of
//     the First Extraordinary Session of 2026 (Withholding-Tax-Formula.pdf) and its
//     Withholding Tax Tables for Employers.
// Each formula sheet carries one worked example. The weekly wage bracket tables print the
// tax for the middle of a $2 wage range without rounding the annual tax to a whole dollar,
// while the formula method rounds it ("round that result": $495.73 -> $496.00). The two
// official methods can therefore differ by one cent a week; table rows use a 1-cent tolerance.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/AR/formula");
const packs = require("../../services/tax-engine/states/AR/2026");

const january2026 = packs.find((pack) => pack.effectiveFrom === "2026-01-01");
const may2026 = packs.find((pack) => pack.effectiveFrom === "2026-05-29");

function withhold(pack, wages, periods, exemptions) {
  return compute(pack.params, {
    periodWagesCents: Math.round(wages * 100),
    payPeriodsPerYear: periods,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { exemptions },
  });
}

test("AR 2026: two rule packs, 3.9% formula from January 1 and 3.7% formula from its posting on May 29, 2026", () => {
  assert.equal(packs.length, 2);
  assert.deepEqual(packs.map((pack) => pack.effectiveFrom), ["2026-01-01", "2026-05-29"]);
  for (const pack of packs) {
    assert.equal(pack.params.standardDeduction, 2470);
    assert.equal(pack.params.personalCreditPerExemption, 29);
    assert.equal(pack.params.exactIncomeFrom, 100001);
  }
  assert.equal(january2026.params.brackets.length, 37);
  assert.equal(may2026.params.brackets.length, 35);
});

for (const [label, pack] of [["3.9% sheet (January 2026)", january2026], ["3.7% sheet (posted 05/29/2026)", may2026]]) {
  test(`AR 2026 ${label}: official formula example, $2,127 monthly with 2 exemptions withholds $36.50`, () => {
    // $2,127 x 12 = $25,524; - $2,470 = $23,054; midrange $23,050; x 3.4% = $783.70; - $287.97 = $495.73
    // -> $496.00; - 2 x $29 = $438.00; / 12 = $36.50.
    const out = withhold(pack, 2127, 12, 2);
    assert.equal(out.withholdingCents, 3650);
    assert.equal(out.detail.annualGrossPay, "25524");
    assert.equal(out.detail.netTaxableIncome, "23054");
    assert.equal(out.detail.incomeUsedForTax, "23050");
    assert.equal(out.detail.annualGrossTaxBeforeRounding, "495.73");
    assert.equal(out.detail.annualGrossTax, "496");
    assert.equal(out.detail.personalCredits, "58");
    assert.equal(out.detail.annualNetTax, "438");
  });
}

// Weekly wage bracket rows: [at least, but less than, amounts for 0..6 exemptions].
const WEEKLY_ROWS_JANUARY = [
  [155, 157, [0.02, 0, 0, 0, 0, 0, 0]],
  [157, 159, [0.06, 0, 0, 0, 0, 0, 0]],
  [299, 301, [3.28, 2.72, 2.16, 1.61, 1.05, 0.49, 0]],
  [499, 501, [9.86, 9.3, 8.74, 8.19, 7.63, 7.07, 6.51]],
  [799, 801, [21.29, 20.73, 20.17, 19.61, 19.06, 18.5, 17.94]],
  [999, 1001, [29.09, 28.53, 27.97, 27.41, 26.86, 26.3, 25.74]],
  [1499, 1501, [48.59, 48.03, 47.47, 46.91, 46.36, 45.8, 45.24]],
  [1853, 1855, [62.39, 61.83, 61.27, 60.71, 60.16, 59.6, 59.04]],
  [1855, 1857, [62.46, 61.9, 61.35, 60.79, 60.23, 59.67, 59.12]],
  [1857, 1859, [62.54, 61.98, 61.42, 60.86, 60.31, 59.75, 59.19]],
];
const WEEKLY_ROWS_MAY = [
  [155, 157, [0.02, 0, 0, 0, 0, 0, 0]],
  [157, 159, [0.06, 0, 0, 0, 0, 0, 0]],
  [299, 301, [3.28, 2.72, 2.16, 1.61, 1.05, 0.49, 0]],
  [499, 501, [9.86, 9.3, 8.74, 8.19, 7.63, 7.07, 6.51]],
  [799, 801, [20.8, 20.24, 19.68, 19.12, 18.57, 18.01, 17.45]],
  [999, 1001, [28.2, 27.64, 27.08, 26.52, 25.97, 25.41, 24.85]],
  [1499, 1501, [46.7, 46.14, 45.58, 45.02, 44.47, 43.91, 43.35]],
  // These three rows fall in the $100-wide rows above $94,700 of net taxable income.
  [1888, 1890, [62.94, 62.38, 61.82, 61.27, 60.71, 60.15, 59.59]],
  [1890, 1892, [63.2, 62.65, 62.09, 61.53, 60.97, 60.42, 59.86]],
  [1892, 1894, [63.47, 62.91, 62.35, 61.79, 61.24, 60.68, 60.12]],
];

for (const [label, pack, rows] of [
  ["Regular Income Tax Tables (3.9% sheet)", january2026, WEEKLY_ROWS_JANUARY],
  ["Withholding Tax Tables for Employers (3.7% sheet)", may2026, WEEKLY_ROWS_MAY],
]) {
  for (const [low, high, amounts] of rows) {
    test(`AR 2026 ${label}: Weekly Payroll Period row ${low}-${high}, within 1 cent`, () => {
      amounts.forEach((dollars, exemptions) => {
        const out = withhold(pack, (low + high) / 2, 52, exemptions);
        const tableCents = Math.round(dollars * 100);
        assert.ok(
          Math.abs(out.withholdingCents - tableCents) <= 1,
          `${exemptions} exemptions: formula ${out.withholdingCents}, table ${tableCents}`
        );
      });
    });
  }
}

test("AR 2026 formula method worked by hand: weekly $800, 1 exemption", () => {
  // $41,600 - $2,470 = $39,130 -> midrange $39,150.
  // 3.9% sheet: 39,150 x 3.9% - 419.96 = 1,106.89 -> 1,107; - 29 = 1,078; / 52 = 20.73.
  assert.equal(withhold(january2026, 800, 52, 1).withholdingCents, 2073);
  // 3.7% sheet: 39,150 x 3.7% - 367.16 = 1,081.39 -> 1,081; - 29 = 1,052; / 52 = 20.23.
  assert.equal(withhold(may2026, 800, 52, 1).withholdingCents, 2023);
});

test("AR 2026 formula method worked by hand: bi-weekly $2,000, 2 exemptions", () => {
  // $52,000 - $2,470 = $49,530 -> midrange $49,550.
  // 3.9% sheet: 49,550 x 3.9% - 419.96 = 1,512.49 -> 1,512; - 58 = 1,454; / 26 = 55.92.
  assert.equal(withhold(january2026, 2000, 26, 2).withholdingCents, 5592);
  // 3.7% sheet: 49,550 x 3.7% - 367.16 = 1,466.19 -> 1,466; - 58 = 1,408; / 26 = 54.15.
  assert.equal(withhold(may2026, 2000, 26, 2).withholdingCents, 5415);
});

test("AR 2026 formula method worked by hand: net taxable income of $100,001 and over uses the exact figure", () => {
  // Monthly $12,500, 1 exemption: $150,000 - $2,470 = $147,530 (exact).
  // 3.9% sheet: 147,530 x 3.9% - 89.30 = 5,664.37 -> 5,664; - 29 = 5,635; / 12 = 469.58.
  assert.equal(withhold(january2026, 12500, 12, 1).withholdingCents, 46958);
  // 3.7% sheet: 147,530 x 3.7% - 79.90 = 5,378.71 -> 5,379; - 29 = 5,350; / 12 = 445.83.
  const out = withhold(may2026, 12500, 12, 1);
  assert.equal(out.withholdingCents, 44583);
  assert.equal(out.detail.incomeUsedForTax, "147530");
  // Annual payroll period, 0 exemptions. $102,470 - $2,470 = $100,000 is below $100,001 -> midrange
  // $100,050: 100,050 x 3.7% - 79.90 = 3,621.95 -> 3,622.
  assert.equal(withhold(may2026, 102470, 1, 0).withholdingCents, 362200);
  // $102,471 - $2,470 = $100,001 -> exact: 100,001 x 3.7% - 79.90 = 3,620.137 -> 3,620.
  assert.equal(withhold(may2026, 102471, 1, 0).withholdingCents, 362000);
});

test("AR 2026 formula method: midrange rule ($23,324 is looked up at $23,350, NFC bulletin example)", () => {
  const out = withhold(may2026, 25794, 1, 0);
  assert.equal(out.detail.netTaxableIncome, "23324");
  assert.equal(out.detail.incomeUsedForTax, "23350");
  // 23,350 x 3.4% - 287.97 = 505.93 -> 506.
  assert.equal(out.withholdingCents, 50600);
});

test("AR 2026 formula method: the table changes at $94,701 of net taxable income", () => {
  // Annual payroll period, 0 exemptions.
  // $97,169 - $2,470 = $94,699 -> midrange $94,650 (row $26,400 - $94,700).
  // 3.9% sheet: 94,650 x 3.9% - 419.96 = 3,271.39 -> 3,271. 3.7% sheet: 94,650 x 3.7% - 367.16 = 3,134.89 -> 3,135.
  assert.equal(withhold(january2026, 97169, 1, 0).withholdingCents, 327100);
  assert.equal(withhold(may2026, 97169, 1, 0).withholdingCents, 313500);
  // $97,170 - $2,470 = $94,700 -> midrange $94,750 (row $94,701 - $94,800).
  // 3.9% sheet: 94,750 x 3.9% - 399.30 = 3,295.95 -> 3,296. 3.7% sheet: 94,750 x 3.7% - 369.90 = 3,135.85 -> 3,136.
  assert.equal(withhold(january2026, 97170, 1, 0).withholdingCents, 329600);
  assert.equal(withhold(may2026, 97170, 1, 0).withholdingCents, 313600);
});

test("AR 2026 3.7% sheet: $100-wide rows equal the upper table less the Act 1 bracket adjustment ($290 down to $10)", () => {
  const rows = may2026.params.brackets.filter((row) => row.from >= 94701);
  assert.equal(rows.length, 30);
  rows.forEach((row, index) => {
    assert.equal(row.from, 94701 + 100 * index);
    assert.equal(row.rate, 0.037);
    // minus = 79.90 + bracket adjustment, where the adjustment falls by $10 a row from $290 to $0.
    assert.equal(Math.round(row.minus * 100), 7990 + (290 - 10 * index) * 100);
  });
  const januaryRows = january2026.params.brackets.filter((row) => row.from >= 94701);
  assert.equal(januaryRows.length, 32);
  januaryRows.forEach((row, index) => {
    assert.equal(row.from, 94701 + 100 * index);
    assert.equal(row.rate, 0.039);
    assert.equal(Math.round(row.minus * 100), 8930 + (310 - 10 * index) * 100);
  });
});

test("AR wizard defaults: single, no dependents claims 1 exemption (Form AR4EC line 1a)", () => {
  const facts = { periodWagesCents: 80000, payPeriodsPerYear: 52, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.deepEqual(defaultCertificate(may2026.params, facts), {
    exemptions: 1,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  assert.equal(compute(may2026.params, facts).withholdingCents, 2023);
});

test("AR wizard defaults: married filing jointly with 2 dependents claims 4 exemptions (lines 1b and 2)", () => {
  const facts = { periodWagesCents: 212700, payPeriodsPerYear: 12, filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 0 };
  const out = compute(may2026.params, facts);
  assert.equal(out.detail.exemptions, "4");
  // $496 - 4 x $29 = $380; / 12 = 31.67.
  assert.equal(out.withholdingCents, 3167);
});

test("AR wizard defaults: head of household claims 2 exemptions (line 1c), matching the official example", () => {
  const facts = { periodWagesCents: 212700, payPeriodsPerYear: 12, filingStatus: "headOfHousehold", dependents: 0, age65OrBlindCount: 0 };
  const out = compute(may2026.params, facts);
  assert.equal(out.detail.exemptions, "2");
  assert.equal(out.withholdingCents, 3650);
});

test("AR wizard defaults: married filing separately claims 1 exemption plus dependents", () => {
  const facts = { periodWagesCents: 212700, payPeriodsPerYear: 12, filingStatus: "marriedSeparate", dependents: 1, age65OrBlindCount: 0 };
  const out = compute(may2026.params, facts);
  assert.equal(out.detail.exemptions, "2");
  assert.equal(out.withholdingCents, 3650);
});

test("AR wizard defaults: age 65 / blind count does not change withholding (Form AR4EC has no such exemption)", () => {
  const base = { periodWagesCents: 212700, payPeriodsPerYear: 12, filingStatus: "single", dependents: 0 };
  const none = compute(may2026.params, { ...base, age65OrBlindCount: 0 });
  const two = compute(may2026.params, { ...base, age65OrBlindCount: 2 });
  assert.equal(two.withholdingCents, none.withholdingCents);
  assert.ok(two.assumptions.some((line) => line.includes("age-65")));
});

test("AR: zero wages, wages under the standard deduction, credits above the tax, exempt and additional withholding", () => {
  for (const pack of packs) {
    assert.equal(withhold(pack, 0, 52, 0).withholdingCents, 0);
    // $2,000 a year is under the $2,470 standard deduction.
    assert.equal(withhold(pack, 2000, 1, 0).withholdingCents, 0);
    // Weekly $160: $8,320 - $2,470 = $5,850 -> $5,850 x 2% - 111.98 = 5.02 -> 5; 3 exemptions = $87 of credits.
    assert.equal(withhold(pack, 160, 52, 3).withholdingCents, 0);
  }
  const exempt = compute(may2026.params, {
    periodWagesCents: 212700, payPeriodsPerYear: 12, filingStatus: "single", dependents: 0,
    age65OrBlindCount: 0, certificate: { exempt: true },
  });
  assert.equal(exempt.withholdingCents, 0);
  const extra = compute(may2026.params, {
    periodWagesCents: 212700, payPeriodsPerYear: 12, filingStatus: "single", dependents: 0,
    age65OrBlindCount: 0, certificate: { exemptions: 2, additionalWithholdingCents: 1000 },
  });
  assert.equal(extra.withholdingCents, 3650 + 1000);
});

test("AR: all eight pay frequencies annualize the same salary to the same annual tax", () => {
  // $65,000 a year, 1 exemption: $62,530 -> midrange $62,550; x 3.7% - 367.16 = 1,947.19 -> 1,947; - 29 = 1,918.
  for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
    const out = compute(may2026.params, {
      periodWagesCents: Math.round(6500000 / periods), payPeriodsPerYear: periods,
      filingStatus: "single", dependents: 0, age65OrBlindCount: 0,
    });
    assert.equal(out.detail.annualNetTax, "1918", `periods ${periods}`);
    assert.ok(Math.abs(out.withholdingCents * periods - 191800) <= periods, `periods ${periods}`);
  }
  // Semi-monthly: $2,708.33 x 24 = $64,999.92 -> $62,529.92 -> midrange $62,550, same annual tax.
  const semiMonthly = compute(may2026.params, {
    periodWagesCents: 270833, payPeriodsPerYear: 24, filingStatus: "single", dependents: 0, age65OrBlindCount: 0,
  });
  assert.equal(semiMonthly.detail.annualNetTax, "1918");
  // 1,918 / 24 = 79.9167 -> 79.92.
  assert.equal(semiMonthly.withholdingCents, 7992);
});
