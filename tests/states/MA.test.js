"use strict";

// Massachusetts withholding tests.
//
// Official anchors: DOR Circular M, "Income Tax Withholding Tables at 5.0% Effective
// January 1, 2026" (Rev. 12/25):
//  * wage-bracket tables, pp. 2-9 (weekly, biweekly, monthly rows);
//  * p. 13 worked example for the 4% surtax ($350,000 bonus -> $24,854);
//  * p. 12 percentage method (steps 1-7, exemption factors, minimum wage amounts).
//
// How the wage-bracket tables relate to the p. 12 percentage method:
//  * Each printed amount is the tax at the midpoint of the wage row.
//  * The tables build in the Step 1 FICA/Medicare deduction as 7.65% of the midpoint,
//    limited to $2,000 spread evenly over the year ($38.46 weekly, $76.92 biweekly,
//    $166.67 monthly). The tests pass that amount as `retirementDeductionCents`.
//  * The tables use the annual exemption divided by the pay periods ($4,400 / 52 = $84.62)
//    while the percentage method prints whole-dollar period factors ($85; $19 x n + $66).
//    Column "0" therefore matches to the cent; other columns differ by a few cents, and
//    those assertions use a stated tolerance.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/MA/formula");
const pack = require("../../services/tax-engine/states/MA/2026");

function withCertificate(periodWagesCents, payPeriodsPerYear, certificate, extra = {}) {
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

function wizard(periodWagesCents, payPeriodsPerYear, filingStatus, extra = {}) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus,
    dependents: 0,
    age65OrBlindCount: 0,
    ...extra,
  });
}

function assertWithin(actualCents, expectedCents, toleranceCents, message) {
  assert.ok(
    Math.abs(actualCents - expectedCents) <= toleranceCents,
    `${message}: got ${actualCents}, expected ${expectedCents} +/- ${toleranceCents}`
  );
}

// FICA/Medicare amounts built into the Circular M wage-bracket tables (cents).
const WEEKLY_FICA_CAP = 3846; // $2,000 / 52
const BIWEEKLY_FICA_CAP = 7692; // $2,000 / 26
const MONTHLY_FICA_CAP = 16667; // $2,000 / 12

// ---------------------------------------------------------------- wage-bracket tables, column "0"

test("MA 2026: Circular M weekly table row $200-$210, 0 exemptions -> $9.47", () => {
  // Midpoint $205.00; FICA/Medicare 7.65% = $15.68 (below the $38.46 weekly limit).
  assert.equal(withCertificate(20500, 52, { exemptions: 0, retirementDeductionCents: 1568 }).withholdingCents, 947);
});

test("MA 2026: Circular M weekly table row $500-$510, 0 exemptions -> $23.33", () => {
  assert.equal(
    withCertificate(50500, 52, { exemptions: 0, retirementDeductionCents: WEEKLY_FICA_CAP }).withholdingCents,
    2333
  );
});

test("MA 2026: Circular M weekly table row $1,000-$1,010, 0 exemptions -> $48.33", () => {
  assert.equal(
    withCertificate(100500, 52, { exemptions: 0, retirementDeductionCents: WEEKLY_FICA_CAP }).withholdingCents,
    4833
  );
});

test("MA 2026: Circular M weekly table last row $1,160-$1,170, 0 exemptions -> $56.33", () => {
  assert.equal(
    withCertificate(116500, 52, { exemptions: 0, retirementDeductionCents: WEEKLY_FICA_CAP }).withholdingCents,
    5633
  );
});

test("MA 2026: Circular M biweekly table rows $1,000-$1,020 and $2,000-$2,020, 0 exemptions -> $46.65, $96.65", () => {
  assert.equal(
    withCertificate(101000, 26, { exemptions: 0, retirementDeductionCents: BIWEEKLY_FICA_CAP }).withholdingCents,
    4665
  );
  assert.equal(
    withCertificate(201000, 26, { exemptions: 0, retirementDeductionCents: BIWEEKLY_FICA_CAP }).withholdingCents,
    9665
  );
});

