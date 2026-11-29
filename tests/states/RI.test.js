"use strict";

// Rhode Island withholding tests.
//
// Official anchors: Rhode Island Division of Taxation, "2026 Rhode Island Employer's
// Income Tax Withholding Tables" (updated as of 11/04/2025):
//  * p. 9 worked example of the percentage method ($2,195.00 weekly, 1 exemption -> $87.57);
//  * wage-bracket tables, pp. 11-18 (weekly, biweekly, monthly rows, allowances 0-10).
//    Each printed amount is the percentage-method tax at the midpoint of the wage row,
//    to the cent, so the assertions run the formula at the midpoint and expect equality.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/RI/formula");
const pack = require("../../services/tax-engine/states/RI/2026");
const { D } = require("../../services/tax-engine/states/_lib");

function withAllowances(periodWagesCents, payPeriodsPerYear, allowances, extraCertificate = {}) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { allowances, ...extraCertificate },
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

// ---------------------------------------------------------------- official worked example

test("RI 2026: booklet p. 9 example - $2,195.00 weekly, 1 exemption -> $87.57", () => {
  // $2,195.00 - $19.23 = $2,175.77; $59.18 + 4.75% x $597.77 ($28.39) = $87.57
  const out = withAllowances(219500, 52, 1);
  assert.equal(out.detail.wagesSubjectToWithholding, "2175.77");
  assert.equal(out.withholdingCents, 8757);
});

// ---------------------------------------------------------------- wage-bracket tables

const TABLE_ROWS = [
  // [table, pay periods, at least, but less than, printed amounts in cents for 0..10 allowances]
  ["weekly", 52, 300, 310, [1144, 1072, 1000, 927, 855, 783, 711, 639, 567, 495, 423]],
  ["weekly", 52, 600, 610, [2269, 2197, 2125, 2052, 1980, 1908, 1836, 1764, 1692, 1620, 1548]],
  ["weekly", 52, 1000, 1010, [3769, 3697, 3625, 3552, 3480, 3408, 3336, 3264, 3192, 3120, 3048]],
  ["weekly (last row)", 52, 1190, 1200, [4481, 4409, 4337, 4265, 4193, 4121, 4049, 3976, 3904, 3832, 3760]],
  ["biweekly", 26, 1000, 1020, [3788, 3643, 3499, 3355, 3211, 3066, 2922, 2778, 2634, 2489, 2345]],
  ["biweekly", 26, 2000, 2020, [7538, 7393, 7249, 7105, 6961, 6816, 6672, 6528, 6384, 6239, 6095]],
  ["monthly", 12, 2720, 2760, [10275, 9963, 9650, 9338, 9025, 8713, 8400, 8088, 7775, 7463, 7150]],
];

for (const [table, periods, atLeast, lessThan, amounts] of TABLE_ROWS) {
  test(`RI 2026: booklet ${table} wage-bracket table row $${atLeast}-$${lessThan}, allowances 0-10`, () => {
    const midpointCents = ((atLeast + lessThan) * 100) / 2;
    amounts.forEach((cents, allowances) => {
      assert.equal(
        withAllowances(midpointCents, periods, allowances).withholdingCents,
        cents,
        `${allowances} allowance(s)`
      );
    });
  });
}

// ---------------------------------------------------------------- percentage method by hand
// The wage-bracket tables stop at $1,200 weekly / $2,400 biweekly, so the higher brackets
// and the exemption phase-out are worked by hand from booklet Tables 1-8 (p. 10).

test("RI 2026: Table 7 annual by hand - $99,050 a year, 1 exemption -> $3,836.88", () => {
  // $99,050 - $1,000 = $98,050; $3,076.88 + 4.75% x $16,000 = $3,836.88
  assert.equal(withAllowances(9905000, 1, 1).withholdingCents, 383688);
});

test("RI 2026: Table 1 weekly by hand - top bracket and exemption phase-out over $5,592.31", () => {
  // $6,000 is more than $5,592.31: exemption $0; $154.56 + 5.99% x $2,414 = $299.1586 -> $299.16
  const high = withAllowances(600000, 52, 2);
  assert.equal(high.detail.exemptionPhasedOut, "true");
  assert.equal(high.withholdingCents, 29916);
  // Exactly $5,592.31 is not "more than": 2 x $19.23 = $38.46 still applies.
  // $5,553.85 -> $154.56 + 5.99% x $1,967.85 = $272.4342 -> $272.43
  const atBound = withAllowances(559231, 52, 2);
  assert.equal(atBound.detail.exemptionPhasedOut, "false");
  assert.equal(atBound.withholdingCents, 27243);
  // One cent more: $154.56 + 5.99% x $2,006.32 = $274.7386 -> $274.74
  assert.equal(withAllowances(559232, 52, 2).withholdingCents, 27474);
});

