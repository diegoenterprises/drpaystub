"use strict";

// Colorado wage withholding tests.
//
// The Department of Revenue's DR 1098 worksheets (2026: rev. 10/21/25, 2027: rev. 11/17/26)
// print no worked example and Colorado publishes no wage-bracket tables, so every expected
// value below is a line-by-line walk-through of the official worksheet. The line values are
// written out in each test title/comment so a reviewer can redo the arithmetic by hand.
// Expected values were computed independently of formula.js with exact fractions.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/CO/formula");
const pack = require("../../services/tax-engine/states/CO/2026");
const pack2027 = require("../../services/tax-engine/states/CO/2027");

function run(params, periodWagesCents, payPeriodsPerYear, filingStatus, extra = {}) {
  return compute(params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus,
    dependents: 0,
    age65OrBlindCount: 0,
    ...extra,
  });
}

// ---------------------------------------------------------------- 2026 pack

test("CO 2026: rule pack carries the DR 1098 (10/21/25) numbers", () => {
  assert.equal(pack.stateCode, "CO");
  assert.equal(pack.taxYear, 2026);
  assert.deepEqual(pack.params.withholdingTable, [{ over: 0, base: 0, rate: 0.044 }]);
  assert.deepEqual(pack.params.defaultAnnualAllowance, {
    single: 5500,
    marriedJoint: 11000,
    marriedSeparate: 5500,
    headOfHousehold: 5500,
  });
});

test("CO 2026: DR 1098 walk-through, W-4 single, biweekly $2,000 (1c 52,000; 2a 5,500; 2b 46,500; 2c 2,046.00; 2d 78.6923)", () => {
  const out = run(pack.params, 200000, 26, "single", { certificate: {} });
  assert.equal(out.withholdingCents, 7869);
  assert.equal(out.detail.annualWages, "52000");
  assert.equal(out.detail.adjustedAnnualWages, "46500");
  assert.equal(out.detail.tentativeAnnualWithholding, "2046");
});

test("CO 2026: DR 1098 walk-through, W-4 married filing jointly, biweekly $2,000 (2a 11,000; 2b 41,000; 2c 1,804.00; 2d 69.3846)", () => {
  const out = run(pack.params, 200000, 26, "marriedJoint", { certificate: {} });
  assert.equal(out.withholdingCents, 6938);
});

test("CO 2026: DR 1098 walk-through, W-4 head of household, monthly $5,000 (2a 5,500 'otherwise'; 2b 54,500; 2c 2,398.00; 2d 199.8333)", () => {
  const out = run(pack.params, 500000, 12, "headOfHousehold", { certificate: {} });
  assert.equal(out.withholdingCents, 19983);
});

test("CO 2026: DR 1098 walk-through, W-4 married filing separately, weekly $900 (1c 46,800; 2b 41,300; 2c 1,817.20; 2d 34.9462)", () => {
  const out = run(pack.params, 90000, 52, "marriedSeparate", { certificate: {} });
  assert.equal(out.withholdingCents, 3495);
});

test("CO 2026: DR 1098 line 2b 'If zero or less, enter zero', single weekly $100 (1c 5,200 below the 5,500 allowance)", () => {
  const out = run(pack.params, 10000, 52, "single", { certificate: {} });
  assert.equal(out.withholdingCents, 0);
});

test("CO 2026: DR 1098 walk-through, high wages, single semimonthly $12,500 (1c 300,000; 2b 294,500; 2c 12,958.00; 2d 539.9167)", () => {
  const out = run(pack.params, 1250000, 24, "single", { certificate: {} });
  assert.equal(out.withholdingCents, 53992);
});

test("CO 2026: DR 1098 walk-through, uneven wages, single weekly $1,234.56 (1c 64,197.12; 2b 58,697.12; 2c 2,582.67328; 2d 49.6668)", () => {
  const out = run(pack.params, 123456, 52, "single", { certificate: {} });
  assert.equal(out.withholdingCents, 4967);
});

test("CO 2026: DR 1098 with DR 0004 Line 2 = $14,000 (DR 0004 Table 1, single, 1 job) and Line 3 = $10, biweekly $2,000 (2b 38,000; 2c 1,672.00; 2d 64.3077; 2e 10.00; 2f 74.31)", () => {
  const out = run(pack.params, 200000, 26, "single", {
    certificate: { annualWithholdingAllowance: 14000, additionalWithholdingCents: 1000 },
  });
  assert.equal(out.withholdingCents, 7431);
});