test("MA 2026: Circular M monthly table row $3,000-$3,040, 0 exemptions -> $142.67", () => {
  assert.equal(
    withCertificate(302000, 12, { exemptions: 0, retirementDeductionCents: MONTHLY_FICA_CAP }).withholdingCents,
    14267
  );
});

// ---------------------------------------------------------------- wage-bracket tables, exemption columns

test("MA 2026: Circular M weekly table row $500-$510, 1 and 2 exemptions -> $19.10, $18.13 (within 2 cents)", () => {
  // Table: $4,400 / 52 = $84.62 and $5,400 / 52 = $103.85. Percentage method: $85 and $19 x 2 + $66 = $104.
  // 5% of the difference is under 2 cents.
  const one = withCertificate(50500, 52, { exemptions: 1, retirementDeductionCents: WEEKLY_FICA_CAP });
  const two = withCertificate(50500, 52, { exemptions: 2, retirementDeductionCents: WEEKLY_FICA_CAP });
  assertWithin(one.withholdingCents, 1910, 2, "1 exemption");
  assertWithin(two.withholdingCents, 1813, 2, "2 exemptions");
  assert.equal(one.detail.step2ExemptionFactor, "85.00");
  assert.equal(two.detail.step2ExemptionFactor, "104.00");
});

test("MA 2026: Circular M weekly table row $1,000-$1,010, 1 exemption -> $44.10 (within 2 cents)", () => {
  assertWithin(
    withCertificate(100500, 52, { exemptions: 1, retirementDeductionCents: WEEKLY_FICA_CAP }).withholdingCents,
    4410,
    2,
    "1 exemption"
  );
});

test("MA 2026: Circular M biweekly table row $2,000-$2,020, 1 exemption -> $88.19 (within 2 cents)", () => {
  // Table: $4,400 / 26 = $169.23. Percentage method factor: $169.
  assertWithin(
    withCertificate(201000, 26, { exemptions: 1, retirementDeductionCents: BIWEEKLY_FICA_CAP }).withholdingCents,
    8819,
    2,
    "1 exemption"
  );
});

test("MA 2026: Circular M monthly table row $3,000-$3,040, 1 and 2 exemptions -> $124.33, $120.17 (within 2 cents)", () => {
  // Table: $366.67 and $450.00. Percentage method: $367 and $83 x 2 + $284 = $450.
  assertWithin(
    withCertificate(302000, 12, { exemptions: 1, retirementDeductionCents: MONTHLY_FICA_CAP }).withholdingCents,
    12433,
    2,
    "1 exemption"
  );
  assert.equal(
    withCertificate(302000, 12, { exemptions: 2, retirementDeductionCents: MONTHLY_FICA_CAP }).withholdingCents,
    12017
  );
});

test("MA 2026: Circular M table instructions - head of household $2.31 / $4.62 less, blindness $2.12 less per person", () => {
  // Weekly row $500-$510, column 0: $23.33.
  const base = { exemptions: 0, retirementDeductionCents: WEEKLY_FICA_CAP };
  assert.equal(withCertificate(50500, 52, { ...base, headOfHousehold: true }).withholdingCents, 2333 - 231);
  assert.equal(withCertificate(50500, 52, { ...base, blindCount: 1 }).withholdingCents, 2333 - 212);
  assert.equal(withCertificate(50500, 52, { ...base, blindCount: 2 }).withholdingCents, 2333 - 424);
  // Biweekly row $1,000-$1,020, column 0: $46.65; head of household $4.62 less.
  assert.equal(
    withCertificate(101000, 26, {
      exemptions: 0,
      retirementDeductionCents: BIWEEKLY_FICA_CAP,
      headOfHousehold: true,
    }).withholdingCents,
    4665 - 462
  );
});

// ---------------------------------------------------------------- 4% surtax

