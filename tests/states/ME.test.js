"use strict";

// Maine withholding tests.
//
// Official figures come from Maine Revenue Services' "Withholding Tables for
// Individual Income Tax" booklet for 2026, percentage method (Steps 1-6,
// Examples 1-3) and the SINGLE - WEEKLY wage bracket table:
//   * edition "Revised: October 2025" — in force from January 1, 2026;
//   * edition "Revised: August 2026" — higher standard deduction amounts and
//     the 2% income tax surcharge (Note (1) under the rate schedules).
// Surcharge spot values are cross-checked against USDA National Finance Center
// bulletin NFC-26-1787745725, which prints the same rule as a 9.15% row.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/ME/formula");
const packs = require("../../services/tax-engine/states/ME/2026");

const january = packs.find((pack) => pack.effectiveFrom === "2026-01-01");
const august = packs.find((pack) => pack.effectiveFrom === "2026-08-01");

function withhold(pack, periodWagesCents, payPeriodsPerYear, stateFilingStatus, allowances, extra = {}) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { stateFilingStatus, allowances, ...extra },
  });
}

test("ME 2026: two complete rule packs, January 1 and the August 2026 revision", () => {
  assert.equal(packs.length, 2);
  for (const pack of packs) {
    assert.equal(pack.stateCode, "ME");
    assert.equal(pack.stateName, "MAINE");
    assert.equal(pack.taxYear, 2026);
    assert.equal(pack.params.allowanceValue, 5300);
  }
  assert.equal(january.params.standardDeduction.S.amount, 12450);
  assert.equal(january.params.standardDeduction.M.amount, 27750);
  assert.equal(january.params.surcharge, null);
  assert.equal(august.params.standardDeduction.S.amount, 12850);
  assert.equal(august.params.standardDeduction.M.amount, 28550);
  assert.equal(august.params.surcharge.rate, 0.02);
});

// ---------------------------------------------------------------------------
// Edition "Revised: October 2025" (wages paid January 1, 2026 until the revision)
// ---------------------------------------------------------------------------

test("ME 2026 (Oct 2025 booklet): Example 1, single, $300 weekly, 2 allowances -> $0", () => {
  const out = withhold(january, 30000, 52, "S", 2);
  // 15,600 - 10,600 - 12,450 is less than $0, so the amount to be withheld is zero.
  assert.equal(out.detail.annualizedIncome, "-7450.00");
  assert.equal(out.withholdingCents, 0);
});

test("ME 2026 (Oct 2025 booklet): Example 2, single, $1,000 weekly, 2 allowances -> $33", () => {
  const out = withhold(january, 100000, 52, "S", 2);
  // 52,000 - 10,600 - 12,450 = 28,950; $1,589 + 6.75% x 1,550 = $1,694; / 52 = $32.58 -> $33
  assert.equal(out.detail.annualizedIncome, "28950.00");
  assert.equal(out.detail.annualizedWithholding, "1694.00");
  assert.equal(out.withholdingCents, 3300);
});

test("ME 2026 (Oct 2025 booklet): Example 3, married, $4,500 weekly, 2 allowances -> $257 (standard deduction phase-out)", () => {
  const out = withhold(january, 450000, 52, "M", 2);
  // 1. $4,500 x 52 = $234,000   2. 2 x $5,300 = $10,600
  // 3. $27,750 x ($354,550 - $234,000) / $150,000 = $22,302
  // 4. $201,098   5. $8,237 + 7.15% x $71,348 = $13,338   6. $13,338 / 52 = $256.50 -> $257
  assert.equal(out.detail.annualizedWages, "234000.00");
  assert.equal(out.detail.allowanceAmount, "10600.00");
  assert.equal(out.detail.standardDeduction, "22302.00");
  assert.equal(out.detail.annualizedIncome, "201098.00");
  assert.equal(out.detail.annualizedWithholding, "13338.00");
  assert.equal(out.withholdingCents, 25700);
});

// 2026 Maine Income Tax Withholding Wage Bracket Tables, SINGLE - WEEKLY
// (Oct 2025 booklet). Each row prints whole-dollar amounts for 0, 1, 2 ...
// allowances; MRS computes a row at the top of its wage bracket, so the
// percentage method one cent below the "but less than" amount reproduces the
// printed amounts exactly (lower wages in the same bracket give less).
const SINGLE_WEEKLY_ROWS = [
  { atLeast: "400.00", lessThan: 41000, tax: [10, 4] },
  { atLeast: "695.00", lessThan: 71000, tax: [27, 21, 15, 10] },
  { atLeast: "1000.00", lessThan: 102000, tax: [48, 41, 34, 28, 22, 16, 10, 4] },
];

