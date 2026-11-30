"use strict";

// Ohio withholding tests.
//
// Sources (Ohio Department of Taxation, fetched 2026-11-29):
//   * Employer Withholding Taxes: Optional Computer Formula, Rev. 09/25 (effective October 1, 2025)
//   * Employer Withholding Taxes: Optional Computer Formula, Rev. 07/26 (effective August 1, 2026)
//   * Employer Withholding Taxes - Percentage Method, effective October 1, 2025 and August 1, 2026
// The Ohio sheets print no worked example, so each case below is the Optional Computer
// Formula worked by hand from the sheet (steps in the comment), and every case is also
// checked against the official per-period Percentage Method table. The Percentage Method
// rounds its per-period thresholds and base amounts to the cent, so it can differ from the
// annual computer formula by a cent or two; that comparison uses a 2-cent tolerance.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/OH/formula");
const packs = require("../../services/tax-engine/states/OH/2026");

const october2025 = packs.find((pack) => pack.effectiveFrom === "2026-01-01");
const august2026 = packs.find((pack) => pack.effectiveFrom === "2026-08-01");

// Official Percentage Method sheets, transcribed row by row.
// exemption = per-period exemption amount; rows = [over, base, rate].
const PERCENTAGE_METHOD = {
  "2026-01-01": {
    52: { exemption: 12.5, rows: [[0, 0, 0.01775], [500.96, 8.89, 0.0299], [1923.08, 51.41, 0.0364]] },
    26: { exemption: 25, rows: [[0, 0, 0.01775], [1001.92, 17.78, 0.0299], [3846.15, 102.82, 0.0364]] },
    24: { exemption: 27.08, rows: [[0, 0, 0.01775], [1085.42, 19.27, 0.0299], [4166.67, 111.4, 0.0364]] },
    12: { exemption: 54.17, rows: [[0, 0, 0.01775], [2170.83, 38.53, 0.0299], [8333.33, 222.79, 0.0364]] },
    260: { exemption: 2.5, rows: [[0, 0, 0.01775], [100.19, 1.78, 0.0299], [384.62, 10.28, 0.0364]] },
  },
  "2026-08-01": {
    52: { exemption: 12.5, rows: [[0, 0, 0.016], [500.96, 8.02, 0.0299], [1923.08, 50.54, 0.034]] },
    26: { exemption: 25, rows: [[0, 0, 0.016], [1001.92, 16.03, 0.0299], [3846.15, 101.07, 0.034]] },
    24: { exemption: 27.08, rows: [[0, 0, 0.016], [1085.42, 17.37, 0.0299], [4166.67, 109.5, 0.034]] },
    12: { exemption: 54.17, rows: [[0, 0, 0.016], [2170.83, 34.73, 0.0299], [8333.33, 218.99, 0.034]] },
    260: { exemption: 2.5, rows: [[0, 0, 0.016], [100.19, 1.6, 0.0299], [384.62, 10.1, 0.034]] },
  },
};

/** Independent Percentage Method calculation in integer hundred-thousandths of a dollar. */
function percentageMethodCents(effectiveFrom, periods, wages, exemptions) {
  const table = PERCENTAGE_METHOD[effectiveFrom][periods];
  const taxable = Math.max(0, wages - table.exemption * exemptions);
  let row = table.rows[0];
  for (const candidate of table.rows) if (taxable > candidate[0]) row = candidate;
  return Math.round((row[1] + (taxable - row[0]) * row[2]) * 100);
}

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

test("OH 2026: two rule packs, tables of October 1, 2025 until July 31 and tables of August 1, 2026 after", () => {
  assert.equal(packs.length, 2);
  assert.deepEqual(packs.map((pack) => pack.effectiveFrom), ["2026-01-01", "2026-08-01"]);
  assert.equal(october2025.params.exemptionAmount, 650);
  assert.equal(august2026.params.exemptionAmount, 650);
  assert.deepEqual(october2025.params.brackets.map((row) => row.rate), [0.01775, 0.0299, 0.0364]);
  assert.deepEqual(august2026.params.brackets.map((row) => row.rate), [0.016, 0.0299, 0.034]);
});

