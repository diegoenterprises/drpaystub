"use strict";

// California PIT withholding - EDD Method B (Exact Calculation Method).
//
// Official sources for the expected values:
//   * "California Withholding Schedules for 2026 - Method B" (EDD, 26methb.pdf):
//     Examples A-F on pp. 2-4, Tables 1-4 on pp. 5-6, Tables 5-28 on pp. 7-10.
//   * "California Withholding Schedules for 2026 - Method A" (EDD, 26metha.pdf):
//     Examples A and B (wage bracket tables), used within a stated tolerance.
//   * "California Withholding Schedules for 2027 - Method B" (EDD, 27methb.pdf).

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/CA/formula");
const pack = require("../../services/tax-engine/states/CA/2026");
const pack2027 = require("../../services/tax-engine/states/CA/2027");
const { D } = require("../../services/tax-engine/states/_lib");

// EDD's alternative after Example E: compute on the annual tables and prorate.
const annualized = (rulePack) => ({ ...rulePack.params, calculationMethod: "annualized" });

function withhold(params, periodWagesCents, payPeriodsPerYear, filingStatus, certificate, extra = {}) {
  return compute(params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus,
    dependents: 0,
    age65OrBlindCount: 0,
    ...(certificate ? { certificate } : {}),
    ...extra,
  });
}

// ---------------------------------------------------------------------------------------
// 2026 - official Method B worked examples
// ---------------------------------------------------------------------------------------

test("CA 2026: Method B Example A (p. 2) - weekly $210, single, 1 allowance: below Table 1 $363, no tax", () => {
  const out = withhold(pack.params, 21000, 52, "single", { stateFilingStatus: "S", allowances: 1 });
  assert.equal(out.withholdingCents, 0);
  assert.equal(out.detail.lowIncomeExemption, "363.00");
  assert.equal(out.detail.lowIncomeExempt, "true");
});

test("CA 2026: Method B Example B (p. 2) - biweekly $1,600, married, 3 allowances of which 1 for estimated deductions: $2.38", () => {
  const out = withhold(pack.params, 160000, 26, "marriedJoint", {
    stateFilingStatus: "M",
    allowances: 2,
    estimatedDeductionAllowances: 1,
  });
  assert.equal(out.detail.lowIncomeExemption, "1454.00"); // Table 1
  assert.equal(out.detail.estimatedDeduction, "38.00"); // Table 2
  assert.equal(out.detail.standardDeduction, "439.00"); // Table 3
  assert.equal(out.detail.taxableIncome, "1123.00");
  assert.equal(out.detail.computedTax, "15.33"); // 2.2% x (1,123 - 852) = 5.96, + 9.37
  assert.equal(out.detail.exemptionAllowanceCredit, "12.95"); // Table 4, two regular allowances
  assert.equal(out.withholdingCents, 238);
});

test("CA 2026: Method B Example C (p. 3) - monthly $5,100, married, 5 allowances: $0.82", () => {
  const out = withhold(pack.params, 510000, 12, "marriedJoint", { stateFilingStatus: "M", allowances: 5 });
  assert.equal(out.detail.taxableIncome, "4149.00");
  assert.equal(out.detail.computedTax, "70.95"); // 2.2% x (4,149 - 1,848) = 50.62, + 20.33
  assert.equal(out.detail.exemptionAllowanceCredit, "70.13");
  assert.equal(out.withholdingCents, 82);
});

test("CA 2026: Method B Example D (p. 3) - weekly $950, unmarried head of household, 3 allowances: $1.69", () => {
  const out = withhold(pack.params, 95000, 52, "headOfHousehold", { stateFilingStatus: "H", allowances: 3 });
  assert.equal(out.detail.taxableIncome, "731.00");
  assert.equal(out.detail.computedTax, "11.40"); // 2.2% x (731 - 426) = 6.71, + 4.69
  assert.equal(out.detail.exemptionAllowanceCredit, "9.71");
  assert.equal(out.withholdingCents, 169);
});

test("CA 2026: Method B Example E (p. 4) - semi-monthly $2,400, married, 4 allowances, annualized: $4.13", () => {
  const out = withhold(annualized(pack), 240000, 24, "marriedJoint", { stateFilingStatus: "M", allowances: 4 });
  assert.equal(out.detail.annualWages, "57600.00");
  assert.equal(out.detail.taxableIncome, "46188.00");
  assert.equal(out.detail.computedTax, "772.40"); // 2.2% x (46,188 - 22,158) = 528.66, + 243.74
  assert.equal(out.detail.exemptionAllowanceCredit, "673.20");
  assert.equal(out.detail.annualTax, "99.20");
  assert.equal(out.withholdingCents, 413); // 99.20 / 24
});