for (const row of SINGLE_WEEKLY_ROWS) {
  test(`ME 2026 (Oct 2025 booklet): wage bracket table SINGLE - WEEKLY, row ${row.atLeast}-${(row.lessThan / 100).toFixed(2)}, allowances 0-${row.tax.length - 1}`, () => {
    row.tax.forEach((tableDollars, allowances) => {
      const out = withhold(january, row.lessThan - 1, 52, "S", allowances);
      assert.equal(out.withholdingCents, tableDollars * 100, `${allowances} allowances`);
    });
  });
}

test("ME 2026 (Oct 2025 booklet): rate schedule spot values at biweekly, semimonthly and monthly frequencies", () => {
  // Biweekly $2,000, single, 1 allowance: 52,000 - 5,300 - 12,450 = 34,250;
  // $1,589 + 6.75% x 6,850 = 2,051.375 -> $2,051; / 26 = 78.88 -> $79
  assert.equal(withhold(january, 200000, 26, "S", 1).withholdingCents, 7900);
  // Monthly $6,000, married, 3 allowances: 72,000 - 15,900 - 27,750 = 28,350;
  // 5.8% = 1,644.30 -> $1,644; / 12 = $137
  assert.equal(withhold(january, 600000, 12, "M", 3).withholdingCents, 13700);
  // Semimonthly $7,000, single, 0 allowances: annualized 168,000 is inside the phase-out:
  // $12,450 x (177,250 - 168,000) / 75,000 = 1,535.50 -> $1,536; income 166,464;
  // $4,117 + 7.15% x 101,614 = 11,382.40 -> $11,382; / 24 = 474.25 -> $474
  const phased = withhold(january, 700000, 24, "S", 0);
  assert.equal(phased.detail.standardDeduction, "1536.00");
  assert.equal(phased.withholdingCents, 47400);
});

test("ME 2026 (Oct 2025 booklet): Step 3 thresholds, full deduction at $102,250 and none at $177,250 (single)", () => {
  // Annual payroll period keeps the annualized wage exactly on the threshold.
  const full = withhold(january, 10225000, 1, "S", 0);
  assert.equal(full.detail.standardDeduction, "12450.00");
  // 89,800 -> $4,117 + 7.15% x 24,950 = 5,900.925 -> $5,901
  assert.equal(full.withholdingCents, 590100);
  const none = withhold(january, 17725000, 1, "S", 0);
  assert.equal(none.detail.standardDeduction, "0.00");
  // 177,250 -> $4,117 + 7.15% x 112,400 = 12,153.60 -> $12,154
  assert.equal(none.withholdingCents, 1215400);
  // No surcharge in this edition: $1,200,000 -> $4,117 + 7.15% x 1,135,150 = 85,280.225 -> $85,280
  assert.equal(withhold(january, 120000000, 1, "S", 0).withholdingCents, 8528000);
});

// ---------------------------------------------------------------------------
// Edition "Revised: August 2026"
// ---------------------------------------------------------------------------

test("ME 2026 (Aug 2026 booklet): Example 1, single, $300 weekly, 2 allowances -> $0", () => {
  const out = withhold(august, 30000, 52, "S", 2);
  assert.equal(out.detail.standardDeduction, "12850.00");
  assert.equal(out.detail.annualizedIncome, "-7850.00");
  assert.equal(out.withholdingCents, 0);
});

test("ME 2026 (Aug 2026 booklet): Example 2, single, $1,000 weekly, 2 allowances -> $32", () => {
  const out = withhold(august, 100000, 52, "S", 2);
  // 52,000 - 10,600 - 12,850 = 28,550; $1,589 + 6.75% x 1,150 ($78) = $1,667; / 52 = $32.06 -> $32
  assert.equal(out.detail.annualizedIncome, "28550.00");
  assert.equal(out.detail.annualizedWithholding, "1667.00");
  assert.equal(out.withholdingCents, 3200);
});

test("ME 2026 (Aug 2026 booklet): Example 3, married, $4,500 weekly, 2 allowances -> $256", () => {
  const out = withhold(august, 450000, 52, "M", 2);
  // 3. $28,550 x ($354,550 - $234,000) / $150,000 = $22,945   4. $200,455
  // 5. $8,237 + 7.15% x $70,705 ($5,055) = $13,292   6. $13,292 / 52 = $255.62 -> $256
  assert.equal(out.detail.standardDeduction, "22945.00");
  assert.equal(out.detail.annualizedIncome, "200455.00");
  assert.equal(out.detail.annualizedWithholding, "13292.00");
  assert.equal(out.withholdingCents, 25600);
});