test("MA 2026: Circular M p. 13 example - $350,000 bonus on a $948,000 salary -> $24,854 (9% over $1,107,750)", () => {
  // Example: $350,000 + $948,000 - $2,000 (FICA) - $4,400 (one exemption) = $1,291,600;
  // 9% x $183,850 + 5% x $166,150 = $24,854. Reproduced as the difference between the
  // annual tax with and without the bonus.
  const certificate = { exemptions: 1, retirementDeductionCents: 200000 };
  const withBonus = withCertificate(129800000, 1, certificate);
  const salaryOnly = withCertificate(94800000, 1, certificate);
  assert.equal(withBonus.detail.step3AnnualTaxable, "1291600.00");
  assert.equal(withBonus.detail.amountOverSurtaxThreshold, "183850.00");
  assert.equal(withBonus.withholdingCents - salaryOnly.withholdingCents, 2485400);
  assert.equal(salaryOnly.withholdingCents, 4708000); // 5% x $941,600
});

test("MA 2026: p. 12 step 4 by hand - $125,000 monthly, 0 exemptions, FICA limit already used", () => {
  // $125,000 x 12 = $1,500,000; 9% x $392,250 + 5% x $1,107,750 = $90,690; / 12 = $7,557.50
  const out = withCertificate(12500000, 12, { exemptions: 0 }, { ytdWagesCents: 12500000 });
  assert.equal(out.detail.step1RetirementDeduction, "0.00");
  assert.equal(out.withholdingCents, 755750);
});

// ---------------------------------------------------------------- p. 12 steps 1-2 and minimum wages

test("MA 2026: p. 12 step 1 by hand - FICA/Medicare deduction stops at $2,000 for the year", () => {
  const certificate = { exemptions: 1 };
  // First pay of the year: $1,000 - (62.00 + 14.50) - 85 = 838.50; 5% = 41.925 -> $41.93
  assert.equal(withCertificate(100000, 52, certificate).withholdingCents, 4193);
  // $26,000 already paid: prior FICA/Medicare $1,989.00, so only $11.00 is left:
  // (1,000 - 11 - 85) x 5% = $45.20
  const partial = withCertificate(100000, 52, certificate, { ytdWagesCents: 2600000 });
  assert.equal(partial.detail.step1RetirementDeduction, "11.00");
  assert.equal(partial.withholdingCents, 4520);
  // Limit reached: (1,000 - 85) x 5% = $45.75
  assert.equal(withCertificate(100000, 52, certificate, { ytdWagesCents: 5000000 }).withholdingCents, 4575);
  // Actual year-to-date deduction supplied by the caller overrides the estimate.
  assert.equal(
    withCertificate(100000, 52, { exemptions: 1, ytdRetirementDeductionCents: 200000 }).withholdingCents,
    4575
  );
});

test("MA 2026: p. 12 exemption factors for every printed payroll period", () => {
  const expected = {
    52: ["85.00", "104.00"],
    26: ["169.00", "207.00"],
    24: ["183.00", "225.00"],
    12: ["367.00", "450.00"],
    260: ["12.00", "15.00"],
    1: ["4400.00", "5400.00"],
  };
  for (const [periods, [one, two]] of Object.entries(expected)) {
    const wagesCents = 100000000; // high enough for every period
    assert.equal(
      withCertificate(wagesCents, Number(periods), { exemptions: 1 }).detail.step2ExemptionFactor,
      one
    );
    assert.equal(
      withCertificate(wagesCents, Number(periods), { exemptions: 2 }).detail.step2ExemptionFactor,
      two
    );
  }
});

test("MA 2026: p. 12 - no withholding below $154 weekly / $667 monthly when 1+ exemptions are claimed", () => {
  assert.equal(withCertificate(15399, 52, { exemptions: 1 }).withholdingCents, 0);
  // $154.00: (154 - 9.55 - 2.23 - 85) x 5% = 2.861 -> $2.86
  assert.equal(withCertificate(15400, 52, { exemptions: 1 }).withholdingCents, 286);
  assert.equal(withCertificate(66699, 12, { exemptions: 1 }).withholdingCents, 0);
  // The minimum does not apply to "0" exemptions: (100 - 7.65) x 5% = 4.6175 -> $4.62
  assert.equal(withCertificate(10000, 52, { exemptions: 0 }).withholdingCents, 462);
});