test("CA 2026: Method B Example F (p. 4) - annual $57,000 paid monthly, married, 4 allowances, annualized: $7.17", () => {
  const out = withhold(annualized(pack), 475000, 12, "marriedJoint", { stateFilingStatus: "M", allowances: 4 });
  assert.equal(out.detail.taxableIncome, "45588.00");
  assert.equal(out.detail.computedTax, "759.20"); // 2.2% x (45,588 - 22,158) = 515.46, + 243.74
  assert.equal(out.detail.annualTax, "86.00");
  assert.equal(out.withholdingCents, 717); // 86.00 / 12
});

test("CA 2026: Examples E and F on the default payroll-period tables stay within 2 cents of the annualized figures", () => {
  assert.equal(pack.params.calculationMethod, "payroll-period-tables");
  assert.equal(pack2027.params.calculationMethod, "payroll-period-tables");
  // Semi-monthly: 2,400 - 476 = 1,924; 2.2% x (1,924 - 924) = 22.00, + 10.16 = 32.16; - 28.05 = 4.11
  const e = withhold(pack.params, 240000, 24, "marriedJoint", { stateFilingStatus: "M", allowances: 4 });
  assert.equal(e.withholdingCents, 411);
  // Monthly: 4,750 - 951 = 3,799; 2.2% x (3,799 - 1,848) = 42.92, + 20.33 = 63.25; - 56.10 = 7.15
  const f = withhold(pack.params, 475000, 12, "marriedJoint", { stateFilingStatus: "M", allowances: 4 });
  assert.equal(f.withholdingCents, 715);
});

// ---------------------------------------------------------------------------------------
// 2026 - official table values
// ---------------------------------------------------------------------------------------

test("CA 2026: Table 4 note (p. 6) - married, 15 allowances, weekly: tax credit $48.60 (15 x $3.24)", () => {
  // Weekly wages $3,017 -> taxable $2,798, the top of the 8.8% row of Table 24:
  // 8.8% x (2,798 - 2,214) = 51.39, + 84.16 = 135.55 (the "plus" printed on the next row).
  const out = withhold(pack.params, 301700, 52, "marriedJoint", { stateFilingStatus: "M", allowances: 15 });
  assert.equal(out.detail.computedTax, "135.55");
  assert.equal(out.detail.exemptionAllowanceCredit, "48.60");
  assert.equal(out.withholdingCents, 8695);
});

test("CA 2026: Table 2 note (p. 5) - more than 10 additional allowances multiply the one-allowance amount", () => {
  // 12 additional allowances, monthly: 12 x $83 = $996.
  const out = withhold(pack.params, 800000, 12, "single", {
    stateFilingStatus: "S",
    allowances: 1,
    estimatedDeductionAllowances: 12,
  });
  assert.equal(out.detail.estimatedDeduction, "996.00");
});

test("CA 2026: Table 5 (annual, single) - taxable income $1,000,000 gives the printed accumulated tax $114,220.27", () => {
  // Annual wages $1,005,706 less the $5,706 standard deduction, no allowances.
  const out = withhold(pack.params, 100570600, 1, "single", { stateFilingStatus: "S", allowances: 0 });
  assert.equal(out.detail.taxableIncome, "1000000.00");
  assert.equal(out.detail.bracketOver, "742953.00"); // "over $742,953 but not over $1,000,000"
  assert.equal(out.withholdingCents, 11422027);
  // One dollar more falls in the 14.63% row: 0.1463 -> 0.15 + 114,220.27.
  const next = withhold(pack.params, 100570700, 1, "single", { stateFilingStatus: "S", allowances: 0 });
  assert.equal(next.detail.bracketOver, "1000000.00");
  assert.equal(next.withholdingCents, 11422042);
});

test("CA 2026: Table 21 (monthly, married) - taxable income $123,826 gives the printed accumulated tax $13,685.78", () => {
  // Monthly wages $124,777 less the $951 standard deduction; two allowances credit $28.05.
  const out = withhold(pack.params, 12477700, 12, "marriedJoint", { stateFilingStatus: "M", allowances: 2 });
  assert.equal(out.detail.computedTax, "13685.78");
  assert.equal(out.withholdingCents, 1365773);
});

