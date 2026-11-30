"use strict";

// Hawaii withholding tests.
//
// Official figures come from "Appendix 2: Income Tax Withholding Tables for
// Taxable Years Beginning After December 31, 2025 (June 30, 2025)" (Hawaii
// Administrative Rules §18-235-61-06; reprinted as the Appendix to Booklet A,
// Rev. 2025):
//   * Part 1 (p. B-1/B-2): annualized method, its worked example and the
//     ANNUAL PAYROLL PERIOD rate schedules;
//   * Part 2: alternative method, per-period allowance values and schedules;
//   * Part 3: weekly wage-bracket tables (whole dollars).

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/HI/formula");
const pack = require("../../services/tax-engine/states/HI/2026");

function withhold(periodWagesCents, payPeriodsPerYear, stateFilingStatus, allowances, extra = {}) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { stateFilingStatus, allowances, ...extra },
  });
}

test("HI 2026: rule pack identity and effective date", () => {
  assert.equal(pack.stateCode, "HI");
  assert.equal(pack.stateName, "HAWAII");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.effectiveFrom, "2026-01-01");
  assert.equal(pack.params.allowanceValue, 1144);
  assert.equal(pack.params.extraLumpSumAllowance, 4350);
});

test("HI 2026: official worked example, Appendix Part 1 (weekly $500, single, 3 allowances -> $9.58)", () => {
  const out = withhold(50000, 52, "S", 3);
  // 1. $500 x 52 = $26,000.00   2. $1,144 x 3 = $3,432.00   3. lump sum $4,350.00
  // 4. $18,218.00   5. $288.00 + 5.5% x $3,818 = $497.99   6. $497.99 / 52 = $9.58
  assert.equal(out.detail.annualWages, "26000.00");
  assert.equal(out.detail.allowanceAmount, "3432.00");
  assert.equal(out.detail.extraLumpSumAllowance, "4350.00");
  assert.equal(out.detail.annualTaxableWages, "18218.00");
  assert.equal(out.detail.annualTax, "497.99");
  assert.equal(out.withholdingCents, 958);
});

// Part 3 wage-bracket tables, WEEKLY payroll period. Each row lists the whole-
// dollar tax for 0, 1, ... 9, "10 or more" allowances. The Department computes
// a row at the midpoint of its wage bracket and prints whole dollars, so the
// formula result at the midpoint must be within $0.50 of every printed amount.
const WEEKLY_TABLE_ROWS = [
  { status: "S", atLeast: 300, lessThan: 320, tax: [4, 3, 3, 2, 2, 2, 1, 1, 1, 0, 0] },
  { status: "S", atLeast: 500, lessThan: 520, tax: [14, 13, 11, 10, 9, 8, 6, 5, 5, 4, 3] },
  { status: "S", atLeast: 1000, lessThan: 1020, tax: [49, 47, 46, 44, 43, 41, 40, 38, 36, 35, 33] },
  { status: "S", atLeast: 2000, lessThan: 2020, tax: [125, 123, 122, 120, 118, 117, 115, 113, 112, 110, 108] },
  { status: "M", atLeast: 700, lessThan: 720, tax: [15, 14, 13, 11, 11, 10, 9, 8, 8, 7, 6] },
  { status: "M", atLeast: 1500, lessThan: 1520, tax: [67, 66, 64, 63, 61, 60, 58, 57, 55, 54, 52] },
];

for (const row of WEEKLY_TABLE_ROWS) {
  const who = row.status === "S" ? "SINGLE persons" : "MARRIED persons";
  test(`HI 2026: Appendix Part 3 wage-bracket table, WEEKLY, ${who}, row $${row.atLeast}-$${row.lessThan}, 0-10 allowances`, () => {
    const midpointCents = ((row.atLeast + row.lessThan) / 2) * 100;
    row.tax.forEach((tableDollars, allowances) => {
      const out = withhold(midpointCents, 52, row.status, allowances);
      const difference = Math.abs(out.withholdingCents - tableDollars * 100);
      assert.ok(
        difference <= 50,
        `${allowances} allowances: formula ${out.withholdingCents} cents vs table $${tableDollars}`
      );
    });
  });
}

