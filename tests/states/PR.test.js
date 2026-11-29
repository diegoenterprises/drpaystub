"use strict";

// Puerto Rico withholding tests.
//
// Source of every "official example" below: Departamento de Hacienda, "Withholding of
// Income Tax at Source on Wages - Employer's Guide" (Retención en el origen de la
// contribución sobre ingresos en el caso de salarios - Instrucciones a los patronos),
// tables applicable to wages paid after December 31, 2016, read on 2026-11-29. The
// guide has no wage-bracket tables: it prescribes the percentage method only
// (Appendix 1 exemptions, Appendix 2 percentage tables), so the remaining tests apply
// one printed Appendix 2 row to a stated amount and say so in their titles.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/PR/formula");
const pack = require("../../services/tax-engine/states/PR/2026");

const cents = (dollars) => Math.round(dollars * 100);

function withhold(wages, payPeriodsPerYear, filingStatus, certificate, extra = {}) {
  return compute(pack.params, {
    periodWagesCents: cents(wages),
    payPeriodsPerYear,
    filingStatus,
    dependents: 0,
    age65OrBlindCount: 0,
    ...(certificate ? { certificate } : {}),
    ...extra,
  });
}

test("PR 2026 pack: identity and the annual rows of Appendix 1 and Appendix 2", () => {
  assert.equal(pack.stateCode, "PR");
  assert.equal(pack.stateName, "PUERTO RICO");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.effectiveFrom, "2026-01-01");
  assert.equal(pack.hasWageIncomeTax, true);
  assert.deepEqual(pack.params.exemptions.annual, {
    individualComplete: 3500,
    marriedComplete: 7000,
    marriedHalf: 3500,
    veteran: 1500,
    dependent: 2500,
    allowance: 500,
    dependentHalf: 1250,
  });
  assert.deepEqual(pack.params.percentageTables.annual, [
    { upTo: 9000, rate: 0, minus: 0 },
    { upTo: 25000, rate: 0.07, minus: 630 },
    { upTo: 41500, rate: 0.14, minus: 2380 },
    { upTo: 61500, rate: 0.25, minus: 6945 },
    { upTo: null, rate: 0.33, minus: 11865 },
  ]);
  // Every pay frequency of the contract has its own printed row and table.
  for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
    const key = pack.params.payrollPeriods[periods];
    assert.ok(pack.params.exemptions[key], `Appendix 1 row for ${periods}`);
    assert.equal(pack.params.percentageTables[key].length, 5, `Appendix 2 table for ${periods}`);
  }
});

test("PR 2026: official example A, Withholding Tables (guide p. 4): single, monthly $2,200, 9 allowances -> $54.91", () => {
  const out = withhold(2200, 12, "single", { personalExemption: "individualComplete", allowances: 9 });
  // Printed: exemption $292.00 + 9 x $41.50 = $665.50; $1,534.50 x .07 = $107.41; less $52.50.
  assert.equal(out.detail.withholdingExemption, "665.50");
  assert.equal(out.detail.amountOfWages, "1534.50");
  assert.equal(out.detail.percentageProduct, "107.41");
  assert.equal(out.detail.lessAppendix2, "52.50");
  assert.equal(out.withholdingCents, 5491);
});

test("PR 2026: official example B, Withholding Tables (guide p. 4): 22-year-old single, monthly $2,200, age 16-26 exemption -> $0.00", () => {
  const out = withhold(2200, 12, "single", { youthExemption: true });
  assert.equal(out.withholdingCents, 0);
  // Same certificate once the year's wages have passed $40,000: the whole pay is subject again.
  const later = withhold(2200, 12, "single", { youthExemption: true }, { ytdWagesCents: cents(40000) });
  assert.equal(later.withholdingCents, withhold(2200, 12, "single").withholdingCents);
});

test("PR 2026: official example X, Alternative Withholding (guide p. 6): married joint, 2 dependents, 2 allowances, semimonthly $1,000 -> $5.76", () => {
  const out = withhold(1000, 24, "marriedJoint", {
    personalExemption: "marriedComplete",
    dependents: 2,
    allowances: 2,
  });
  // Printed: $292.00 + 2 x $104 + 2 x $21 = $542.00; $458.00 x .07 = $32.06; less $26.30.
  assert.equal(out.detail.withholdingExemption, "542.00");
  assert.equal(out.detail.percentageProduct, "32.06");
  assert.equal(out.withholdingCents, 576);
});