test("CA 2026: Table 28 (biweekly, head of household) - taxable income $38,862 gives the printed accumulated tax $4,128.22", () => {
  // Biweekly wages $39,301 less the $439 standard deduction; one allowance credit $6.47.
  const out = withhold(pack.params, 3930100, 26, "headOfHousehold", { stateFilingStatus: "H", allowances: 1 });
  assert.equal(out.detail.computedTax, "4128.22");
  assert.equal(out.withholdingCents, 412175);
});

test("CA 2026: Tables 8, 12 and 14 (daily, quarterly, semi-annual) - bracket tops reproduce the printed accumulated tax", () => {
  // Daily, single: wages $302 - $22 = $280 -> $13.58 (Table 8).
  const daily = withhold(pack.params, 30200, 260, "single", { stateFilingStatus: "S", allowances: 0 });
  assert.equal(daily.withholdingCents, 1358);
  // Quarterly, married, 2 allowances: $39,215 - $2,853 = $36,362 -> $1,761.06 (Table 12), - $84.15.
  const quarterly = withhold(pack.params, 3921500, 4, "marriedJoint", { stateFilingStatus: "M", allowances: 2 });
  assert.equal(quarterly.detail.computedTax, "1761.06");
  assert.equal(quarterly.withholdingCents, 167691);
  // Semi-annual, single, 1 allowance: $39,215 - $2,853 = $36,362 -> $1,761.06 (Table 14), - $84.15.
  const semiannual = withhold(pack.params, 3921500, 2, "single", { stateFilingStatus: "S", allowances: 1 });
  assert.equal(semiannual.detail.computedTax, "1761.06");
  assert.equal(semiannual.withholdingCents, 167691);
});

test("CA 2026: Tables 1 and 3 - married with 0 or 1 regular allowances uses the single column", () => {
  // Biweekly $1,000, married, 1 allowance: Table 1 $727 (not $1,454), Table 3 $219 (not $439).
  // 1,000 - 219 = 781 on Table 27 (married): 1.1% x 781 = 8.59; - 6.47 = 2.12.
  const one = withhold(pack.params, 100000, 26, "marriedJoint", { stateFilingStatus: "M", allowances: 1 });
  assert.equal(one.detail.lowIncomeExemption, "727.00");
  assert.equal(one.detail.standardDeduction, "219.00");
  assert.equal(one.withholdingCents, 212);
  // With 2 allowances the same wages are under the $1,454 low income exemption.
  const two = withhold(pack.params, 100000, 26, "marriedJoint", { stateFilingStatus: "M", allowances: 2 });
  assert.equal(two.withholdingCents, 0);
  // Step 1 is "less than, or equal to": wages equal to the Table 1 amount are exempt.
  const atLimit = withhold(pack.params, 72700, 26, "single", { stateFilingStatus: "S", allowances: 0 });
  assert.equal(atLimit.withholdingCents, 0);
  // One cent over: 727.01 - 219 = 508.01 on Table 26: 2.2% x 82.01 = 1.80, + 4.69 = 6.49.
  const over = withhold(pack.params, 72701, 26, "single", { stateFilingStatus: "S", allowances: 0 });
  assert.equal(over.withholdingCents, 649);
});

// ---------------------------------------------------------------------------------------
// 2026 - Method A worked examples (wage bracket tables), within tolerance
// ---------------------------------------------------------------------------------------
// Method A reads one amount for a whole wage bracket, so it cannot equal the exact
// calculation at a wage inside the bracket. The two can differ by at most the bracket
// width times the marginal rate (2.2% here), plus rounding.

test("CA 2026: Method A Example A - weekly $900, married, 5 allowances of which 3 for estimated deductions: $2.72 from the $840-$860 bracket", () => {
  const out = withhold(pack.params, 90000, 52, "marriedJoint", {
    stateFilingStatus: "M",
    allowances: 2,
    estimatedDeductionAllowances: 3,
  });
  assert.equal(out.detail.estimatedDeduction, "58.00"); // Table 2, as in the example
  // Exact: 900 - 58 - 219 = 623; 2.2% x (623 - 426) = 4.33, + 4.69 = 9.02; - 6.47 = 2.55.
  assert.equal(out.withholdingCents, 255);
  const toleranceCents = 46; // $20 bracket x 2.2% = 44 cents, + 2 cents rounding
  assert.ok(Math.abs(out.withholdingCents - 272) <= toleranceCents);
});