// [title, wages, periods, exemptions, cents under Rev. 09/25, cents under Rev. 07/26]
const CASES = [
  // TW = 52,000 - 650 = 51,350. 09/25: (25,300 x 0.0299 + 462.39) / 52 = 1,218.86 / 52 = 23.44
  //                              07/26: (25,300 x 0.0299 + 416.80) / 52 = 1,173.27 / 52 = 22.56
  ["weekly $1,000, 1 exemption (Percentage Method weekly table, row 2)", 1000, 52, 1, 2344, 2256],
  // TW = 39,000 - 1,300 = 37,700. 09/25: (11,650 x 0.0299 + 462.39) / 26 = 810.725 / 26 = 31.18
  //                               07/26: (11,650 x 0.0299 + 416.80) / 26 = 765.135 / 26 = 29.43
  ["biweekly $1,500, 2 exemptions (Percentage Method biweekly table, row 2)", 1500, 26, 2, 3118, 2943],
  // TW = 120,000 - 1,950 = 118,050. 09/25: (18,050 x 0.0364 + 2,673.50) / 12 = 3,330.52 / 12 = 277.54
  //                                 07/26: (18,050 x 0.034 + 2,627.91) / 12 = 3,241.61 / 12 = 270.13
  ["monthly $10,000, 3 exemptions (Percentage Method monthly table, row 3)", 10000, 12, 3, 27754, 27013],
  // TW = 21,600. 09/25: 21,600 x 0.01775 / 24 = 15.975 -> 15.98. 07/26: 21,600 x 0.016 / 24 = 14.40
  ["semi-monthly $900, 0 exemptions (Percentage Method semi-monthly table, row 1)", 900, 24, 0, 1598, 1440],
  // TW = 104,000 - 650 = 103,350. 09/25: (3,350 x 0.0364 + 2,673.50) / 260 = 2,795.44 / 260 = 10.75
  //                               07/26: (3,350 x 0.034 + 2,627.91) / 260 = 2,741.81 / 260 = 10.55
  ["daily $400, 1 exemption (Percentage Method daily table, row 3)", 400, 260, 1, 1075, 1055],
  // TW = 130,000 - 1,300 = 128,700. 09/25: (28,700 x 0.0364 + 2,673.50) / 52 = 3,718.18 / 52 = 71.50
  //                                 07/26: (28,700 x 0.034 + 2,627.91) / 52 = 3,603.71 / 52 = 69.30
  ["weekly $2,500, 2 exemptions (Percentage Method weekly table, row 3)", 2500, 52, 2, 7150, 6930],
  // TW = 104,000 - 2,600 = 101,400. 09/25: (1,400 x 0.0364 + 2,673.50) / 26 = 2,724.46 / 26 = 104.79
  //                                 07/26: (1,400 x 0.034 + 2,627.91) / 26 = 2,675.51 / 26 = 102.90
  ["biweekly $4,000, 4 exemptions (Percentage Method biweekly table, row 3)", 4000, 26, 4, 10479, 10290],
  // TW = 72,000 - 650 = 71,350. 09/25: (45,300 x 0.0299 + 462.39) / 24 = 1,816.86 / 24 = 75.70
  //                             07/26: (45,300 x 0.0299 + 416.80) / 24 = 1,771.27 / 24 = 73.80
  ["semi-monthly $3,000, 1 exemption (Percentage Method semi-monthly table, row 2)", 3000, 24, 1, 7570, 7380],
  // TW = 26,000. 09/25: 26,000 x 0.01775 / 52 = 8.875 -> 8.88. 07/26: 26,000 x 0.016 / 52 = 8.00
  ["weekly $500, 0 exemptions (Percentage Method weekly table, row 1)", 500, 52, 0, 888, 800],
];

for (const [title, wages, periods, exemptions, centsOctober, centsAugust] of CASES) {
  test(`OH wages paid January-July 2026, Optional Computer Formula Rev. 09/25: ${title}`, () => {
    const out = withhold(october2025, wages, periods, exemptions);
    assert.equal(out.withholdingCents, centsOctober);
    const tableCents = percentageMethodCents("2026-01-01", periods, wages, exemptions);
    assert.ok(Math.abs(out.withholdingCents - tableCents) <= 2, `Percentage Method gives ${tableCents}`);
  });
  test(`OH wages paid from August 1, 2026, Optional Computer Formula Rev. 07/26: ${title}`, () => {
    const out = withhold(august2026, wages, periods, exemptions);
    assert.equal(out.withholdingCents, centsAugust);
    const tableCents = percentageMethodCents("2026-08-01", periods, wages, exemptions);
    assert.ok(Math.abs(out.withholdingCents - tableCents) <= 2, `Percentage Method gives ${tableCents}`);
  });
}

test("OH 2026: computer formula stays within 2 cents of every official Percentage Method table", () => {
  const wageGrid = {
    52: [150, 480, 501, 640, 975, 1400, 1923, 1930, 2600, 4100, 9000],
    26: [300, 990, 1010, 1750, 2600, 3840, 3850, 5200, 9000, 20000],
    24: [400, 1080, 1090, 2100, 3500, 4160, 4170, 6000, 12000],
    12: [900, 2170, 2175, 4300, 6200, 8330, 8340, 12500, 30000],
    260: [40, 100, 101, 180, 300, 384, 386, 700, 2000],
  };
  for (const pack of packs) {
    for (const [periods, wagesList] of Object.entries(wageGrid)) {
      for (const wages of wagesList) {
        for (const exemptions of [0, 1, 2, 4]) {
          const out = withhold(pack, wages, Number(periods), exemptions);
          const tableCents = percentageMethodCents(pack.effectiveFrom, periods, wages, exemptions);
          assert.ok(
            Math.abs(out.withholdingCents - tableCents) <= 2,
            `${pack.effectiveFrom} ${periods} periods $${wages} ${exemptions} exemptions: formula ${out.withholdingCents}, table ${tableCents}`
          );
        }
      }
    }
  }
});