test("CO 2026: DR 1098 rule 1, a DR 0004 allowance of zero is used as entered, biweekly $2,000 (2b 52,000; 2c 2,288.00; 2d 88.00)", () => {
  const out = run(pack.params, 200000, 26, "single", { certificate: { annualWithholdingAllowance: 0 } });
  assert.equal(out.withholdingCents, 8800);
});

test("CO 2026: DR 1098 with DR 0004 Line 2 = $30,000 (DR 0004 Table 1, married filing jointly, 1 job), monthly $6,000 (2b 42,000; 2c 1,848.00; 2d 154.00)", () => {
  const out = run(pack.params, 600000, 12, "marriedJoint", { certificate: { annualWithholdingAllowance: 30000 } });
  assert.equal(out.withholdingCents, 15400);
});

test("CO 2026: DR 1098 Pay Period Table, every frequency (annual 1, semiannual 2, quarterly 4, daily 260)", () => {
  // Annual: 80,000 - 5,500 = 74,500 x 0.044 = 3,278.00
  assert.equal(run(pack.params, 8000000, 1, "single", { certificate: {} }).withholdingCents, 327800);
  // Semiannual: 45,000 x 2 = 90,000 - 5,500 = 84,500 x 0.044 = 3,718.00 / 2 = 1,859.00
  assert.equal(run(pack.params, 4500000, 2, "single", { certificate: {} }).withholdingCents, 185900);
  // Quarterly, married filing jointly: 30,000 x 4 = 120,000 - 11,000 = 109,000 x 0.044 = 4,796.00 / 4 = 1,199.00
  assert.equal(run(pack.params, 3000000, 4, "marriedJoint", { certificate: {} }).withholdingCents, 119900);
  // Daily: 300 x 260 = 78,000 - 5,500 = 72,500 x 0.044 = 3,190.00 / 260 = 12.2692
  assert.equal(run(pack.params, 30000, 260, "single", { certificate: {} }).withholdingCents, 1227);
});

test("CO 2026: DR 1098 rule 3, W-4 exempt claim withholds zero", () => {
  const out = run(pack.params, 200000, 26, "single", { certificate: { exempt: true } });
  assert.equal(out.withholdingCents, 0);
});

test("CO 2026: a Tax Credit Allowance is ignored because the 2026 worksheet has no such line", () => {
  const out = run(pack.params, 200000, 26, "single", { certificate: { taxCreditAllowance: 500 } });
  assert.equal(out.withholdingCents, 7869);
  assert.ok(out.assumptions.some((line) => /no such line/.test(line)));
});

// ------------------------------------------------ 2026 wizard-default mapping

test("CO 2026 default mapping: wizard single = W-4 only, no DR 0004, $5,500 allowance", () => {
  const out = run(pack.params, 200000, 26, "single");
  assert.equal(out.withholdingCents, 7869);
  assert.equal(out.detail.annualWithholdingAllowance, "5500");
  assert.ok(out.assumptions.some((line) => /No Colorado form DR 0004/.test(line)));
});

test("CO 2026 default mapping: wizard marriedJoint uses the $11,000 allowance", () => {
  const out = run(pack.params, 200000, 26, "marriedJoint");
  assert.equal(out.withholdingCents, 6938);
  assert.equal(out.detail.annualWithholdingAllowance, "11000");
});

test("CO 2026 default mapping: wizard marriedSeparate and headOfHousehold both fall under 'otherwise' ($5,500)", () => {
  assert.equal(run(pack.params, 90000, 52, "marriedSeparate").withholdingCents, 3495);
  assert.equal(run(pack.params, 500000, 12, "headOfHousehold").withholdingCents, 19983);
});

test("CO 2026 default mapping: dependents and age-65/blind counts do not change withholding without a DR 0004", () => {
  const base = run(pack.params, 200000, 26, "marriedJoint");
  const withFacts = run(pack.params, 200000, 26, "marriedJoint", { dependents: 3, age65OrBlindCount: 2 });
  assert.equal(withFacts.withholdingCents, base.withholdingCents);
  assert.ok(withFacts.assumptions.some((line) => /Dependents/.test(line)));
});

test("CO 2026: zero wages withhold zero and defaultCertificate is all blank", () => {
  assert.equal(run(pack.params, 0, 26, "single").withholdingCents, 0);
  assert.deepEqual(defaultCertificate(pack.params, { filingStatus: "single", dependents: 2, age65OrBlindCount: 1 }), {
    annualWithholdingAllowance: null,
    taxCreditAllowance: null,
    additionalWithholdingCents: 0,
    exempt: false,
  });
});