test("CA 2026: Method A Example B - monthly $3,500, married, 6 allowances of which 4 for estimated deductions: $0.86 from the $3,160-$3,220 bracket", () => {
  const out = withhold(pack.params, 350000, 12, "marriedJoint", {
    stateFilingStatus: "M",
    allowances: 2,
    estimatedDeductionAllowances: 4,
  });
  assert.equal(out.detail.estimatedDeduction, "333.00"); // Table 2, as in the example
  // Exact: 3,500 - 333 - 951 = 2,216; 2.2% x (2,216 - 1,848) = 8.10, + 20.33 = 28.43; - 28.05 = 0.38.
  assert.equal(out.withholdingCents, 38);
  const toleranceCents = 134; // $60 bracket x 2.2% = 132 cents, + 2 cents rounding
  assert.ok(Math.abs(out.withholdingCents - 86) <= toleranceCents);
});

// ---------------------------------------------------------------------------------------
// 2026 - wizard facts only (default DE 4 mapping)
// ---------------------------------------------------------------------------------------

test("CA 2026 wizard: single, no dependents -> Single schedule, 1 allowance", () => {
  assert.deepEqual(defaultCertificate(pack.params, { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 }), {
    stateFilingStatus: "S",
    allowances: 1,
    estimatedDeductionAllowances: 0,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  // Biweekly $2,500: 2,500 - 219 = 2,281; 8.8% x (2,281 - 2,214) = 5.90, + 84.16 = 90.06; - 6.47 = 83.59.
  const out = compute(pack.params, { periodWagesCents: 250000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(out.withholdingCents, 8359);
  assert.ok(out.assumptions.length >= 3);
});

test("CA 2026 wizard: married filing jointly with 2 dependents -> Married schedule, 4 allowances", () => {
  // Monthly $6,000: 6,000 - 951 = 5,049; 4.4% x (5,049 - 4,376) = 29.61, + 75.95 = 105.56; - 56.10 = 49.46.
  const out = compute(pack.params, { periodWagesCents: 600000, payPeriodsPerYear: 12, filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 0 });
  assert.equal(out.detail.de4FilingStatus, "M");
  assert.equal(out.detail.regularAllowances, "4");
  assert.equal(out.withholdingCents, 4946);
});

test("CA 2026 wizard: married filing jointly, no dependents -> 2 allowances (self and spouse)", () => {
  // Weekly $1,000: 1,000 - 219 = 781; 2.2% x (781 - 426) = 7.81, + 4.69 = 12.50; - 6.47 = 6.03.
  const out = compute(pack.params, { periodWagesCents: 100000, payPeriodsPerYear: 52, filingStatus: "marriedJoint", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(out.detail.regularAllowances, "2");
  assert.equal(out.detail.table1And3Column, "marriedTwoOrMore");
  assert.equal(out.withholdingCents, 603);
});

test("CA 2026 wizard: head of household with 1 dependent -> Head of Household schedule, 2 allowances", () => {
  // Weekly $1,500: 1,500 - 219 = 1,281; 4.4% x (1,281 - 1,010) = 11.92, + 17.54 = 29.46; - 6.47 = 22.99.
  const out = compute(pack.params, { periodWagesCents: 150000, payPeriodsPerYear: 52, filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 0 });
  assert.equal(out.detail.de4FilingStatus, "H");
  assert.equal(out.detail.regularAllowances, "2");
  assert.equal(out.withholdingCents, 2299);
});

test("CA 2026 wizard: married filing separately uses the Single schedule", () => {
  // Semi-monthly $3,000: 3,000 - 238 = 2,762; 8.8% x (2,762 - 2,398) = 32.03, + 91.12 = 123.15; - 7.01 = 116.14.
  const separate = compute(pack.params, { periodWagesCents: 300000, payPeriodsPerYear: 24, filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 0 });
  const single = compute(pack.params, { periodWagesCents: 300000, payPeriodsPerYear: 24, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(separate.detail.de4FilingStatus, "S");
  assert.equal(separate.withholdingCents, 11614);
  assert.equal(separate.withholdingCents, single.withholdingCents);
});

test("CA 2026 wizard: age-65/blind count becomes DE 4 blindness allowances, limited to one (two with a spouse)", () => {
  // Single, biweekly $2,500, one blindness allowance -> 2 allowances: 90.06 - 12.95 = 77.11.
  const one = compute(pack.params, { periodWagesCents: 250000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 1 });
  assert.equal(one.detail.regularAllowances, "2");
  assert.equal(one.withholdingCents, 7711);
  const two = compute(pack.params, { periodWagesCents: 250000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 2 });
  assert.equal(two.detail.regularAllowances, "2");
  const joint = compute(pack.params, { periodWagesCents: 250000, payPeriodsPerYear: 26, filingStatus: "marriedJoint", dependents: 0, age65OrBlindCount: 3 });
  assert.equal(joint.detail.regularAllowances, "4");
});

test("CA 2026: exempt, additional withholding and zero wages", () => {
  const base = { periodWagesCents: 250000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.equal(compute(pack.params, { ...base, certificate: { exempt: true } }).withholdingCents, 0);
  assert.equal(compute(pack.params, { ...base, certificate: { additionalWithholdingCents: 2500 } }).withholdingCents, 8359 + 2500);
  assert.equal(compute(pack.params, { ...base, periodWagesCents: 0, certificate: { additionalWithholdingCents: 2500 } }).withholdingCents, 0);
  assert.throws(() => compute(pack.params, { ...base, certificate: { stateFilingStatus: "X" } }), TypeError);
});

// ---------------------------------------------------------------------------------------
// 2027 - official Method B worked examples and table values
// ---------------------------------------------------------------------------------------

test("CA 2027: Method B Example A (p. 2) - weekly $210, single, 1 allowance: below Table 1 $376, no tax", () => {
  const out = withhold(pack2027.params, 21000, 52, "single", { stateFilingStatus: "S", allowances: 1 });
  assert.equal(out.detail.lowIncomeExemption, "376.00");
  assert.equal(out.withholdingCents, 0);
});

test("CA 2027: Method B Example B (p. 2) - biweekly $1,600, married, 3 allowances of which 1 for estimated deductions: $1.33", () => {
  const out = withhold(pack2027.params, 160000, 26, "marriedJoint", {
    stateFilingStatus: "M",
    allowances: 2,
    estimatedDeductionAllowances: 1,
  });
  assert.equal(out.detail.taxableIncome, "1108.00"); // 1,600 - 38 - 454
  assert.equal(out.detail.computedTax, "14.70"); // 2.2% x (1,108 - 880) = 5.02, + 9.68
  assert.equal(out.detail.exemptionAllowanceCredit, "13.37");
  assert.equal(out.withholdingCents, 133);
});

test("CA 2027: Method B Example C (p. 3) - monthly $5,500, married, 5 allowances: $5.97", () => {
  const out = withhold(pack2027.params, 550000, 12, "marriedJoint", { stateFilingStatus: "M", allowances: 5 });
  assert.equal(out.detail.taxableIncome, "4517.00"); // 5,500 - 983
  assert.equal(out.detail.computedTax, "78.39"); // 2.2% x (4,517 - 1,908) = 57.40, + 20.99
  assert.equal(out.withholdingCents, 597);
});

test("CA 2027: Method B Example D (p. 3) - weekly $950, unmarried head of household, 3 allowances: $1.02", () => {
  const out = withhold(pack2027.params, 95000, 52, "headOfHousehold", { stateFilingStatus: "H", allowances: 3 });
  assert.equal(out.detail.taxableIncome, "723.00"); // 950 - 227
  assert.equal(out.detail.computedTax, "11.05"); // 2.2% x (723 - 441) = 6.20, + 4.85
  assert.equal(out.withholdingCents, 102);
});

test("CA 2027: Method B Example E (p. 4) - semi-monthly $2,400, married, 4 allowances, annualized: $2.52", () => {
  const out = withhold(annualized(pack2027), 240000, 24, "marriedJoint", { stateFilingStatus: "M", allowances: 4 });
  assert.equal(out.detail.taxableIncome, "45800.00"); // 57,600 - 11,800
  assert.equal(out.detail.computedTax, "755.57"); // 2.2% x (45,800 - 22,912) = 503.54, + 252.03
  assert.equal(out.detail.annualTax, "60.37"); // - 695.20
  assert.equal(out.withholdingCents, 252);
});

test("CA 2027: Method B Example F (p. 4) - annual $57,000 paid monthly, married, 4 allowances, annualized: $3.93", () => {
  const out = withhold(annualized(pack2027), 475000, 12, "marriedJoint", { stateFilingStatus: "M", allowances: 4 });
  assert.equal(out.detail.computedTax, "742.37"); // 2.2% x (45,200 - 22,912) = 490.34, + 252.03
  assert.equal(out.detail.annualTax, "47.17");
  assert.equal(out.withholdingCents, 393);
});

test("CA 2027: Table 4 note (p. 6) - married, 15 allowances, weekly: tax credit $50.10 (15 x $3.34)", () => {
  // Weekly wages $3,119 -> taxable $2,892, the top of the 8.8% row of Table 24:
  // 8.8% x (2,892 - 2,288) = 53.15, + 86.95 = 140.10 (the "plus" printed on the next row).
  const out = withhold(pack2027.params, 311900, 52, "marriedJoint", { stateFilingStatus: "M", allowances: 15 });
  assert.equal(out.detail.computedTax, "140.10");
  assert.equal(out.detail.exemptionAllowanceCredit, "50.10");
  assert.equal(out.withholdingCents, 9000);
});

test("CA 2027: Tables 5 and 7 (annual) - top bracket thresholds reproduce the printed accumulated tax", () => {
  // Single: taxable $1,000,000 -> $113,503.58 (wages $1,005,900 less $5,900).
  const single = withhold(pack2027.params, 100590000, 1, "single", { stateFilingStatus: "S", allowances: 0 });
  assert.equal(single.withholdingCents, 11350358);
  // Head of household: taxable $1,034,000 -> $109,900.85 (wages $1,045,800 less $11,800).
  const hoh = withhold(pack2027.params, 104580000, 1, "headOfHousehold", { stateFilingStatus: "H", allowances: 0 });
  assert.equal(hoh.withholdingCents, 10990085);
});

test("CA 2027 wizard: same default mapping, 2027 tables", () => {
  // Single, biweekly $2,500: 2,500 - 227 = 2,273; 6.6% x (2,273 - 1,648) = 41.25, + 44.71 = 85.96; - 6.68 = 79.28.
  const out = compute(pack2027.params, { periodWagesCents: 250000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(out.withholdingCents, 7928);
});

// ---------------------------------------------------------------------------------------
// Rule pack integrity (both years)
// ---------------------------------------------------------------------------------------

test("CA rule packs: every accumulated 'plus' amount follows from the rows above it, and Tables 1-4 follow from the annual column", () => {
  for (const rulePack of [pack, pack2027]) {
    const periods = rulePack.params.payrollPeriods;
    const annual = periods[1];
    const oneAllowance = annual.exemptionAllowanceCredit[1];
    for (const [periodsPerYear, period] of Object.entries(periods)) {
      const where = `${rulePack.taxYear} / ${periodsPerYear} per year`;
      for (const status of ["S", "M", "H"]) {
        const rows = period.taxRateTables[status];
        assert.equal(rows.length, 10, where);
        assert.equal(rows[0].over, 0, where);
        assert.equal(rows[0].base, 0, where);
        assert.equal(rows[9].upTo, null, where);
        for (let i = 1; i < rows.length; i += 1) {
          assert.equal(rows[i].over, rows[i - 1].upTo, `${where} ${status} row ${i}`);
          // plus(i) = plus(i-1) + rate(i-1) x bracket width, to within half a cent
          const chained = D(rows[i - 1].base).plus(D(rows[i].over).minus(rows[i - 1].over).times(rows[i - 1].rate));
          assert.ok(chained.minus(rows[i].base).abs().lte(0.005), `${where} ${status} row ${i}`);
        }
      }
      for (const column of ["single", "marriedZeroOrOne", "marriedTwoOrMore", "headOfHousehold"]) {
        assert.ok(D(annual.lowIncomeExemption[column]).div(periodsPerYear).roundToDollar().eq(period.lowIncomeExemption[column]), `${where} Table 1 ${column}`);
        assert.ok(D(annual.standardDeduction[column]).div(periodsPerYear).roundToDollar().eq(period.standardDeduction[column]), `${where} Table 3 ${column}`);
      }
      assert.equal(period.estimatedDeduction.length, 11, where);
      assert.equal(period.exemptionAllowanceCredit.length, 11, where);
      for (let n = 0; n <= 10; n += 1) {
        assert.ok(D(1000).times(n).div(periodsPerYear).roundToDollar().eq(period.estimatedDeduction[n]), `${where} Table 2 n=${n}`);
        assert.ok(D(oneAllowance).times(n).div(periodsPerYear).round(2).eq(period.exemptionAllowanceCredit[n]), `${where} Table 4 n=${n}`);
      }
    }
  }
});
