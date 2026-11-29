"use strict";

// Arizona income tax withholding - percentage of gross taxable wages elected on Form A-4.
//
// Official sources for the expected values:
//   * Arizona Form A-4 (2026), ADOR 10121 (25): box 1 percentages 0.5%, 1.0%, 1.5%, 2.0%,
//     2.5%, 3.0%, 3.5%; box 2 zero withholding; 2.0% when the form is not completed.
//   * Arizona Department of Revenue "Withholding Calculations" worksheet: its worked example
//     (lines 1-12) is the only official example with dollar amounts.
// Arizona publishes no wage bracket tables: the percentage on the form is the whole formula,
// so the other assertions apply each official percentage to wages.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/AZ/formula");
const pack = require("../../services/tax-engine/states/AZ/2026");

function withhold(periodWagesCents, payPeriodsPerYear, certificate, filingStatus = "single") {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus,
    dependents: 0,
    age65OrBlindCount: 0,
    ...(certificate ? { certificate } : {}),
  });
}

test("AZ 2026: Form A-4 box 1 lists exactly seven percentages and the default is 2.0%", () => {
  assert.deepEqual(pack.params.electionRates, [0.005, 0.01, 0.015, 0.02, 0.025, 0.03, 0.035]);
  assert.equal(pack.params.defaultRate, 0.02);
  assert.ok(pack.params.electionRates.includes(pack.params.defaultRate));
});

test("AZ 2026: ADOR withholding worksheet example, line 11 - $2,000 per paycheck (26 a year) x 2.5% = $50.00", () => {
  const out = withhold(200000, 26, { withholdingRate: 0.025 });
  assert.equal(out.detail.withholdingPercentage, "2.5%");
  assert.equal(out.withholdingCents, 5000);
});

test("AZ 2026: ADOR withholding worksheet example, line 12 - 2.5% plus $4.55 additional = $54.55 per paycheck", () => {
  const out = withhold(200000, 26, { withholdingRate: 0.025, additionalWithholdingCents: 455 });
  assert.equal(out.detail.taxBeforeAdditional, "50.00");
  assert.equal(out.detail.additionalWithholding, "4.55");
  assert.equal(out.withholdingCents, 5455);
});

test("AZ 2026: each Form A-4 percentage applied to $2,000 of gross taxable wages", () => {
  const expected = [
    [0.005, 1000],
    [0.01, 2000],
    [0.015, 3000],
    [0.02, 4000],
    [0.025, 5000],
    [0.03, 6000],
    [0.035, 7000],
  ];
  for (const [withholdingRate, cents] of expected) {
    assert.equal(withhold(200000, 26, { withholdingRate }).withholdingCents, cents, `rate ${withholdingRate}`);
  }
});

test("AZ 2026: low, middle and high wages at several pay frequencies", () => {
  // Weekly $350.00 x 0.5% = $1.75
  assert.equal(withhold(35000, 52, { withholdingRate: 0.005 }).withholdingCents, 175);
  // Semimonthly $2,708.33 x 3.5% = $94.79155 -> $94.79
  assert.equal(withhold(270833, 24, { withholdingRate: 0.035 }).withholdingCents, 9479);
  // Monthly $12,500.00 x 3.0% = $375.00
  assert.equal(withhold(1250000, 12, { withholdingRate: 0.03 }).withholdingCents, 37500);
  // Quarterly $60,000.00 x 1.5% = $900.00
  assert.equal(withhold(6000000, 4, { withholdingRate: 0.015 }).withholdingCents, 90000);
  // Annual $2,500,000.00 x 2.5% = $62,500.00
  assert.equal(withhold(250000000, 1, { withholdingRate: 0.025 }).withholdingCents, 6250000);
  // Daily $180.00 x 1.0% = $1.80
  assert.equal(withhold(18000, 260, { withholdingRate: 0.01 }).withholdingCents, 180);
});

test("AZ 2026: amounts are rounded to the cent, half up", () => {
  // $1,000.25 x 2.0% = $20.005 -> $20.01
  assert.equal(withhold(100025, 26, { withholdingRate: 0.02 }).withholdingCents, 2001);
  // $1,234.56 x 1.5% = $18.5184 -> $18.52
  assert.equal(withhold(123456, 52, { withholdingRate: 0.015 }).withholdingCents, 1852);
});

test("AZ 2026: Form A-4 box 2 zero withholding election", () => {
  assert.equal(withhold(200000, 26, { zeroWithholdingElection: true }).withholdingCents, 0);
  assert.equal(withhold(200000, 26, { withholdingRate: 0 }).withholdingCents, 0);
  // An additional amount belongs to box 1 and is not withheld under a zero election.
  assert.equal(
    withhold(200000, 26, { zeroWithholdingElection: true, additionalWithholdingCents: 500 }).withholdingCents,
    0
  );
  assert.equal(withhold(200000, 26, { exempt: true }).withholdingCents, 0);
});

test("AZ 2026: a percentage that is not on the 2026 form falls back to the 2.0% default", () => {
  // 2.7% was the default before 2023 and is not on the current form.
  const out = withhold(200000, 26, { withholdingRate: 0.027 });
  assert.equal(out.withholdingCents, 4000);
  assert.ok(out.assumptions.some((text) => text.includes("not a percentage printed on Form A-4")));
});

// ---------------------------------------------------------------------------------------
// Wizard facts only: no Form A-4 on file -> the 2.0% the employer must withhold
// ---------------------------------------------------------------------------------------

test("AZ 2026 wizard: default certificate is the 2.0% rate required when no Form A-4 is on file", () => {
  assert.deepEqual(defaultCertificate(pack.params, { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 }), {
    withholdingRate: 0.02,
    zeroWithholdingElection: false,
    additionalWithholdingCents: 0,
    exempt: false,
  });
});

test("AZ 2026 wizard: single, biweekly $2,000 -> 2.0% = $40.00", () => {
  const out = withhold(200000, 26, null, "single");
  assert.equal(out.detail.election, "default (no Form A-4 on file)");
  assert.equal(out.withholdingCents, 4000);
  assert.ok(out.assumptions.some((text) => text.includes("2.0%")));
});

test("AZ 2026 wizard: married filing jointly with dependents, monthly $5,416.67 -> 2.0% = $108.33", () => {
  const out = compute(pack.params, {
    periodWagesCents: 541667,
    payPeriodsPerYear: 12,
    filingStatus: "marriedJoint",
    dependents: 3,
    age65OrBlindCount: 1,
  });
  assert.equal(out.withholdingCents, 10833); // 108.3334
});

test("AZ 2026 wizard: head of household and married filing separately, weekly $1,234.56 -> 2.0% = $24.69", () => {
  for (const filingStatus of ["headOfHousehold", "marriedSeparate", "single", "marriedJoint"]) {
    assert.equal(withhold(123456, 52, null, filingStatus).withholdingCents, 2469, filingStatus); // 24.6912
  }
});

test("AZ 2026: zero wages withhold zero and invalid certificate values are rejected", () => {
  assert.equal(withhold(0, 26, null).withholdingCents, 0);
  assert.equal(withhold(0, 26, { withholdingRate: 0.035, additionalWithholdingCents: 1000 }).withholdingCents, 0);
  assert.throws(() => withhold(200000, 26, { withholdingRate: -0.01 }), TypeError);
  assert.throws(() => withhold(200000, 26, { additionalWithholdingCents: 1.5 }), TypeError);
});