test("ME 2026 (Aug 2026 booklet): Note (1) 2% surcharge above $1,000,000 single / $1,500,000 married", () => {
  // Single, annual $1,000,000: exactly at the threshold, no surcharge:
  // $4,117 + 7.15% x 935,150 = 70,980.225 -> $70,980 (the NFC bulletin's base amount).
  assert.equal(withhold(august, 100000000, 1, "S", 0).withholdingCents, 7098000);
  // Single, annual $1,200,000: 85,280.225 + 2% x 200,000 = 89,280.225 -> $89,280
  // (NFC: $70,980 + 9.15% x 200,000 = $89,280).
  const single = withhold(august, 120000000, 1, "S", 0);
  assert.equal(single.detail.surcharge, "4000.00");
  assert.equal(single.withholdingCents, 8928000);
  // Married, annual $2,000,000: $8,237 + 7.15% x 1,870,250 = 141,959.875; + 2% x 500,000 -> $151,960
  // (NFC: $106,210 + 9.15% x 500,000 = $151,960).
  assert.equal(withhold(august, 200000000, 1, "M", 0).withholdingCents, 15196000);
  // Married, monthly $200,000, 2 allowances: income 2,389,400;
  // 8,237 + 7.15% x 2,259,650 = 169,801.975; + 2% x 889,400 = 17,788 -> $187,590; / 12 = 15,632.50 -> $15,633
  assert.equal(withhold(august, 20000000, 12, "M", 2).withholdingCents, 1563300);
  // A married employee below $1,500,000 pays no surcharge even above $1,000,000.
  assert.equal(withhold(august, 120000000, 1, "M", 0).detail.surcharge, "0.00");
});

test("ME 2026: additional withholding (W-4ME line 5), exemption (line 6) and zero wages", () => {
  assert.equal(withhold(august, 100000, 52, "S", 2, { additionalWithholdingCents: 2500 }).withholdingCents, 5700);
  assert.equal(withhold(august, 100000, 52, "S", 2, { exempt: true }).withholdingCents, 0);
  assert.equal(withhold(august, 0, 12, "M", 0).withholdingCents, 0);
  assert.equal(withhold(january, 0, 260, "S", 0).withholdingCents, 0);
});

// ---------------------------------------------------------------------------
// Wizard facts only (Form W-4ME defaults)
// ---------------------------------------------------------------------------

test("ME 2026 wizard defaults: single, no dependents -> single schedule, 1 allowance", () => {
  const facts = { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.deepEqual(defaultCertificate(august.params, facts), {
    stateFilingStatus: "S",
    allowances: 1,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  const out = compute(august.params, { periodWagesCents: 100000, payPeriodsPerYear: 52, ...facts });
  // 52,000 - 5,300 - 12,850 = 33,850; $1,589 + 6.75% x 6,450 = 2,024.375 -> $2,024; / 52 = 38.92 -> $39
  assert.equal(out.withholdingCents, 3900);
  assert.ok(out.assumptions.length >= 3);
  assert.deepEqual(out.localComponents, []);
});

test("ME 2026 wizard defaults: married filing jointly with 2 dependents -> married schedule, 4 allowances", () => {
  const facts = { filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 0 };
  const cert = defaultCertificate(august.params, facts);
  assert.equal(cert.stateFilingStatus, "M");
  assert.equal(cert.allowances, 4);
  const out = compute(august.params, { periodWagesCents: 150000, payPeriodsPerYear: 52, ...facts });
  // 78,000 - 21,200 - 28,550 = 28,250; 5.8% = 1,638.50 -> $1,639; / 52 = 31.52 -> $32
  assert.equal(out.withholdingCents, 3200);
});

test("ME 2026 wizard defaults: head of household with 1 dependent -> single schedule, 3 allowances", () => {
  const facts = { filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 0 };
  const cert = defaultCertificate(august.params, facts);
  assert.equal(cert.stateFilingStatus, "S");
  assert.equal(cert.allowances, 3); // worksheet lines A (self) + C (head of household) + D (1 dependent)
  const out = compute(august.params, { periodWagesCents: 250000, payPeriodsPerYear: 26, ...facts });
  // 65,000 - 15,900 - 12,850 = 36,250; $1,589 + 6.75% x 8,850 = 2,186.375 -> $2,186; / 26 = 84.08 -> $84
  assert.equal(out.withholdingCents, 8400);
});

test("ME 2026 wizard defaults: married filing separately selects Single; age/blind exemptions do not change withholding", () => {
  const wages = { periodWagesCents: 320000, payPeriodsPerYear: 24 };
  const single = compute(august.params, { ...wages, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 });
  const separate = compute(august.params, { ...wages, filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 0 });
  const older = compute(august.params, { ...wages, filingStatus: "single", dependents: 0, age65OrBlindCount: 2 });
  assert.equal(separate.withholdingCents, single.withholdingCents);
  assert.equal(older.withholdingCents, single.withholdingCents);
  assert.equal(defaultCertificate(august.params, { filingStatus: "marriedSeparate", dependents: 2, age65OrBlindCount: 1 }).allowances, 3);
});