test("PR 2026: official example A, Supplementary Salaries (guide p. 9): single, monthly salary $2,000 + $2,200 commissions, 19 allowances -> $238.43", () => {
  const out = withhold(4200, 12, "single", { personalExemption: "individualComplete", allowances: 19 });
  // Printed: $292.00 + 19 x $41.50 = $1,080.50; $3,119.50 x .14 = $436.73; less $198.30.
  assert.equal(out.detail.withholdingExemption, "1080.50");
  assert.equal(out.detail.percentageProduct, "436.73");
  assert.equal(out.withholdingCents, 23843);
});

test("PR 2026: official example B, Supplementary Salaries (guide p. 10): individual taxpayer, 3 dependents, weekly $550 -> $11.63 and $640 -> $17.93", () => {
  const certificate = { personalExemption: "individualComplete", dependents: 3 };
  // Printed: $67.00 + 3 x $48 = $211.00; $429.00 x .07 = $30.03; less $12.10 = $17.93;
  // tax previously withheld on the $550 salary $11.63.
  assert.equal(withhold(550, 52, "single", certificate).withholdingCents, 1163);
  assert.equal(withhold(640, 52, "single", certificate).withholdingCents, 1793);
});

test("PR 2026: official example C, Supplementary Salaries (guide pp. 11-12): married joint, 1 dependent, monthly $1,950 -> $28.63 and $2,450 -> $63.63", () => {
  const certificate = { personalExemption: "marriedComplete", dependents: 1 };
  // Printed: $583.00 + $208.00 = $791.00; $1,659.00 x .07 = $116.13; less $52.50 = $63.63;
  // tax previously withheld on each $1,950 salary $28.63.
  assert.equal(withhold(1950, 12, "marriedJoint", certificate).withholdingCents, 2863);
  assert.equal(withhold(2450, 12, "marriedJoint", certificate).withholdingCents, 6363);
});

test("PR 2026: official example D, Supplementary Salaries (guide pp. 13-14), annual basis: married joint, 1 dependent, 9 allowances", () => {
  const certificate = { personalExemption: "marriedComplete", dependents: 1, allowances: 9 };
  // Printed columns: annual exemption $14,000.00; tax on annual basis (Col. 6).
  const rows = [
    [21600, 0],
    [31600, 602.0],
    [37600, 1022.0],
    [45600, 2044.0],
  ];
  for (const [annualWages, tax] of rows) {
    const out = withhold(annualWages, 1, "marriedJoint", certificate);
    assert.equal(out.detail.withholdingExemption, "14000.00");
    assert.equal(out.withholdingCents, cents(tax), `annual wages $${annualWages}`);
  }
});

test("PR 2026: Appendix 2 rows applied to stated amounts (not printed examples): high wages and the remaining pay frequencies", () => {
  const individual = { personalExemption: "individualComplete" };
  // Biweekly, top row: $5,000 - $135 = $4,865.00; x .33 = $1,605.45; less $456.30.
  assert.equal(withhold(5000, 26, "single", individual).withholdingCents, 114915);
  // Weekly, 25% row: $1,100 - $67 = $1,033.00; x .25 = $258.25; less $133.60.
  assert.equal(withhold(1100, 52, "single", individual).withholdingCents, 12465);
  // Monthly, top row: $10,000 - $292 = $9,708.00; x .33 = $3,203.64; less $988.70.
  assert.equal(withhold(10000, 12, "single", individual).withholdingCents, 221494);
  // Quarterly, 25% row: $12,000 - $875 = $11,125.00; x .25 = $2,781.25; less $1,736.30.
  assert.equal(withhold(12000, 4, "single", individual).withholdingCents, 104495);
  // Semiannual, 14% row: $20,000 - $1,750 = $18,250.00; x .14 = $2,555.00; less $1,190.00.
  assert.equal(withhold(20000, 2, "single", individual).withholdingCents, 136500);
  // Daily or miscellaneous, 25% row: $200 - $14 = $186.00; x .25 = $46.50; less $27.80.
  assert.equal(withhold(200, 260, "single", individual).withholdingCents, 1870);
  // Annual, top row: $250,000 - $3,500 = $246,500.00; x .33 = $81,345.00; less $11,865.00.
  assert.equal(withhold(250000, 1, "single", individual).withholdingCents, 6948000);
});