test("OH Rev. 07/26: row boundaries follow the sheet ($26,050 or less; more than $26,050; more than $100,000)", () => {
  // Annual payroll period, 0 exemptions, so TW equals the wage.
  // TW 26,050: 26,050 x 0.016 = 416.80.
  assert.equal(withhold(august2026, 26050, 1, 0).withholdingCents, 41680);
  // TW 26,150: (100 x 0.0299) + 416.80 = 419.79.
  assert.equal(withhold(august2026, 26150, 1, 0).withholdingCents, 41979);
  // TW 100,000 is "not more than $100,000": 73,950 x 0.0299 + 416.80 = 2,627.905 -> 2,627.91.
  assert.equal(withhold(august2026, 100000, 1, 0).withholdingCents, 262791);
  // TW 150,000: 50,000 x 0.034 + 2,627.91 = 4,327.91 (annual table of NFC bulletin NFC-26-1786990318).
  assert.equal(withhold(august2026, 150000, 1, 0).withholdingCents, 432791);
});

test("OH Rev. 09/25: row boundaries follow the sheet", () => {
  // TW 26,050: 26,050 x 0.01775 = 462.3875 -> 462.39.
  assert.equal(withhold(october2025, 26050, 1, 0).withholdingCents, 46239);
  // TW 100,000: 73,950 x 0.0299 + 462.39 = 2,673.495 -> 2,673.50.
  assert.equal(withhold(october2025, 100000, 1, 0).withholdingCents, 267350);
  // TW 150,000: 50,000 x 0.0364 + 2,673.50 = 4,493.50 (annual table of NFC bulletin NFC-25-1758202227).
  assert.equal(withhold(october2025, 150000, 1, 0).withholdingCents, 449350);
});

test("OH wizard defaults: single, no dependents claims 1 exemption", () => {
  const facts = { periodWagesCents: 100000, payPeriodsPerYear: 52, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.deepEqual(defaultCertificate(august2026.params, facts), {
    exemptions: 1,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  const out = compute(august2026.params, facts);
  assert.equal(out.withholdingCents, 2256);
  assert.equal(out.detail.exemptions, "1");
  assert.deepEqual(out.localComponents, []);
});

test("OH wizard defaults: married filing jointly with 2 dependents claims 4 exemptions", () => {
  const facts = { periodWagesCents: 400000, payPeriodsPerYear: 26, filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 0 };
  const out = compute(august2026.params, facts);
  assert.equal(out.detail.exemptions, "4");
  assert.equal(out.withholdingCents, 10290);
});

test("OH wizard defaults: head of household and married filing separately claim 1 exemption plus dependents", () => {
  const base = { periodWagesCents: 300000, payPeriodsPerYear: 24, age65OrBlindCount: 0 };
  const head = compute(august2026.params, { ...base, filingStatus: "headOfHousehold", dependents: 0 });
  assert.equal(head.detail.exemptions, "1");
  assert.equal(head.withholdingCents, 7380);
  const separate = compute(august2026.params, { ...base, filingStatus: "marriedSeparate", dependents: 3 });
  assert.equal(separate.detail.exemptions, "4");
  // TW = 72,000 - 2,600 = 69,400: (43,350 x 0.0299 + 416.80) / 24 = 1,712.965 / 24 = 71.37
  assert.equal(separate.withholdingCents, 7137);
});

test("OH wizard defaults: age 65 / blind count does not change withholding (Form IT 4 has no such exemption)", () => {
  const base = { periodWagesCents: 100000, payPeriodsPerYear: 52, filingStatus: "single", dependents: 0 };
  const none = compute(august2026.params, { ...base, age65OrBlindCount: 0 });
  const two = compute(august2026.params, { ...base, age65OrBlindCount: 2 });
  assert.equal(two.withholdingCents, none.withholdingCents);
  assert.ok(two.assumptions.some((line) => line.includes("age-65")));
});

test("OH: zero wages, exemptions larger than wages, exempt employee and additional withholding", () => {
  assert.equal(withhold(august2026, 0, 52, 1).withholdingCents, 0);
  assert.equal(withhold(august2026, 10, 52, 3).withholdingCents, 0);
  const exempt = compute(august2026.params, {
    periodWagesCents: 250000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0,
    age65OrBlindCount: 0, certificate: { exempt: true },
  });
  assert.equal(exempt.withholdingCents, 0);
  const extra = compute(august2026.params, {
    periodWagesCents: 100000, payPeriodsPerYear: 52, filingStatus: "single", dependents: 0,
    age65OrBlindCount: 0, certificate: { exemptions: 1, additionalWithholdingCents: 1500 },
  });
  assert.equal(extra.withholdingCents, 2256 + 1500);
});

test("OH: a $65,000 salary withholds the same annual amount at every pay frequency (within rounding)", () => {
  // TW = 65,000 - 650 = 64,350: 38,300 x 0.0299 + 416.80 = 1,561.97 a year.
  for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
    const out = compute(august2026.params, {
      periodWagesCents: Math.round(6500000 / periods), payPeriodsPerYear: periods,
      filingStatus: "single", dependents: 0, age65OrBlindCount: 0,
    });
    assert.ok(Math.abs(out.withholdingCents * periods - 156197) <= periods, `periods ${periods}`);
  }
});