test("MA 2026: Form M-4 box D (student) and line 5 additional withholding", () => {
  assert.equal(withCertificate(100000, 52, { exemptions: 1, exempt: true }).withholdingCents, 0);
  assert.equal(
    withCertificate(100000, 52, { exemptions: 1, additionalWithholdingCents: 2500 }).withholdingCents,
    4193 + 2500
  );
});

// ---------------------------------------------------------------- wizard defaults

test("MA 2026 wizard: single -> 1 exemption", () => {
  assert.equal(
    defaultCertificate(pack.params, { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 }).exemptions,
    1
  );
  // Weekly $1,000, first pay of the year: see the step 1 test -> $41.93
  assert.equal(wizard(100000, 52, "single").withholdingCents, 4193);
});

test("MA 2026 wizard: married filing jointly claims the spouse as 4 -> 5 exemptions", () => {
  const cert = defaultCertificate(pack.params, { filingStatus: "marriedJoint", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(cert.exemptions, 5);
  // Biweekly $3,000: FICA/Medicare 186.00 + 43.50 = 229.50; factor 38 x 5 + 131 = 321;
  // (3,000 - 229.50 - 321) x 5% = 122.475 -> $122.48
  const out = wizard(300000, 26, "marriedJoint");
  assert.equal(out.detail.step2ExemptionFactor, "321.00");
  assert.equal(out.withholdingCents, 12248);
});

test("MA 2026 wizard: married filing separately -> 1 exemption, same as single", () => {
  assert.equal(
    defaultCertificate(pack.params, { filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 0 }).exemptions,
    1
  );
  assert.equal(wizard(100000, 52, "marriedSeparate").withholdingCents, wizard(100000, 52, "single").withholdingCents);
});

test("MA 2026 wizard: head of household with 2 dependents -> 3 exemptions and box A", () => {
  const cert = defaultCertificate(pack.params, { filingStatus: "headOfHousehold", dependents: 2, age65OrBlindCount: 0 });
  assert.equal(cert.exemptions, 3);
  assert.equal(cert.headOfHousehold, true);
  // Monthly $5,000: FICA/Medicare 310.00 + 72.50 = 382.50; factor 83 x 3 + 284 = 533;
  // (5,000 - 382.50 - 533) x 5% = 204.225; less $10.00 = 194.225 -> $194.23
  assert.equal(wizard(500000, 12, "headOfHousehold", { dependents: 2 }).withholdingCents, 19423);
});

test("MA 2026 wizard: age 65 / blind count -> age-65 exemptions first, then blindness", () => {
  const single1 = defaultCertificate(pack.params, { filingStatus: "single", dependents: 0, age65OrBlindCount: 1 });
  assert.deepEqual([single1.exemptions, single1.blindCount], [2, 0]);
  const single2 = defaultCertificate(pack.params, { filingStatus: "single", dependents: 0, age65OrBlindCount: 2 });
  assert.deepEqual([single2.exemptions, single2.blindCount], [2, 1]);
  const joint2 = defaultCertificate(pack.params, { filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 2 });
  assert.deepEqual([joint2.exemptions, joint2.blindCount], [9, 0]); // (1+1) + (4+1) + 2
  const joint4 = defaultCertificate(pack.params, { filingStatus: "marriedJoint", dependents: 0, age65OrBlindCount: 4 });
  assert.deepEqual([joint4.exemptions, joint4.blindCount], [7, 2]);
});

test("MA 2026 wizard: zero wages withhold zero; more dependents never raise withholding", () => {
  for (const filingStatus of ["single", "marriedJoint", "marriedSeparate", "headOfHousehold"]) {
    for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
      assert.equal(wizard(0, periods, filingStatus).withholdingCents, 0);
      const wagesCents = Math.round(40000000 / periods); // about $400,000 a year
      const none = wizard(wagesCents, periods, filingStatus).withholdingCents;
      const three = wizard(wagesCents, periods, filingStatus, { dependents: 3 }).withholdingCents;
      assert.ok(three <= none, `${filingStatus}/${periods}`);
    }
  }
});
