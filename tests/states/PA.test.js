"use strict";

// Pennsylvania personal income tax withholding.
//
// Pennsylvania publishes no wage-bracket tables and REV-415 contains no worked
// numeric example: the whole official method is the sentence on REV-415 (SU)
// 01-23 p. 11, "Calculation of Withholding" (multiply the compensation subject
// to withholding for the payroll period by the current rate, 3.07%). The
// expected values below are that multiplication done by hand, rounded to the
// nearest cent (the guide gives no rounding rule).

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/PA/formula");
const pack = require("../../services/tax-engine/states/PA/2026");
const pack2027 = require("../../services/tax-engine/states/PA/2027");

function withhold(params, periodWagesCents, payPeriodsPerYear, extra = {}) {
  return compute(params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    ...extra,
  });
}

test("PA 2026: rule pack carries the statutory flat rate 3.07% (REV-415 p. 11; 72 P.S. 7302)", () => {
  assert.equal(pack.stateCode, "PA");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.params.rate, 0.0307);
});

test("PA 2026: REV-415 p. 11 method, $1,000.00 biweekly x 3.07% = $30.70", () => {
  assert.equal(withhold(pack.params, 100000, 26).withholdingCents, 3070);
});

test("PA 2026: REV-415 p. 11 method, $2,500.00 semimonthly x 3.07% = $76.75", () => {
  assert.equal(withhold(pack.params, 250000, 24).withholdingCents, 7675);
});

test("PA 2026: REV-415 p. 11 method, $523.45 weekly x 3.07% = $16.069915 -> $16.07", () => {
  assert.equal(withhold(pack.params, 52345, 52).withholdingCents, 1607);
});

test("PA 2026: REV-415 p. 11 method, $4,333.33 monthly x 3.07% = $133.033231 -> $133.03", () => {
  assert.equal(withhold(pack.params, 433333, 12).withholdingCents, 13303);
});

test("PA 2026: REV-415 p. 11 method, $12,345.67 quarterly x 3.07% = $379.012069 -> $379.01", () => {
  assert.equal(withhold(pack.params, 1234567, 4).withholdingCents, 37901);
});

test("PA 2026: REV-415 p. 11 method, $250,000.00 semiannual x 3.07% = $7,675.00", () => {
  assert.equal(withhold(pack.params, 25000000, 2).withholdingCents, 767500);
});

test("PA 2026: REV-415 p. 11 method, $100,000.00 annual x 3.07% = $3,070.00", () => {
  assert.equal(withhold(pack.params, 10000000, 1).withholdingCents, 307000);
});

test("PA 2026: half-cent rounds up, $50.00 daily x 3.07% = $1.535 -> $1.54", () => {
  assert.equal(withhold(pack.params, 5000, 260).withholdingCents, 154);
});

test("PA 2026: zero wages withhold zero", () => {
  assert.equal(withhold(pack.params, 0, 26).withholdingCents, 0);
});

test("PA 2026: the rate does not depend on pay frequency (same wages, all eight frequencies)", () => {
  for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
    assert.equal(withhold(pack.params, 187654, periods).withholdingCents, 5761); // 1,876.54 x .0307 = 57.609778
  }
});

test("PA 2026 wizard defaults: single, no dependents, $3,000.00 biweekly -> $92.10", () => {
  const out = compute(pack.params, {
    periodWagesCents: 300000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(out.withholdingCents, 9210);
  assert.deepEqual(out.localComponents, []);
  assert.ok(out.assumptions.length >= 3);
});

test("PA 2026 wizard defaults: married filing jointly with 3 dependents withholds the same $92.10 (no allowances in PA)", () => {
  const out = compute(pack.params, {
    periodWagesCents: 300000,
    payPeriodsPerYear: 26,
    filingStatus: "marriedJoint",
    dependents: 3,
    age65OrBlindCount: 2,
  });
  assert.equal(out.withholdingCents, 9210);
});

test("PA 2026 wizard defaults: head of household and married filing separately also $92.10; localities are ignored", () => {
  for (const filingStatus of ["headOfHousehold", "marriedSeparate"]) {
    const out = compute(pack.params, {
      periodWagesCents: 300000,
      payPeriodsPerYear: 26,
      filingStatus,
      dependents: 1,
      age65OrBlindCount: 0,
      residentLocality: "Philadelphia",
      workLocality: "Pittsburgh",
    });
    assert.equal(out.withholdingCents, 9210);
    assert.deepEqual(out.localComponents, []);
  }
});

test("PA 2026: default certificate is not exempt with no additional withholding", () => {
  assert.deepEqual(defaultCertificate(pack.params, {}), { exempt: false, additionalWithholdingCents: 0 });
});

test("PA 2026: REV-419 nonwithholding certificate (reciprocal-state resident) withholds nothing (REV-415 p. 10)", () => {
  const out = withhold(pack.params, 300000, 26, { certificate: { exempt: true } });
  assert.equal(out.withholdingCents, 0);
});

test("PA 2026: additional withholding from the certificate is added after the 3.07% computation", () => {
  const out = withhold(pack.params, 100000, 26, { certificate: { additionalWithholdingCents: 2500 } });
  assert.equal(out.withholdingCents, 3070 + 2500);
});

test("PA 2027: statutory rate unchanged at 3.07% (72 P.S. 7302, no sunset), $1,000.00 biweekly -> $30.70", () => {
  assert.equal(pack2027.taxYear, 2027);
  assert.equal(pack2027.effectiveFrom, "2027-01-01");
  assert.equal(pack2027.params.rate, 0.0307);
  assert.equal(withhold(pack2027.params, 100000, 26).withholdingCents, 3070);
  assert.equal(withhold(pack2027.params, 433333, 12).withholdingCents, 13303);
});
