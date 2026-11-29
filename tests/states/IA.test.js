"use strict";

// Iowa withholding: official worked examples from the Iowa Department of Revenue's
// "Iowa Individual Income Tax Withholding Formula" (2026 edition, Examples 1-10;
// 2027 edition, Examples 9-10) plus tests that pin the default IA W-4 mapping.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/IA/formula");
const pack = require("../../services/tax-engine/states/IA/2026");
const pack2027 = require("../../services/tax-engine/states/IA/2027");
const { D } = require("../../services/tax-engine/states/_lib");

const BIWEEKLY = 26;
const MONTHLY = 12;

function run(params, periodWagesCents, payPeriodsPerYear, filingStatus, certificate, extra = {}) {
  return compute(params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus,
    dependents: 0,
    age65OrBlindCount: 0,
    ...extra,
    ...(certificate ? { certificate } : {}),
  });
}

// ---------------------------------------------------------------------------
// 2026 formula, official examples (IA W-4 from 2024 or later, Step 1A)
// ---------------------------------------------------------------------------

test("IA 2026: official Example 1 - biweekly $2,100, Other, allowances $40 -> $59.26", () => {
  const out = run(pack.params, 210000, BIWEEKLY, "single", {
    stateFilingStatus: "other",
    totalAllowanceAmount: 40,
  });
  assert.equal(out.detail.D, "500.00");
  assert.equal(out.detail.T1, "1600.00");
  assert.equal(D(out.detail.T2).toFixed(2), "60.80");
  assert.equal(out.withholdingCents, 5926);
});

test("IA 2026: official Example 2 - biweekly $2,100, married jointly spouse no earned income, $80 -> $38.72", () => {
  const out = run(pack.params, 210000, BIWEEKLY, "marriedJoint", {
    stateFilingStatus: "marriedJointOneEarner",
    totalAllowanceAmount: 80,
  });
  assert.equal(out.detail.D, "1000.00");
  assert.equal(out.detail.T1, "1100.00");
  assert.equal(D(out.detail.T2).toFixed(2), "41.80");
  assert.equal(out.withholdingCents, 3872);
});

test("IA 2026: official Example 3 - biweekly $2,100, head of household, $160 -> $45.15", () => {
  const out = run(pack.params, 210000, BIWEEKLY, "headOfHousehold", {
    stateFilingStatus: "headOfHousehold",
    totalAllowanceAmount: 160,
  });
  assert.equal(out.detail.D, "750.00");
  assert.equal(out.detail.T1, "1350.00");
  assert.equal(D(out.detail.T2).toFixed(2), "51.30");
  assert.equal(out.withholdingCents, 4515);
});

test("IA 2026: official Example 4 - monthly $5,000, Other, $40 -> $145.50", () => {
  const out = run(pack.params, 500000, MONTHLY, "single", {
    stateFilingStatus: "other",
    totalAllowanceAmount: 40,
  });
  assert.equal(out.detail.D, "1083.33");
  assert.equal(out.detail.T1, "3916.67");
  assert.equal(D(out.detail.T2).toFixed(2), "148.83");
  assert.equal(out.withholdingCents, 14550);
});

test("IA 2026: official Example 5 - monthly $5,000, married jointly spouse no earned income, $80 -> $101.00", () => {
  const out = run(pack.params, 500000, MONTHLY, "marriedJoint", {
    stateFilingStatus: "marriedJointOneEarner",
    totalAllowanceAmount: 80,
  });
  assert.equal(out.detail.D, "2166.67");
  assert.equal(out.detail.T1, "2833.33");
  assert.equal(D(out.detail.T2).toFixed(2), "107.67");
  assert.equal(out.withholdingCents, 10100);
});

test("IA 2026: official Example 6 - monthly $5,000, head of household, $160 -> $114.92", () => {
  const out = run(pack.params, 500000, MONTHLY, "headOfHousehold", {
    stateFilingStatus: "headOfHousehold",
    totalAllowanceAmount: 160,
  });
  assert.equal(out.detail.D, "1625.00");
  assert.equal(out.detail.T1, "3375.00");
  assert.equal(D(out.detail.T2).toFixed(2), "128.25");
  assert.equal(out.withholdingCents, 11492);
});

// ---------------------------------------------------------------------------
// 2026 formula, official examples (IA W-4 from 2023 or earlier, Step 1B)
// ---------------------------------------------------------------------------

test("IA 2026: official Example 7 - biweekly $2,100, pre-2024 IA W-4 Single, 1 allowance -> $59.26", () => {
  const out = run(pack.params, 210000, BIWEEKLY, "single", {
    stateFilingStatus: "single",
    legacyAllowances: 1,
  });
  assert.equal(out.detail.W, "40.00");
  assert.equal(out.withholdingCents, 5926);
});

test("IA 2026: official Example 8 - biweekly $2,100, pre-2024 IA W-4 Married, 2 allowances -> $38.72", () => {
  const out = run(pack.params, 210000, BIWEEKLY, "marriedJoint", {
    stateFilingStatus: "married",
    legacyAllowances: 2,
  });
  assert.equal(out.detail.W, "80.00");
  assert.equal(out.detail.D, "1000.00");
  assert.equal(out.withholdingCents, 3872);
});

