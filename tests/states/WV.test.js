"use strict";

// West Virginia withholding tests.
//
// Official anchors (all read 2026-11-29):
//   * Form WV IT-100.2A "Tables for Percentage Method of Withholding" (March 2026):
//     Tables 1-6 for TWO EARNER/TWO OR MORE JOBS and OPTIONAL ONE EARNER/ONE JOB.
//   * Form WV IT-100.2B "Employer's Withholding Tax Tables" (March 2026): wage-bracket
//     tables. Verified against every row used here: each bracket shows the percentage-
//     method amount at the midpoint of the wage range, in whole dollars.
//   * W. Va. Code 11-21-4i (2025 rates) and 11-21-4j (2026 rates).
//   * USDA NFC bulletins NFC-25-1739898749 and NFC-26-1786455448 (annual tables).

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/WV/formula");
const packs = require("../../services/tax-engine/states/WV/2026");

const [early2026, march2026] = packs;

function withholding(params, wageDollars, payPeriodsPerYear, exemptions, oneEarnerOneJob, extra = {}) {
  return compute(params, {
    periodWagesCents: Math.round(wageDollars * 100),
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { exemptions, oneEarnerOneJob, ...extra },
  }).withholdingCents;
}

function nearestDollar(cents) {
  return Math.floor((cents + 50) / 100);
}

// ---------------------------------------------------------------------------
// Rule pack structure: mid-year change
// ---------------------------------------------------------------------------

test("WV 2026: two packs, effective 2026-01-01 (2025 tables carried forward) and 2026-04-01 (IT-100.2A March 2026)", () => {
  assert.equal(packs.length, 2);
  assert.equal(early2026.effectiveFrom, "2026-01-01");
  assert.equal(early2026.status, "carried-forward");
  assert.equal(march2026.effectiveFrom, "2026-04-01");
  assert.equal(march2026.status, "official");
  for (const pack of packs) {
    assert.equal(pack.stateCode, "WV");
    assert.equal(pack.taxYear, 2026);
    assert.equal(pack.params.exemptionAnnual, 2000);
  }
});

// ---------------------------------------------------------------------------
// IT-100.2A (March 2026), Table 5 Annual: every row of both tables
// ---------------------------------------------------------------------------

test("WV 2026-04: IT-100.2A Table 5 (Annual), Optional One Earner/One Job: bracket amounts $211.00 / $632.50 / $1,106.50 / $1,950.50 (= W. Va. Code 11-21-4j(a))", () => {
  const p = march2026.params;
  // Zero exemptions so taxable wage = gross wage.
  assert.equal(withholding(p, 10000, 1, 0, true), 21100);
  assert.equal(withholding(p, 25000, 1, 0, true), 63250);
  assert.equal(withholding(p, 40000, 1, 0, true), 110650);
  assert.equal(withholding(p, 60000, 1, 0, true), 195050);
  // $1,950.50 + 4.58% of excess over $60,000
  assert.equal(withholding(p, 100000, 1, 0, true), 378250);
  // One exemption: $2,000.00 for each exemption claimed. 52,000 - 2,000 = 50,000:
  // 1,106.50 + 4.22% x 10,000 = 1,528.50
  assert.equal(withholding(p, 52000, 1, 1, true), 152850);
});

test("WV 2026-04: IT-100.2A Table 5 (Annual), Two Earner/Two or More Jobs: bracket amounts $158.25 / $474.38 / $829.88 / $1,462.88", () => {
  const p = march2026.params;
  assert.equal(withholding(p, 7500, 1, 0, false), 15825);
  // Amounts on a boundary belong to the lower row ("over ... but not over"):
  // 158.25 + 2.81% x 11,250 = 474.375 -> 474.38 (the printed amount of the next row).
  assert.equal(withholding(p, 18750, 1, 0, false), 47438);
  assert.equal(withholding(p, 30000, 1, 0, false), 82988);
  assert.equal(withholding(p, 45000, 1, 0, false), 146288);
  // 1,462.88 + 4.58% x 5,000 = 1,691.88 (NFC-26-1786455448 gives the same table)
  assert.equal(withholding(p, 52000, 1, 1, false), 169188);
});

// ---------------------------------------------------------------------------
// IT-100.2A (March 2026): printed per-period tables
// ---------------------------------------------------------------------------