test("RI 2026: Tables 3, 4, 5, 6 and 8 by hand", () => {
  // Semimonthly $4,000, 2 exemptions: $3,916.66 -> $128.21 + 4.75% x $497.66 = $151.8489 -> $151.85
  assert.equal(withAllowances(400000, 24, 2).withholdingCents, 15185);
  // Monthly $5,000, 1 exemption: $4,916.67 x 3.75% = $184.3751 -> $184.38
  assert.equal(withAllowances(500000, 12, 1).withholdingCents, 18438);
  // Quarterly $25,000, 1 exemption: $24,750 -> $769.24 + 4.75% x $4,237 = $970.4975 -> $970.50
  assert.equal(withAllowances(2500000, 4, 1).withholdingCents, 97050);
  // Semiannual $100,000, 0 exemptions: $4,017.94 + 5.99% x $6,775 = $4,423.7625 -> $4,423.76
  assert.equal(withAllowances(10000000, 2, 0).withholdingCents, 442376);
  // Daily $400, 1 exemption: $396.15 -> $11.83 + 4.75% x $80.57 = $15.6571 -> $15.66
  assert.equal(withAllowances(40000, 260, 1).withholdingCents, 1566);
});

test("RI 2026: every per-period table equals the annual table divided by the pay periods", () => {
  // Annual table (Table 7): $82,050 and $186,450 bounds, $1,000 exemption, $290,800 phase-out.
  const { periods, annualExemption, annualExemptionZeroOver } = pack.params;
  const annual = periods[1];
  for (const [key, period] of Object.entries(periods)) {
    const n = Number(key);
    const places = n === 260 ? 2 : 0; // daily bounds are printed to the cent, others to the dollar
    const perPeriod = (value, decimals) => D(value).div(n).round(decimals).toString();
    assert.equal(D(period.table[1].over).toString(), perPeriod(annual.table[1].over, places), `${period.name} first bound`);
    assert.equal(D(period.table[2].over).toString(), perPeriod(annual.table[2].over, places), `${period.name} second bound`);
    assert.equal(D(period.exemption).toString(), perPeriod(annualExemption, 2), `${period.name} exemption`);
    assert.equal(D(period.exemptionZeroOver).toString(), perPeriod(annualExemptionZeroOver, 2), `${period.name} phase-out`);
    assert.deepEqual(period.table.map((row) => row.rate), [0.0375, 0.0475, 0.0599]);
    // Printed base amounts follow from the printed bounds and rates, to the cent.
    const base1 = D(period.table[1].over).times(0.0375).round(2);
    const base2 = D(period.table[1].base)
      .plus(D(period.table[2].over).minus(period.table[1].over).times(0.0475))
      .round(2);
    assert.equal(D(period.table[1].base).toString(), base1.toString(), `${period.name} first base`);
    assert.equal(D(period.table[2].base).toString(), base2.toString(), `${period.name} second base`);
  }
});

test("RI 2026: Form RI W-4 line 2 additional withholding and line 3 exempt", () => {
  assert.equal(withAllowances(219500, 52, 1, { additionalWithholdingCents: 1500 }).withholdingCents, 8757 + 1500);
  assert.equal(withAllowances(219500, 52, 1, { exempt: true }).withholdingCents, 0);
});

// ---------------------------------------------------------------- wizard defaults

test("RI 2026 wizard: single -> 1 allowance (weekly table row $1,000-$1,010, column 1)", () => {
  assert.equal(defaultCertificate(pack.params, { filingStatus: "single", dependents: 0 }).allowances, 1);
  assert.equal(wizard(100500, 52, "single").withholdingCents, 3697);
});

test("RI 2026 wizard: married filing jointly -> 2 allowances (column 2)", () => {
  assert.equal(defaultCertificate(pack.params, { filingStatus: "marriedJoint", dependents: 0 }).allowances, 2);
  assert.equal(wizard(100500, 52, "marriedJoint").withholdingCents, 3625);
});

test("RI 2026 wizard: married filing separately -> 1 allowance (column 1)", () => {
  assert.equal(wizard(100500, 52, "marriedSeparate").withholdingCents, 3697);
});

test("RI 2026 wizard: head of household with 2 dependents -> 3 allowances (column 3)", () => {
  assert.equal(defaultCertificate(pack.params, { filingStatus: "headOfHousehold", dependents: 2 }).allowances, 3);
  assert.equal(wizard(100500, 52, "headOfHousehold", { dependents: 2 }).withholdingCents, 3552);
});

test("RI 2026 wizard: allowances stop at 10 (Form RI W-4 line 1E); age 65 / blind is not on the form", () => {
  assert.equal(defaultCertificate(pack.params, { filingStatus: "marriedJoint", dependents: 12 }).allowances, 10);
  assert.equal(wizard(100500, 52, "marriedJoint", { dependents: 12 }).withholdingCents, 3048);
  // A certificate value above 10 is also limited to 10 (weekly row $1,000-$1,010, column 10).
  assert.equal(withAllowances(100500, 52, 14).withholdingCents, 3048);
  assert.equal(
    wizard(100500, 52, "single", { age65OrBlindCount: 2 }).withholdingCents,
    wizard(100500, 52, "single").withholdingCents
  );
});

test("RI 2026 wizard: zero wages withhold zero for every status and frequency", () => {
  for (const filingStatus of ["single", "marriedJoint", "marriedSeparate", "headOfHousehold"]) {
    for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
      assert.equal(wizard(0, periods, filingStatus).withholdingCents, 0);
    }
  }
});
