"use strict";

// Georgia state income tax withholding - certification tests.
//
// IMPORTANT - what these tests are and are not.
// The Georgia Department of Revenue's Employer's Withholding Tax Guide 2026
// carries its wage-bracket tables on pp. 31-50 and its percentage-method
// Tables E and F on pp. 51-52 (September 2026 edition). Those pages could not
// be read with the fetch tool available on 2026-11-29 (it returns only the
// first ~58,000 characters of a PDF, which ends on p. 23), and the guide's
// readable pages contain no worked withholding example. The expected values
// below are therefore NOT official table rows or official worked examples:
// each one is hand-computed from numbers the Department itself states
//   * guide p. 3 (rate, standard deductions, dependent deduction, May 11, 2026),
//   * guide pp. 14-15 (bonuses withheld at the income tax rate in effect when paid),
//   * Form G-4 Rev. 06/03/26 (marital status letters, $5,000 per allowance),
// using the annualized steps published by the USDA National Finance Center
// (bulletins NFC-25-1751391155 and NFC-26-1784643404). The arithmetic is
// written out next to every assertion so a reviewer holding the guide can
// compare it with Tables E/F and the wage-bracket tables.

const GA_FORMULA = require("../../services/tax-engine/states/GA/formula");
const GA_PACKS = require("../../services/tax-engine/states/GA/2026");
const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/GA/formula");
const packs = require("../../services/tax-engine/states/GA/2026");

const [early, late] = packs; // 2026-01-01 (5.19%) and 2026-05-11 (4.99%, HB 463)

function withhold(params, dollars, payPeriodsPerYear, certificate, extra = {}) {
  return compute(params, {
    periodWagesCents: Math.round(dollars * 100),
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    ...(certificate ? { certificate } : {}),
    ...extra,
  });
}

test("GA 2026: two packs, split on May 11, 2026 (guide rev. September 2026, p. 3)", () => {
  assert.equal(packs.length, 2);
  assert.deepEqual(
    packs.map((pack) => [pack.stateCode, pack.taxYear, pack.effectiveFrom]),
    [
      ["GA", 2026, "2026-01-01"],
      ["GA", 2026, "2026-05-11"],
    ]
  );
});

test("GA 2026 from January 1: 5.19%, $12,000 / $24,000 standard deduction, $4,000 per dependent (guide rev. December 2025 p. 3; 2025 guide p. 3)", () => {
  assert.equal(early.params.rate, 0.0519);
  assert.deepEqual(early.params.standardDeduction, { A: 12000, B: 12000, C: 24000, D: 12000 });
  assert.equal(early.params.allowanceAmount, 4000);
});

test("GA 2026 from May 11: 4.99%, $15,000 / $30,000 standard deduction, $5,000 per dependent (guide rev. September 2026 p. 3; Form G-4 Rev. 06/03/26)", () => {
  assert.equal(late.params.rate, 0.0499);
  assert.deepEqual(late.params.standardDeduction, { A: 15000, B: 15000, C: 30000, D: 15000 });
  assert.equal(late.params.allowanceAmount, 5000);
});

// ---- from May 11, 2026 (HB 463) ----

test("GA from May 11, 2026: single (A), 0 allowances, bi-weekly $2,000 [hand-computed]", () => {
  // 2,000 x 26 = 52,000; - 15,000 = 37,000; x 4.99% = 1,846.30; / 26 = 71.0115
  const out = withhold(late.params, 2000, 26, { maritalStatus: "A", dependentAllowances: 0 });
  assert.equal(out.detail.annualWages, "52000");
  assert.equal(out.detail.taxableIncome, "37000");
  assert.equal(out.detail.annualTax, "1846.3");
  assert.equal(out.withholdingCents, 7101);
});

test("GA from May 11, 2026: married joint one spouse working (C), 2 dependent allowances, weekly $1,500 [hand-computed]", () => {
  // 1,500 x 52 = 78,000; - 30,000 - 2 x 5,000 = 38,000; x 4.99% = 1,896.20; / 52 = 36.4654
  const out = withhold(late.params, 1500, 52, { maritalStatus: "C", dependentAllowances: 2 });
  assert.equal(out.detail.standardDeduction, "30000");
  assert.equal(out.detail.allowanceDeduction, "10000");
  assert.equal(out.detail.taxableIncome, "38000");
  assert.equal(out.withholdingCents, 3647);
});