test("WV 2026-04: IT-100.2A Table 2 (Biweekly) rows as printed, both tables, exemption $76.92", () => {
  const p = march2026.params;
  // Two Earner: over 1,731 -> 56.27 + 4.58% of excess. $2,000, 1 exemption: taxable 1,923.08
  // 56.27 + 4.58% x 192.08 = 65.067 -> 65.07
  assert.equal(withholding(p, 2000, 26, 1, false), 6507);
  // Two Earner: over 722 not over 1,154 -> 18.25 + 3.16%. $1,000, 0 exemptions: 18.25 + 8.7848 = 27.03
  assert.equal(withholding(p, 1000, 26, 0, false), 2703);
  // Two Earner: first row, 2.11%. $250, 0 exemptions: 5.275 -> 5.28
  assert.equal(withholding(p, 250, 26, 0, false), 528);
  // One Earner: over 1,538 not over 2,308 -> 42.54 + 4.22%. $2,000, 1 exemption: 42.54 + 16.250376 = 58.79
  assert.equal(withholding(p, 2000, 26, 1, true), 5879);
  // One Earner: over 2,308 -> 75.03 + 4.58%. $4,000, 2 exemptions: taxable 3,846.16; 75.03 + 70.449728 = 145.48
  assert.equal(withholding(p, 4000, 26, 2, true), 14548);
});

test("WV 2026-04: IT-100.2A Table 1 (Weekly), Table 3 (Semimonthly), Table 4 (Monthly), Table 6 (Daily) rows as printed", () => {
  const p = march2026.params;
  // Weekly, Two Earner, over 361 not over 577: 9.13 + 3.16% x (500 - 361) = 13.5224
  assert.equal(withholding(p, 500, 52, 0, false), 1352);
  // Weekly, One Earner, over 769 not over 1,154, 1 exemption ($38.46): taxable 961.54; 21.27 + 4.22% x 192.54 = 29.395
  assert.equal(withholding(p, 1000, 52, 1, true), 2940);
  // Semimonthly, Two Earner, over 1,875, 2 exemptions ($83.33): taxable 2,333.34; 60.95 + 4.58% x 458.34 = 81.942
  assert.equal(withholding(p, 2500, 24, 2, false), 8194);
  // Semimonthly, One Earner, over 1,042 not over 1,667, 0 exemptions: 26.36 + 3.16% x 458 = 40.8328
  assert.equal(withholding(p, 1500, 24, 0, true), 4083);
  // Monthly, Two Earner, over 2,500 not over 3,750, 1 exemption ($166.67): taxable 2,833.33; 69.15 + 4.22% x 333.33 = 83.2165
  assert.equal(withholding(p, 3000, 12, 1, false), 8322);
  // Monthly, One Earner, over 5,000, 3 exemptions: taxable 5,499.99; 162.55 + 4.58% x 499.99 = 185.4495
  assert.equal(withholding(p, 6000, 12, 3, true), 18545);
  // Daily, Two Earner, over 173, 1 exemption ($7.66): taxable 192.34; 5.61 + 4.58% x 19.34 = 6.4958
  assert.equal(withholding(p, 200, 260, 1, false), 650);
  // Daily, One Earner, over 96 not over 153, 0 exemptions: 2.43 + 3.16% x 24 = 3.1884
  assert.equal(withholding(p, 120, 260, 0, true), 319);
});

// ---------------------------------------------------------------------------
// IT-100.2B (March 2026) wage-bracket tables: whole dollars at the bracket midpoint
// ---------------------------------------------------------------------------

test("WV 2026-04: IT-100.2B Bi-Weekly Two Earner/Two or More Jobs, rows 600-620, 1000-1020, 1920-2020 (0-3 allowances)", () => {
  const p = march2026.params;
  const rows = [
    [610, [15, 13, 11, 9]],
    [1010, [27, 25, 22, 20]],
    [1970, [67, 64, 60, 57]],
  ];
  for (const [midpoint, expected] of rows) {
    expected.forEach((dollars, exemptions) => {
      assert.equal(
        nearestDollar(withholding(p, midpoint, 26, exemptions, false)),
        dollars,
        `bi-weekly two earner $${midpoint}, ${exemptions} allowances`
      );
    });
  }
});