// Part 2 alternative method: subtract the per-period allowance values, then
// apply the per-period schedule. Booklet A section 15 says tables and formulas
// give "substantially the same result"; the per-period schedules are the
// annual ones divided by the number of periods with thresholds rounded to whole
// dollars, so the annualized method is within a few cents (5 allowed here).
const PART2_CASES = [
  {
    title: "BIWEEKLY, single, 1 allowance, $2,000.00",
    // 2,000 - 44.00 - 167.31 = 1,788.69; $64.47 + 7.2% x (1,788.69 - 1,385) = $93.54
    args: [200000, 26, "S", 1],
    part2Cents: 9354,
    // 52,000 - 1,144 - 4,350 = 46,506; 1,675 + 7.2% x 10,506 = 2,431.432; / 26 = 93.52
    part1Cents: 9352,
  },
  {
    title: "SEMIMONTHLY, married, 3 allowances, $3,500.00",
    // 3,500 - 3 x 47.67 - 181.25 = 3,175.74; $139.60 + 7.2% x 175.74 = $152.25
    args: [350000, 24, "M", 3],
    part2Cents: 15225,
    // 84,000 - 3,432 - 4,350 = 76,218; 3,350 + 7.2% x 4,218 = 3,653.696; / 24 = 152.24
    part1Cents: 15224,
  },
  {
    title: "MONTHLY, single, 0 allowances, $20,000.00 (top bracket)",
    // 20,000 - 362.50 = 19,637.50; $699.29 + 7.9% x (19,637.50 - 10,417) = $1,427.71
    args: [2000000, 12, "S", 0],
    part2Cents: 142771,
    // 240,000 - 4,350 = 235,650; 8,391 + 7.9% x 110,650 = 17,132.35; / 12 = 1,427.70
    part1Cents: 142770,
  },
  {
    title: "MONTHLY, married, 2 allowances, $9,000.00",
    // 9,000 - 2 x 95.33 - 362.50 = 8,446.84; $423.20 + 7.6% x 446.84 = $457.16
    args: [900000, 12, "M", 2],
    part2Cents: 45716,
    // 108,000 - 2,288 - 4,350 = 101,362; 5,078 + 7.6% x 5,362 = 5,485.512; / 12 = 457.13
    part1Cents: 45713,
  },
  {
    title: "WEEKLY, married, 0 allowances, $5,500.00 (top bracket)",
    // 5,500 - 83.65 = 5,416.35; $322.77 + 7.9% x (5,416.35 - 4,808) = $370.83
    args: [550000, 52, "M", 0],
    part2Cents: 37083,
    // 286,000 - 4,350 = 281,650; 16,782 + 7.9% x 31,650 = 19,282.35; / 52 = 370.81
    part1Cents: 37081,
  },
  {
    title: "DAILY OR MISCELLANEOUS, single, 1 allowance, $200.00 (365-day basis)",
    // 200 - 3.13 - 11.92 = 184.95; $7.00 + 7.6% x (184.95 - 132) = $11.02
    args: [20000, 260, "S", 1],
    part2Cents: 1102,
    // 200 x 365 = 73,000 - 1,144 - 4,350 = 67,506; 2,539 + 7.6% x 19,506 = 4,021.456; / 365 = 11.02
    part1Cents: 1102,
  },
  {
    title: "DAILY OR MISCELLANEOUS, married, 2 allowances, $120.00 (365-day basis)",
    // 120 - 2 x 3.13 - 11.92 = 101.82; $1.57 + 5.5% x (101.82 - 79) = $2.83
    args: [12000, 260, "M", 2],
    part2Cents: 283,
    // 120 x 365 = 43,800 - 2,288 - 4,350 = 37,162; 576 + 5.5% x 8,362 = 1,035.91; / 365 = 2.84
    part1Cents: 284,
  },
];

for (const c of PART2_CASES) {
  test(`HI 2026: Appendix Part 1 annual schedule vs Part 2 alternative method, ${c.title}`, () => {
    const out = withhold(...c.args);
    assert.equal(out.withholdingCents, c.part1Cents);
    assert.ok(Math.abs(out.withholdingCents - c.part2Cents) <= 5);
  });
}

test("HI 2026: Part 1 schedule rows read 'over / but not over' (boundary stays in the lower row)", () => {
  // Annual payroll period, single, 1 allowance, wages $15,094: 15,094 - 1,144 - 4,350 = 9,600,
  // which is "not over $9,600": 1.40% x 9,600 = $134.40 (the next row's $134.00 base starts over $9,600).
  const atBoundary = withhold(1509400, 1, "S", 1);
  assert.equal(atBoundary.detail.annualTaxableWages, "9600.00");
  assert.equal(atBoundary.detail.annualTax, "134.40");
  // One dollar more: $134.00 + 3.2% x $1 = $134.03.
  const above = withhold(1509500, 1, "S", 1);
  assert.equal(above.detail.annualTax, "134.03");
});