test("GA from May 11, 2026: married joint both working / married separate (B), 1 allowance, semi-monthly $2,500 [hand-computed]", () => {
  // 2,500 x 24 = 60,000; - 15,000 - 5,000 = 40,000; x 4.99% = 1,996.00; / 24 = 83.1667
  const out = withhold(late.params, 2500, 24, { maritalStatus: "B", dependentAllowances: 1 });
  assert.equal(out.detail.taxableIncome, "40000");
  assert.equal(out.withholdingCents, 8317);
});

test("GA from May 11, 2026: head of household (D), 1 dependent + 1 adjustments allowance, monthly $6,000 [hand-computed]", () => {
  // 6,000 x 12 = 72,000; - 15,000 - 2 x 5,000 = 47,000; x 4.99% = 2,345.30; / 12 = 195.4417
  const out = withhold(late.params, 6000, 12, {
    maritalStatus: "D",
    dependentAllowances: 1,
    additionalAllowances: 1,
  });
  assert.equal(out.detail.allowanceDeduction, "10000");
  assert.equal(out.withholdingCents, 19544);
});

test("GA from May 11, 2026: high wages, single (A), weekly $5,000 [hand-computed]", () => {
  // 5,000 x 52 = 260,000; - 15,000 = 245,000; x 4.99% = 12,225.50; / 52 = 235.1058
  assert.equal(withhold(late.params, 5000, 52, { maritalStatus: "A" }).withholdingCents, 23511);
});

test("GA from May 11, 2026: wages at or below the standard deduction withhold nothing", () => {
  // Single: 15,000 / 52 = 288.46 a week; joint one earner: 30,000 / 26 = 1,153.85 bi-weekly.
  assert.equal(withhold(late.params, 288.46, 52, { maritalStatus: "A" }).withholdingCents, 0);
  assert.equal(withhold(late.params, 1153.84, 26, { maritalStatus: "C" }).withholdingCents, 0);
  // First cents of tax just above it: (300 x 52 - 15,000) x 4.99% / 52 = 0.5757
  assert.equal(withhold(late.params, 300, 52, { maritalStatus: "A" }).withholdingCents, 58);
});

test("GA: bonus / extra pay in a period is withheld at the flat rate in effect when paid (guide pp. 14-15)", () => {
  // Above the deductions every additional $1,000 of pay adds rate x $1,000.
  const base = withhold(late.params, 3000, 26, { maritalStatus: "A" }).withholdingCents;
  const withBonus = withhold(late.params, 4000, 26, { maritalStatus: "A" }).withholdingCents;
  assert.equal(withBonus - base, 4990); // 4.99% of $1,000
  const baseEarly = withhold(early.params, 3000, 26, { maritalStatus: "A" }).withholdingCents;
  const withBonusEarly = withhold(early.params, 4000, 26, { maritalStatus: "A" }).withholdingCents;
  assert.equal(withBonusEarly - baseEarly, 5190); // 5.19% of $1,000
});

// ---- January 1 to May 10, 2026 ----

test("GA January 1 - May 10, 2026: single (A), 0 allowances, bi-weekly $2,000 [hand-computed]", () => {
  // 52,000 - 12,000 = 40,000; x 5.19% = 2,076.00; / 26 = 79.8462
  const out = withhold(early.params, 2000, 26, { maritalStatus: "A" });
  assert.equal(out.detail.annualTax, "2076");
  assert.equal(out.withholdingCents, 7985);
});

test("GA January 1 - May 10, 2026: married joint one spouse working (C), 2 dependent allowances, weekly $1,500 [hand-computed]", () => {
  // 78,000 - 24,000 - 2 x 4,000 = 46,000; x 5.19% = 2,387.40; / 52 = 45.9115
  const out = withhold(early.params, 1500, 52, { maritalStatus: "C", dependentAllowances: 2 });
  assert.equal(out.detail.taxableIncome, "46000");
  assert.equal(out.withholdingCents, 4591);
});

test("GA January 1 - May 10, 2026: head of household (D), 1 allowance, monthly $4,000 [hand-computed]", () => {
  // 48,000 - 12,000 - 4,000 = 32,000; x 5.19% = 1,660.80; / 12 = 138.40
  assert.equal(withhold(early.params, 4000, 12, { maritalStatus: "D", dependentAllowances: 1 }).withholdingCents, 13840);
});