test("IA 2026: official Example 9 - monthly $5,000, pre-2024 IA W-4 Single, 1 allowance -> $145.50", () => {
  const out = run(pack.params, 500000, MONTHLY, "single", {
    stateFilingStatus: "single",
    legacyAllowances: 1,
  });
  assert.equal(out.withholdingCents, 14550);
});

test("IA 2026: official Example 10 - monthly $5,000, pre-2024 IA W-4 Married, 2 allowances -> $101.00", () => {
  const out = run(pack.params, 500000, MONTHLY, "marriedJoint", {
    stateFilingStatus: "married",
    legacyAllowances: 2,
  });
  assert.equal(out.withholdingCents, 10100);
});

// ---------------------------------------------------------------------------
// The printed Step 1A deduction table
// ---------------------------------------------------------------------------

test("IA 2026: annual deduction / P rounded to the cent reproduces every printed Step 1A cell", () => {
  const { annualDeductions, printedDeductionTable, payPeriodNames } = pack.params;
  let cells = 0;
  for (const column of Object.keys(printedDeductionTable)) {
    for (const periods of Object.keys(payPeriodNames)) {
      const derived = D(annualDeductions[column]).div(Number(periods)).round(2).toFixed(2);
      const printed = D(printedDeductionTable[column][periods]).toFixed(2);
      assert.equal(derived, printed, `${column} / ${payPeriodNames[periods]}`);
      cells += 1;
    }
  }
  assert.equal(cells, 18);
});

test("IA 2026: each printed pay period uses its own table deduction (weekly, semimonthly, daily, annual)", () => {
  // weekly $1,000, Other, $40: (1,000 - 250) x 3.8% - 40/52 = 28.50 - 0.7692 = 27.73
  assert.equal(run(pack.params, 100000, 52, "single").withholdingCents, 2773);
  // semimonthly $2,500, Other, $40: (2,500 - 541.67) x 3.8% - 40/24 = 74.41654 - 1.66667 = 72.75
  assert.equal(run(pack.params, 250000, 24, "single").withholdingCents, 7275);
  // daily $200, Other, $40: (200 - 50) x 3.8% - 40/260 = 5.70 - 0.15385 = 5.55
  assert.equal(run(pack.params, 20000, 260, "single").withholdingCents, 555);
  // annual $60,000, Other, $40: (60,000 - 13,000) x 3.8% - 40 = 1,746.00
  assert.equal(run(pack.params, 6000000, 1, "single").withholdingCents, 174600);
});

test("IA 2026: pay period not in the table (quarterly, semiannual) is annualized and divided back", () => {
  // quarterly $15,000, Other, $40: annual (60,000 - 13,000) x 3.8% - 40 = 1,746.00; / 4 = 436.50
  const quarterly = run(pack.params, 1500000, 4, "single");
  assert.equal(quarterly.withholdingCents, 43650);
  assert.equal(quarterly.detail.payPeriodInTable, "not listed (annualized)");
  // semiannual $30,000, head of household, $80: annual (60,000 - 19,500) x 3.8% - 80 = 1,459.00; / 2 = 729.50
  assert.equal(run(pack.params, 3000000, 2, "headOfHousehold").withholdingCents, 72950);
});

// ---------------------------------------------------------------------------
// Default IA W-4 mapping from the wizard facts (no certificate)
// ---------------------------------------------------------------------------