test("HI 2026: quarterly payroll period = withholding on the average monthly wage x 3 (Booklet A section 15(d))", () => {
  // $15,000 a quarter = $5,000 a month. Monthly: 60,000 - 1,144 - 4,350 = 54,506;
  // 2,539 + 7.6% x 6,506 = 3,033.456; / 12 = $252.79 a month; x 3 = $758.37.
  const monthly = withhold(500000, 12, "S", 1);
  const quarterly = withhold(1500000, 4, "S", 1);
  assert.equal(monthly.withholdingCents, 25279);
  assert.equal(quarterly.withholdingCents, 75837);
  assert.equal(withhold(3000000, 2, "S", 1).withholdingCents, 25279 * 6);
  assert.equal(withhold(6000000, 1, "S", 1).withholdingCents, 25279 * 12);
});

test("HI 2026: allowances and the lump sum can exempt the whole wage; zero wages withhold zero", () => {
  // Weekly $150 with 3 allowances: 7,800 - 3,432 - 4,350 = 18 -> 1.4% x 18 = 0.252 a year -> $0.00 a week.
  assert.equal(withhold(15000, 52, "S", 3).withholdingCents, 0);
  // Weekly $100: 5,200 - 1,144 - 4,350 is negative -> "employee's wage is fully exempt".
  const exempt = withhold(10000, 52, "S", 1);
  assert.equal(exempt.withholdingCents, 0);
  assert.equal(exempt.detail.annualTaxableWages, "0.00");
  assert.equal(withhold(0, 26, "M", 0).withholdingCents, 0);
});

test("HI 2026: certificate overrides: additional withholding (HW-4 line 5) and not-subject statuses", () => {
  const base = withhold(50000, 52, "S", 3).withholdingCents;
  assert.equal(withhold(50000, 52, "S", 3, { additionalWithholdingCents: 1500 }).withholdingCents, base + 1500);
  assert.equal(withhold(50000, 52, "S", 3, { exempt: true }).withholdingCents, 0);
});

test("HI 2026 wizard defaults: single, no dependents -> Single schedule, 1 allowance", () => {
  const facts = { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.deepEqual(defaultCertificate(pack.params, facts), {
    stateFilingStatus: "S",
    allowances: 1,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  const out = compute(pack.params, { periodWagesCents: 101000, payPeriodsPerYear: 52, ...facts });
  // 52,520 - 1,144 - 4,350 = 47,026; 1,675 + 7.2% x 11,026 = 2,468.872; / 52 = $47.48
  // (Part 3 weekly single table, row $1,000-$1,020, 1 allowance: $47).
  assert.equal(out.withholdingCents, 4748);
  assert.ok(out.assumptions.length >= 3);
  assert.deepEqual(out.localComponents, []);
});

test("HI 2026 wizard defaults: married filing jointly with 2 dependents -> Married schedule, 4 allowances", () => {
  const facts = { filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 0 };
  const cert = defaultCertificate(pack.params, facts);
  assert.equal(cert.stateFilingStatus, "M");
  assert.equal(cert.allowances, 4);
  const out = compute(pack.params, { periodWagesCents: 151000, payPeriodsPerYear: 52, ...facts });
  // 78,520 - 4,576 - 4,350 = 69,594; 1,718 + 6.8% x 21,594 = 3,186.392; / 52 = $61.28
  // (Part 3 weekly married table, row $1,500-$1,520, 4 allowances: $61).
  assert.equal(out.withholdingCents, 6128);
});

test("HI 2026 wizard defaults: head of household with 1 dependent -> Single schedule, 3 allowances", () => {
  const facts = { filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 0 };
  const cert = defaultCertificate(pack.params, facts);
  assert.equal(cert.stateFilingStatus, "S");
  assert.equal(cert.allowances, 3); // self + head of household (worksheet line F) + 1 dependent
  const out = compute(pack.params, { periodWagesCents: 51000, payPeriodsPerYear: 52, ...facts });
  // 26,520 - 3,432 - 4,350 = 18,738; 288 + 5.5% x 4,338 = 526.59; / 52 = $10.13
  // (Part 3 weekly single table, row $500-$520, 3 allowances: $10).
  assert.equal(out.withholdingCents, 1013);
});

test("HI 2026 wizard defaults: married filing separately uses the Single schedule; age-65 allowances are capped", () => {
  const separate = { filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 0 };
  const single = { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  const wages = { periodWagesCents: 240000, payPeriodsPerYear: 26 };
  assert.equal(
    compute(pack.params, { ...wages, ...separate }).withholdingCents,
    compute(pack.params, { ...wages, ...single }).withholdingCents
  );
  assert.equal(defaultCertificate(pack.params, { ...single, age65OrBlindCount: 1 }).allowances, 2);
  assert.equal(defaultCertificate(pack.params, { ...single, age65OrBlindCount: 3 }).allowances, 2);
  assert.equal(
    defaultCertificate(pack.params, { filingStatus: "marriedJoint", dependents: 1, age65OrBlindCount: 4 }).allowances,
    5 // self + spouse + 1 dependent + 2 age allowances (HW-4 line D maximum)
  );
});