test("PR 2026: amounts at or below the first Appendix 2 limit withhold nothing; zero wages withhold nothing", () => {
  // Weekly: $240.10 - $67 = $173.10, the 0% row ("up to 173.10").
  assert.equal(withhold(240.1, 52, "single").withholdingCents, 0);
  // One cent more enters the 7% row: $173.11 x .07 = $12.11 (cut to cents); less $12.10.
  assert.equal(withhold(240.11, 52, "single").withholdingCents, 1);
  assert.equal(withhold(0, 26, "marriedJoint").withholdingCents, 0);
});

test("PR 2026: certificate options: None, veteran, joint-custody dependents, additional withholding, MSRRA election", () => {
  // Monthly $2,200, no personal exemption (Appendix 1 footnote: $0.00): $2,200 x .14 = $308.00; less $198.30.
  assert.equal(withhold(2200, 12, "single", { personalExemption: "none" }).withholdingCents, 10970);
  // Veteran adds $125.00 a month: $2,200 - $417 = $1,783.00; x .07 = $124.81; less $52.50.
  assert.equal(
    withhold(2200, 12, "single", { personalExemption: "individualComplete", veteran: true }).withholdingCents,
    7231
  );
  // One dependent under joint custody (half, $104.00): $2,200 - $396 = $1,804.00; x .07 = $126.28; less $52.50.
  assert.equal(
    withhold(2200, 12, "single", { personalExemption: "individualComplete", dependentsHalf: 1 }).withholdingCents,
    7378
  );
  // Part D: $25.00 more each pay period on top of the $81.06 table tax.
  assert.equal(
    withhold(2200, 12, "single", { additionalWithholdingCents: 2500 }).withholdingCents,
    8106 + 2500
  );
  assert.equal(withhold(2200, 12, "single", { exempt: true }).withholdingCents, 0);
});

test("PR 2026 wizard facts only: single, monthly $2,200 -> individual taxpayer, complete personal exemption", () => {
  const out = compute(pack.params, {
    periodWagesCents: cents(2200),
    payPeriodsPerYear: 12,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  // $2,200 - $292 = $1,908.00; x .07 = $133.56; less $52.50.
  assert.equal(out.withholdingCents, 8106);
  assert.equal(out.detail.personalExemptionClaimed, "individualComplete");
  assert.ok(out.assumptions.length > 0);
});

test("PR 2026 wizard facts only: marriedJoint with 1 dependent reproduces official example C ($1,950 monthly -> $28.63)", () => {
  const out = compute(pack.params, {
    periodWagesCents: cents(1950),
    payPeriodsPerYear: 12,
    filingStatus: "marriedJoint",
    dependents: 1,
    age65OrBlindCount: 0,
  });
  assert.equal(out.withholdingCents, 2863);
  assert.equal(out.detail.personalExemptionClaimed, "marriedComplete");
});

test("PR 2026 wizard facts only: headOfHousehold with 3 dependents reproduces official example B ($640 weekly -> $17.93)", () => {
  const out = compute(pack.params, {
    periodWagesCents: cents(640),
    payPeriodsPerYear: 52,
    filingStatus: "headOfHousehold",
    dependents: 3,
    age65OrBlindCount: 0,
  });
  assert.equal(out.withholdingCents, 1793);
  assert.equal(out.detail.personalExemptionClaimed, "individualComplete");
});

test("PR 2026 wizard facts only: marriedSeparate uses half the personal exemption and half dependents; age 65 / blind count is ignored", () => {
  const input = {
    periodWagesCents: cents(1500),
    payPeriodsPerYear: 26,
    filingStatus: "marriedSeparate",
    dependents: 2,
    age65OrBlindCount: 0,
  };
  const out = compute(pack.params, input);
  // Biweekly: $135.00 + 2 x $48.00 = $231.00; $1,269.00 x .14 = $177.66; less $91.50.
  assert.equal(out.detail.withholdingExemption, "231.00");
  assert.equal(out.withholdingCents, 8616);
  assert.deepEqual(defaultCertificate(pack.params, input), {
    personalExemption: "marriedHalf",
    veteran: false,
    dependents: 0,
    dependentsHalf: 2,
    allowances: 0,
    additionalWithholdingCents: 0,
    youthExemption: false,
    exempt: false,
  });
  const older = compute(pack.params, { ...input, age65OrBlindCount: 2 });
  assert.equal(older.withholdingCents, out.withholdingCents);
});