// ---------------------------------------------------------------- 2027 pack

test("CO 2027: rule pack carries the DR 1098 (11/17/26) Withholding Table and allowances", () => {
  assert.equal(pack2027.taxYear, 2027);
  assert.equal(pack2027.effectiveFrom, "2027-01-01");
  assert.deepEqual(
    pack2027.params.withholdingTable.map((row) => [row.over, row.notMoreThan, row.base, row.rate]),
    [
      [0, 25000, 0, 0.037],
      [25001, 100000, 925, 0.042],
      [100001, 500000, 4075, 0.044],
      [500001, 750000, 21675, 0.074],
      [750001, 1000000, 40175, 0.079],
      [1000001, null, 59925, 0.084],
    ]
  );
  assert.deepEqual(pack2027.params.defaultAnnualAllowance, {
    single: 5500,
    marriedJoint: 11000,
    marriedSeparate: 5500,
    headOfHousehold: 8500,
  });
});

test("CO 2027: Column D of each bracket equals the tax on the bracket below (internal check of the printed table)", () => {
  // 25,000 x 0.037 = 925; + 75,000 x 0.042 = 4,075; + 400,000 x 0.044 = 21,675;
  // + 250,000 x 0.074 = 40,175; + 250,000 x 0.079 = 59,925.
  const rows = pack2027.params.withholdingTable;
  const widthsTimesRates = [25000 * 37, 75000 * 42, 400000 * 44, 250000 * 74, 250000 * 79];
  let runningThousandths = 0;
  for (let index = 0; index < widthsTimesRates.length; index += 1) {
    runningThousandths += widthsTimesRates[index];
    assert.equal(rows[index + 1].base * 1000, runningThousandths);
  }
});

test("CO 2027: DR 1098 walk-through, bracket 2, single biweekly $2,000 (1c 52,000; 1d 5,500; 1e 46,500; 2a 925; 2b 21,499; 2c 902.958; 2d 1,827.958; 3c 70.3061)", () => {
  const out = run(pack2027.params, 200000, 26, "single", { certificate: {} });
  assert.equal(out.withholdingCents, 7031);
  assert.equal(out.detail.tentativeAnnualWithholding, "1827.958");
});

test("CO 2027: DR 1098 walk-through, head of household $8,500 allowance, monthly $5,000 (1e 51,500; 2b 26,499; 2c 1,112.958; 2d 2,037.958; 3c 169.8298)", () => {
  const out = run(pack2027.params, 500000, 12, "headOfHousehold", { certificate: {} });
  assert.equal(out.withholdingCents, 16983);
});

test("CO 2027: DR 1098 walk-through, bracket 1, married filing jointly weekly $400 (1c 20,800; 1d 11,000; 1e 9,800; 2c 362.60; 3c 6.9731)", () => {
  const out = run(pack2027.params, 40000, 52, "marriedJoint", { certificate: {} });
  assert.equal(out.withholdingCents, 697);
});

test("CO 2027: DR 1098 walk-through, married filing separately weekly $900 (1e 41,300; 2b 16,299; 2c 684.558; 2d 1,609.558; 3c 30.9530)", () => {
  const out = run(pack2027.params, 90000, 52, "marriedSeparate", { certificate: {} });
  assert.equal(out.withholdingCents, 3095);
});

test("CO 2027: DR 1098 walk-through, bracket 3, single semimonthly $10,000 (1e 234,500; 2a 4,075; 2b 134,499; 2c 5,917.956; 2d 9,992.956; 3c 416.3732)", () => {
  const out = run(pack2027.params, 1000000, 24, "single", { certificate: {} });
  assert.equal(out.withholdingCents, 41637);
});

test("CO 2027: DR 1098 walk-through, bracket 4, married filing jointly annual $600,000 (1e 589,000; 2a 21,675; 2b 88,999; 2c 6,585.926; 2d 28,260.926)", () => {
  const out = run(pack2027.params, 60000000, 1, "marriedJoint", { certificate: {} });
  assert.equal(out.withholdingCents, 2826093);
});

test("CO 2027: DR 1098 walk-through, bracket 5, single annual $800,000 (1e 794,500; 2a 40,175; 2b 44,499; 2c 3,515.421; 2d 43,690.421)", () => {
  const out = run(pack2027.params, 80000000, 1, "single", { certificate: {} });
  assert.equal(out.withholdingCents, 4369042);
});