test("IA 2026 defaults: single -> Other with $40 (same as official Example 1)", () => {
  assert.deepEqual(defaultCertificate(pack.params, { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 }), {
    stateFilingStatus: "other",
    totalAllowanceAmount: 40,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  const out = run(pack.params, 210000, BIWEEKLY, "single");
  assert.equal(out.withholdingCents, 5926);
  assert.ok(out.assumptions.length >= 2);
});

test("IA 2026 defaults: married filing jointly -> column C with $80 (same as official Example 2)", () => {
  assert.equal(run(pack.params, 210000, BIWEEKLY, "marriedJoint").withholdingCents, 3872);
  assert.equal(run(pack.params, 500000, MONTHLY, "marriedJoint").withholdingCents, 10100);
});

test("IA 2026 defaults: head of household with 2 dependents -> column B with $80 + 2 x $40 (same as official Examples 3 and 6)", () => {
  const cert = defaultCertificate(pack.params, { filingStatus: "headOfHousehold", dependents: 2, age65OrBlindCount: 0 });
  assert.equal(cert.stateFilingStatus, "headOfHousehold");
  assert.equal(cert.totalAllowanceAmount, 160);
  assert.equal(run(pack.params, 210000, BIWEEKLY, "headOfHousehold", null, { dependents: 2 }).withholdingCents, 4515);
  assert.equal(run(pack.params, 500000, MONTHLY, "headOfHousehold", null, { dependents: 2 }).withholdingCents, 11492);
});

test("IA 2026 defaults: married filing separately -> Other with $40 (same as official Example 4)", () => {
  const cert = defaultCertificate(pack.params, { filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(cert.stateFilingStatus, "other");
  assert.equal(cert.totalAllowanceAmount, 40);
  assert.equal(run(pack.params, 500000, MONTHLY, "marriedSeparate").withholdingCents, 14550);
});

test("IA 2026 defaults: age 65 / blind adds $20 each and dependents $40 each", () => {
  // single, one age-65/blind exemption: W = 60; biweekly $2,100: 60.80 - 60/26 = 58.49
  assert.equal(run(pack.params, 210000, BIWEEKLY, "single", null, { age65OrBlindCount: 1 }).withholdingCents, 5849);
  // married jointly, 2 dependents, 1 age-65/blind: W = 40 + 40 + 20 + 80 = 180;
  // monthly $5,000: (5,000 - 2,166.67) x 3.8% - 180/12 = 107.66654 - 15 = 92.67
  const out = run(pack.params, 500000, MONTHLY, "marriedJoint", null, { dependents: 2, age65OrBlindCount: 1 });
  assert.equal(out.detail.W, "180.00");
  assert.equal(out.withholdingCents, 9267);
});

// ---------------------------------------------------------------------------
// Edge cases
// ---------------------------------------------------------------------------

test("IA 2026: zero wages, wages below the deduction, exempt and additional withholding", () => {
  assert.equal(run(pack.params, 0, BIWEEKLY, "single").withholdingCents, 0);
  // biweekly $450 is below the $500 deduction
  assert.equal(run(pack.params, 45000, BIWEEKLY, "single").withholdingCents, 0);
  // biweekly $520: (520 - 500) x 3.8% = 0.76, less 40/26 = 1.54 -> negative -> zero
  assert.equal(run(pack.params, 52000, BIWEEKLY, "single").withholdingCents, 0);
  assert.equal(run(pack.params, 210000, BIWEEKLY, "single", { exempt: true }).withholdingCents, 0);
  // IA W-4 line 8: $10.00 extra each pay period on top of Example 1
  assert.equal(run(pack.params, 210000, BIWEEKLY, "single", { additionalWithholdingCents: 1000 }).withholdingCents, 6926);
});

// ---------------------------------------------------------------------------
// 2027 formula (effective January 1, 2027)
// ---------------------------------------------------------------------------

test("IA 2027: official Example 9 - monthly $5,000, pre-2024 IA W-4 Single, 1 allowance -> $144.23", () => {
  const out = run(pack2027.params, 500000, MONTHLY, "single", {
    stateFilingStatus: "single",
    legacyAllowances: 1,
  });
  assert.equal(out.detail.D, "1116.67");
  assert.equal(out.detail.T1, "3883.33");
  assert.equal(D(out.detail.T2).toFixed(2), "147.57");
  assert.equal(out.withholdingCents, 14423);
});

test("IA 2027: official Example 10 - monthly $5,000, pre-2024 IA W-4 Married, 2 allowances -> $98.47", () => {
  const out = run(pack2027.params, 500000, MONTHLY, "marriedJoint", {
    stateFilingStatus: "married",
    legacyAllowances: 2,
  });
  assert.equal(out.detail.D, "2233.33");
  assert.equal(out.detail.T1, "2766.67");
  assert.equal(D(out.detail.T2).toFixed(2), "105.13");
  assert.equal(out.withholdingCents, 9847);
});

test("IA 2027: the unread head-of-household deduction is flagged in the pack and on every result that uses it", () => {
  assert.ok(pack2027.unverifiedParams["annualDeductions.headOfHousehold"]);
  // entered as 1.5 x the Other deduction, the ratio printed in the 2026 table
  assert.equal(pack2027.params.annualDeductions.headOfHousehold, 1.5 * pack2027.params.annualDeductions.other);
  assert.equal(pack.params.annualDeductions.headOfHousehold, 1.5 * pack.params.annualDeductions.other);
  assert.equal(pack2027.params.annualDeductions.marriedJointOneEarner, 2 * pack2027.params.annualDeductions.other);
  const hoh = run(pack2027.params, 500000, MONTHLY, "headOfHousehold", null, { dependents: 2 });
  assert.ok(hoh.assumptions.some((line) => line.includes("could not be machine-read")));
  // monthly $5,000, column B 20,100 / 12 = 1,675.00, W = $160:
  // (5,000 - 1,675) x 3.8% - 160/12 = 126.35 - 13.3333 = 113.02
  assert.equal(hoh.withholdingCents, 11302);
  const other = run(pack2027.params, 500000, MONTHLY, "single");
  assert.ok(!other.assumptions.some((line) => line.includes("could not be machine-read")));
  // the 2026 pack carries no such flag
  assert.equal(pack.unverifiedParams, undefined);
});

test("IA 2027 defaults: wizard facts map to the same IA W-4 amounts as 2026", () => {
  // single monthly $5,000: Other, $40 -> same arithmetic as 2027 Example 9
  assert.equal(run(pack2027.params, 500000, MONTHLY, "single").withholdingCents, 14423);
  // married jointly monthly $5,000: column C, $80 -> same arithmetic as 2027 Example 10
  assert.equal(run(pack2027.params, 500000, MONTHLY, "marriedJoint").withholdingCents, 9847);
});