test("GA: HB 463 lowers withholding for the same pay stub (single, bi-weekly $2,000)", () => {
  const before = withhold(early.params, 2000, 26, { maritalStatus: "A" }).withholdingCents;
  const after = withhold(late.params, 2000, 26, { maritalStatus: "A" }).withholdingCents;
  assert.equal(before - after, 7985 - 7101);
});

// ---- wizard facts only (no certificate): pins the default mapping ----

test("GA wizard default: single -> letter A, dependents -> line 4 allowances", () => {
  const out = compute(late.params, {
    periodWagesCents: 200000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(out.detail.maritalStatus, "A");
  assert.equal(out.withholdingCents, 7101);
  assert.deepEqual(out.localComponents, []);
});

test("GA wizard default: married filing jointly -> letter C (one spouse working, $30,000) with 2 dependents", () => {
  const out = compute(late.params, {
    periodWagesCents: 150000,
    payPeriodsPerYear: 52,
    filingStatus: "marriedJoint",
    dependents: 2,
    age65OrBlindCount: 1,
  });
  assert.equal(out.detail.maritalStatus, "C");
  assert.equal(out.detail.dependentAllowances, "2");
  assert.equal(out.withholdingCents, 3647);
  assert.ok(out.assumptions.some((line) => /one-earner household/.test(line)));
  assert.ok(out.assumptions.some((line) => /age 65 or blindness/.test(line)));
});

test("GA wizard default: married filing separately -> letter B, head of household -> letter D (both $15,000)", () => {
  const facts = { periodWagesCents: 250000, payPeriodsPerYear: 24, dependents: 1, age65OrBlindCount: 0 };
  const separate = compute(late.params, { ...facts, filingStatus: "marriedSeparate" });
  const head = compute(late.params, { ...facts, filingStatus: "headOfHousehold" });
  assert.equal(separate.detail.maritalStatus, "B");
  assert.equal(head.detail.maritalStatus, "D");
  assert.equal(separate.withholdingCents, 8317);
  assert.equal(head.withholdingCents, 8317);
});

test("GA default certificate (Form G-4 Rev. 06/03/26 lines 3-8)", () => {
  assert.deepEqual(defaultCertificate(late.params, { filingStatus: "marriedJoint", dependents: 3, age65OrBlindCount: 2 }), {
    maritalStatus: "C",
    dependentAllowances: 3,
    additionalAllowances: 0,
    additionalWithholdingCents: 0,
    exempt: false,
  });
});

test("GA: zero wages, exemption (G-4 line 8), additional withholding (G-4 line 6), invalid letter", () => {
  assert.equal(withhold(late.params, 0, 26, { maritalStatus: "A" }).withholdingCents, 0);
  assert.equal(withhold(late.params, 2000, 26, { maritalStatus: "A", exempt: true }).withholdingCents, 0);
  assert.equal(
    withhold(late.params, 2000, 26, { maritalStatus: "A", additionalWithholdingCents: 1500 }).withholdingCents,
    7101 + 1500
  );
  assert.throws(() => withhold(late.params, 2000, 26, { maritalStatus: "E" }), TypeError);
});

test("GA 2026 (from May 11): Employer's Tax Guide (rev. September 2026) pp. 51-52 worked examples", () => {
  // Read in full on 2026-11-30, with Tables E and F (4.99%; standard deduction
  // $30,000 married filing jointly, $15,000 single, head of household or married
  // filing separately; $5,000 per dependent).
  const packs = Array.isArray(GA_PACKS) ? GA_PACKS : [GA_PACKS];
  const current = packs.find((p) => p.effectiveFrom === "2026-05-11");
  const run = (filingStatus, wage, periods, dependents) =>
    GA_FORMULA.compute(current.params, { periodWagesCents: wage * 100, payPeriodsPerYear: periods, filingStatus, dependents, age65OrBlindCount: 0 }).withholdingCents;
  // Example 1: married, spouse does not work, semimonthly $2,000, one child -> $27.03
  assert.equal(run("marriedJoint", 2000, 24, 1), 2703);
  // Example 2: head of household, biweekly $935, two children -> $0.00
  assert.equal(run("headOfHousehold", 935, 26, 2), 0);
});