test("CO 2027: DR 1098 walk-through, bracket 6, single monthly $100,000 (1e 1,194,500; 2a 59,925; 2b 194,499; 2c 16,337.916; 2d 76,262.916; 3c 6,355.243)", () => {
  const out = run(pack2027.params, 10000000, 12, "single", { certificate: {} });
  assert.equal(out.withholdingCents, 635524);
});

test("CO 2027: bracket edges follow Columns B and C exactly as printed (line 2b subtracts Column B)", () => {
  // 1e = 25,000 (annual wages 30,500): bracket 1, 25,000 x 0.037 = 925.00
  assert.equal(run(pack2027.params, 3050000, 1, "single", { certificate: {} }).withholdingCents, 92500);
  // 1e = 25,001: bracket 2, 925 + (25,001 - 25,001) x 0.042 = 925.00
  assert.equal(run(pack2027.params, 3050100, 1, "single", { certificate: {} }).withholdingCents, 92500);
  // 1e = 100,000: bracket 2, 925 + 74,999 x 0.042 = 4,074.958 -> 4,074.96
  assert.equal(run(pack2027.params, 10550000, 1, "single", { certificate: {} }).withholdingCents, 407496);
  // 1e = 100,001: bracket 3, 4,075 + 0 = 4,075.00
  assert.equal(run(pack2027.params, 10550100, 1, "single", { certificate: {} }).withholdingCents, 407500);
});

test("CO 2027: DR 1098 lines 3a-3e with a 2027 DR 0004 (Line 2 14,000; Line 3 tax credit allowance 500; Line 4 additional 20), biweekly $2,000 (1e 38,000; 2d 1,470.958; 3b 970.958; 3c 37.3445; 3e 57.34)", () => {
  const out = run(pack2027.params, 200000, 26, "single", {
    certificate: { annualWithholdingAllowance: 14000, taxCreditAllowance: 500, additionalWithholdingCents: 2000 },
  });
  assert.equal(out.withholdingCents, 5734);
});

test("CO 2027: line 3b 'If zero or less, enter zero' when the tax credit allowance exceeds tentative withholding", () => {
  const out = run(pack2027.params, 40000, 52, "marriedJoint", { certificate: { taxCreditAllowance: 1000 } });
  assert.equal(out.withholdingCents, 0);
});

test("CO 2027: other pay frequencies (daily 260, quarterly 4, biweekly 26)", () => {
  // Daily single $300: 1e 72,500; 925 + 47,499 x 0.042 = 2,919.958; / 260 = 11.2306
  assert.equal(run(pack2027.params, 30000, 260, "single", { certificate: {} }).withholdingCents, 1123);
  // Quarterly head of household $20,000: 1e 71,500; 925 + 46,499 x 0.042 = 2,877.958; / 4 = 719.4895
  assert.equal(run(pack2027.params, 2000000, 4, "headOfHousehold", { certificate: {} }).withholdingCents, 71949);
  // Biweekly married filing jointly $3,000: 1e 67,000; 925 + 41,999 x 0.042 = 2,688.958; / 26 = 103.4215
  assert.equal(run(pack2027.params, 300000, 26, "marriedJoint", { certificate: {} }).withholdingCents, 10342);
});

test("CO 2027 default mapping: wizard facts only, each filing status picks its line 1d amount", () => {
  assert.equal(run(pack2027.params, 200000, 26, "single").detail.annualWithholdingAllowance, "5500");
  assert.equal(run(pack2027.params, 200000, 26, "marriedSeparate").detail.annualWithholdingAllowance, "5500");
  assert.equal(run(pack2027.params, 200000, 26, "marriedJoint").detail.annualWithholdingAllowance, "11000");
  assert.equal(run(pack2027.params, 200000, 26, "headOfHousehold").detail.annualWithholdingAllowance, "8500");
  assert.equal(run(pack2027.params, 200000, 26, "single").withholdingCents, 7031);
  assert.equal(run(pack2027.params, 500000, 12, "headOfHousehold", { dependents: 2 }).withholdingCents, 16983);
});

test("CO: blank or invalid certificate entries fall back to the worksheet defaults and never throw", () => {
  const out = run(pack.params, 200000, 26, "single", {
    certificate: { annualWithholdingAllowance: -5, taxCreditAllowance: "abc", additionalWithholdingCents: 12.5 },
  });
  assert.equal(out.withholdingCents, 7869);
  const out2027 = run(pack2027.params, 200000, 26, "single", {
    certificate: { annualWithholdingAllowance: "", taxCreditAllowance: Number.NaN, additionalWithholdingCents: -100 },
  });
  assert.equal(out2027.withholdingCents, 7031);
});