test("WV 2026-04: IT-100.2B Bi-Weekly One Earner/One Job, rows 600-620, 1000-1020, 1920-2020 (0-3 allowances)", () => {
  const p = march2026.params;
  const rows = [
    [610, [14, 12, 10, 8]],
    [1010, [26, 24, 21, 19]],
    [1970, [61, 58, 54, 51]],
  ];
  for (const [midpoint, expected] of rows) {
    expected.forEach((dollars, exemptions) => {
      assert.equal(
        nearestDollar(withholding(p, midpoint, 26, exemptions, true)),
        dollars,
        `bi-weekly one earner $${midpoint}, ${exemptions} allowances`
      );
    });
  }
});

test("WV 2026-04: IT-100.2B Weekly Two Earner/Two or More Jobs, row 800-900 (0-2 allowances)", () => {
  const p = march2026.params;
  [27, 26, 24].forEach((dollars, exemptions) => {
    assert.equal(nearestDollar(withholding(p, 850, 52, exemptions, false)), dollars);
  });
});

// ---------------------------------------------------------------------------
// Payroll periods IT-100.2A does not print: annual table on annualized wages
// ---------------------------------------------------------------------------

test("WV 2026-04: quarterly and semiannual wages use the annual table on annualized wages", () => {
  const p = march2026.params;
  // Quarterly $15,000, 1 exemption, One Earner: 60,000 - 2,000 = 58,000;
  // 1,106.50 + 4.22% x 18,000 = 1,866.10; / 4 = 466.525 -> 466.53
  assert.equal(withholding(p, 15000, 4, 1, true), 46653);
  // Semiannual $30,000, same annual tax / 2 = 933.05
  assert.equal(withholding(p, 30000, 2, 1, true), 93305);
  // Quarterly $15,000, 1 exemption, Two Earner: 1,462.88 + 4.58% x 13,000 = 2,058.28; / 4 = 514.57
  assert.equal(withholding(p, 15000, 4, 1, false), 51457);
});

test("WV 2026: all eight pay frequencies return a result in both packs; zero wages withhold zero", () => {
  for (const pack of packs) {
    for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
      const out = compute(pack.params, {
        periodWagesCents: Math.round(6000000 / periods), // a $60,000 salary
        payPeriodsPerYear: periods,
        filingStatus: "single",
        dependents: 0,
        age65OrBlindCount: 0,
      });
      assert.ok(Number.isSafeInteger(out.withholdingCents) && out.withholdingCents > 0);
      const zero = compute(pack.params, {
        periodWagesCents: 0,
        payPeriodsPerYear: periods,
        filingStatus: "single",
        dependents: 0,
        age65OrBlindCount: 0,
      });
      assert.equal(zero.withholdingCents, 0);
    }
  }
});

// ---------------------------------------------------------------------------
// Pack in force January 1 - March 31, 2026 (2025 rates)
// ---------------------------------------------------------------------------

test("WV 2026-01: One Earner/One Job annual table = W. Va. Code 11-21-4i(a): $222 / $666 / $1,165.50 / $2,053.50, top rate 4.82%", () => {
  const p = early2026.params;
  assert.equal(withholding(p, 10000, 1, 0, true), 22200);
  assert.equal(withholding(p, 25000, 1, 0, true), 66600);
  assert.equal(withholding(p, 40000, 1, 0, true), 116550);
  assert.equal(withholding(p, 60000, 1, 0, true), 205350);
  // 2,053.50 + 4.82% x 40,000 = 3,981.50
  assert.equal(withholding(p, 100000, 1, 0, true), 398150);
});

test("WV 2026-01: Two Earner/Two or More Jobs annual table (NFC-25-1739898749): $166.50 / $499.50 / $874.13 / $1,540.13", () => {
  const p = early2026.params;
  assert.equal(withholding(p, 7500, 1, 0, false), 16650);
  assert.equal(withholding(p, 18750, 1, 0, false), 49950);
  // 499.50 + 3.33% x 11,250 = 874.125 -> 874.13
  assert.equal(withholding(p, 30000, 1, 0, false), 87413);
  // 874.13 + 4.44% x 15,000 = 1,540.13
  assert.equal(withholding(p, 45000, 1, 0, false), 154013);
});

test("WV 2026-01: biweekly wages are annualized (no printed per-period table carried); the April tables withhold about 5% less", () => {
  // Biweekly $2,000, 1 exemption, Two Earner: 52,000 - 2,000 = 50,000;
  // 1,540.13 + 4.82% x 5,000 = 1,781.13; / 26 = 68.505 -> 68.51
  assert.equal(withholding(early2026.params, 2000, 26, 1, false), 6851);
  assert.equal(withholding(march2026.params, 2000, 26, 1, false), 6507);
  // One Earner: 1,165.50 + 4.44% x 10,000 = 1,609.50; / 26 = 61.90
  assert.equal(withholding(early2026.params, 2000, 26, 1, true), 6190);
  assert.equal(withholding(march2026.params, 2000, 26, 1, true), 5879);
});

// ---------------------------------------------------------------------------
// Default mapping from wizard facts only (no certificate)
// ---------------------------------------------------------------------------

test("WV default mapping: single, no dependents -> 1 exemption, Optional One Earner/One Job (biweekly $2,000)", () => {
  const out = compute(march2026.params, {
    periodWagesCents: 200000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(out.detail.exemptions, "1");
  assert.equal(out.detail.table, "Optional One Earner/One Job");
  assert.equal(out.withholdingCents, 5879);
  assert.ok(out.assumptions.some((line) => line.includes("line 5")));
});

test("WV default mapping: married filing jointly, 2 dependents -> 4 exemptions, Optional One Earner/One Job (semimonthly $3,000)", () => {
  const out = compute(march2026.params, {
    periodWagesCents: 300000,
    payPeriodsPerYear: 24,
    filingStatus: "marriedJoint",
    dependents: 2,
    age65OrBlindCount: 0,
  });
  // Taxable 3,000 - 4 x 83.33 = 2,666.68; over 2,500: 81.26 + 4.58% x 166.68 = 88.8939
  assert.equal(out.detail.exemptions, "4");
  assert.equal(out.detail.taxableWage, "2666.68");
  assert.equal(out.withholdingCents, 8889);
});

test("WV default mapping: married filing separately -> 1 exemption, Two Earner/Two or More Jobs (weekly $900)", () => {
  const out = compute(march2026.params, {
    periodWagesCents: 90000,
    payPeriodsPerYear: 52,
    filingStatus: "marriedSeparate",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  // Taxable 900 - 38.46 = 861.54; over 577 not over 866: 15.95 + 4.22% x 284.54 = 27.9576
  assert.equal(out.detail.table, "Two Earner/Two or More Jobs");
  assert.equal(out.withholdingCents, 2796);
});

test("WV default mapping: head of household, 1 dependent, age-65/blind count ignored -> 2 exemptions, One Earner (monthly $4,000)", () => {
  const base = {
    periodWagesCents: 400000,
    payPeriodsPerYear: 12,
    filingStatus: "headOfHousehold",
    dependents: 1,
  };
  const out = compute(march2026.params, { ...base, age65OrBlindCount: 0 });
  // Taxable 4,000 - 2 x 166.67 = 3,666.66; over 3,333 not over 5,000: 92.20 + 4.22% x 333.66 = 106.2805
  assert.equal(out.detail.exemptions, "2");
  assert.equal(out.withholdingCents, 10628);
  const withAge = compute(march2026.params, { ...base, age65OrBlindCount: 2 });
  assert.equal(withAge.withholdingCents, 10628);
  assert.ok(withAge.assumptions.some((line) => line.includes("age 65")));
  assert.deepEqual(
    defaultCertificate(march2026.params, { filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 2 }),
    { exemptions: 2, oneEarnerOneJob: true, additionalWithholdingCents: 0, exempt: false }
  );
});

test("WV certificate options: line 5 unchecked uses the Two Earner table; line 6 additional withholding; exempt", () => {
  const p = march2026.params;
  const input = {
    periodWagesCents: 200000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  };
  const unchecked = compute(p, { ...input, certificate: { oneEarnerOneJob: false } });
  assert.equal(unchecked.detail.table, "Two Earner/Two or More Jobs");
  assert.equal(unchecked.withholdingCents, 6507);
  const additional = compute(p, { ...input, certificate: { additionalWithholdingCents: 1000 } });
  assert.equal(additional.withholdingCents, 5879 + 1000);
  const exempt = compute(p, { ...input, certificate: { exempt: true } });
  assert.equal(exempt.withholdingCents, 0);
});
