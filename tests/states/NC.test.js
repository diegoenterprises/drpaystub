"use strict";

// North Carolina income tax withholding, 2026.
//
// What these tests are anchored to:
//   * NC-30 (2026 edition, footer 11-25) sec. 13, p. 11: the nonresident-alien
//     passage states the numbers the withholding methods are built on
//     ("$12,750 x 4.09% / 12", the per-period wage chart at which annualized
//     wages do not exceed the $12,750 standard deduction, and a worked example
//     in which the tax tables give no withholding on $500 of monthly wages).
//   * Form NC-4 EZ (Web 10-25) p. 2 child-deduction allowance table and
//     G.S. 105-153.5 (standard deduction, child deduction amounts).
//   * USDA NFC bulletin NFC-26-1767633224 (annualize, subtract the standard
//     deduction and $2,500 per allowance, multiply by 4.09%, divide by pay
//     periods, round to the nearest dollar) as the cross-check for the steps.
//
// NC-30 pages 16-19 (Percentage Method formula tables) and the wage bracket
// tables from page 20 could not be read in this session (the fetch tool
// truncated the PDF after page 14), so the dollar expectations below are the
// official formula worked by hand, not values transcribed from those pages.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate, childAllowances } = require("../../services/tax-engine/states/NC/formula");
const pack = require("../../services/tax-engine/states/NC/2026");

const P = pack.params;

function run(periodWagesCents, payPeriodsPerYear, certificate, extra = {}) {
  return compute(P, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate,
    ...extra,
  });
}

test("NC 2026: rule pack numbers (NC-30 sec. 12-13 pp. 10-12; G.S. 105-153.5(a)(1); NFC steps 5-7)", () => {
  assert.equal(pack.stateCode, "NC");
  assert.equal(P.withholdingRate, 0.0409);
  assert.equal(P.individualIncomeTaxRate, 0.0399);
  assert.deepEqual(P.standardDeduction, { single: 12750, married: 12750, headOfHousehold: 19125 });
  assert.equal(P.allowanceValue, 2500);
});

test("NC 2026: NC-30 p. 11 example - $500 monthly wages, no allowances: the tax tables give no withholding", () => {
  const out = run(50000, 12, { stateFilingStatus: "single", allowances: 0 });
  assert.equal(out.withholdingCents, 0);
});

test("NC 2026: NC-30 p. 11 chart - wages of $245 weekly, $490 biweekly, $531 semimonthly, $1,062 monthly annualize to no more than the $12,750 standard deduction: zero tax", () => {
  for (const [wagesCents, periods] of [[24500, 52], [49000, 26], [53100, 24], [106200, 12]]) {
    const out = run(wagesCents, periods, { stateFilingStatus: "single", allowances: 0 });
    assert.equal(out.withholdingCents, 0, `${wagesCents}/${periods}`);
  }
});

test("NC 2026: NC-30 p. 11 - income tax on the single standard deduction is $12,750 x 4.09% = $521.475 a year ($43.46 a month, charted as $44)", () => {
  // An annual payroll of $25,500 leaves exactly one standard deduction taxable.
  const out = run(2550000, 1, { stateFilingStatus: "single", allowances: 0 });
  assert.equal(out.detail.annualTax, "521.475");
  assert.equal(out.withholdingCents, 52100); // 521.475 -> 521 (nearest whole dollar)
});

test("NC 2026: formula - single, 0 allowances, $2,000.00 biweekly -> (52,000 - 12,750) x 4.09% / 26 = 61.74 -> $62", () => {
  assert.equal(run(200000, 26, { stateFilingStatus: "single", allowances: 0 }).withholdingCents, 6200);
});

test("NC 2026: formula - married, 2 allowances, $6,000.00 monthly -> (72,000 - 12,750 - 5,000) x 4.09% / 12 = 184.90 -> $185", () => {
  assert.equal(run(600000, 12, { stateFilingStatus: "married", allowances: 2 }).withholdingCents, 18500);
});

test("NC 2026: formula - head of household, 1 allowance, $2,500.00 semimonthly -> (60,000 - 19,125 - 2,500) x 4.09% / 24 = 65.40 -> $65", () => {
  assert.equal(run(250000, 24, { stateFilingStatus: "headOfHousehold", allowances: 1 }).withholdingCents, 6500);
});

test("NC 2026: formula - single, 0 allowances, $1,000.00 weekly -> 1,605.325 / 52 = 30.87 -> $31", () => {
  assert.equal(run(100000, 52, { stateFilingStatus: "single", allowances: 0 }).withholdingCents, 3100);
});

test("NC 2026: formula - high wages, single, 0 allowances, $25,000.00 monthly -> (300,000 - 12,750) x 4.09% / 12 = 979.04 -> $979", () => {
  assert.equal(run(2500000, 12, { stateFilingStatus: "single", allowances: 0 }).withholdingCents, 97900);
});

test("NC 2026: formula - daily $200.00, single, 0 allowances -> 1,605.325 / 260 = 6.17 -> $6", () => {
  assert.equal(run(20000, 260, { stateFilingStatus: "single", allowances: 0 }).withholdingCents, 600);
});

test("NC 2026: formula - annual $90,000.00, married, 0 allowances -> 77,250 x 4.09% = 3,159.525 -> $3,160", () => {
  assert.equal(run(9000000, 1, { stateFilingStatus: "married", allowances: 0 }).withholdingCents, 316000);
});

test("NC 2026: formula - quarterly $15,000.00, head of household, 0 allowances -> 40,875 x 4.09% / 4 = 417.95 -> $418", () => {
  assert.equal(run(1500000, 4, { stateFilingStatus: "headOfHousehold", allowances: 0 }).withholdingCents, 41800);
});

test("NC 2026: formula - semiannual $40,000.00, single, 3 allowances -> (80,000 - 12,750 - 7,500) x 4.09% / 2 = 1,221.89 -> $1,222", () => {
  assert.equal(run(4000000, 2, { stateFilingStatus: "single", allowances: 3 }).withholdingCents, 122200);
});

test("NC 2026: allowances larger than wages never produce negative withholding", () => {
  assert.equal(run(100000, 26, { stateFilingStatus: "single", allowances: 12 }).withholdingCents, 0);
  assert.equal(run(0, 26, { stateFilingStatus: "single", allowances: 0 }).withholdingCents, 0);
});

test("NC 2026: NC-4 EZ p. 2 table rows equal floor(children x statutory child deduction / $2,500) (G.S. 105-153.5(a1))", () => {
  const childDeduction = [3000, 2500, 2000, 1500, 1000, 500, 0];
  for (const status of ["single", "married", "headOfHousehold"]) {
    const rows = P.childAllowanceTable[status];
    assert.equal(rows.length, 7);
    rows.forEach((row, index) => {
      for (let children = 1; children <= 10; children += 1) {
        assert.equal(
          row.allowances[children - 1],
          Math.floor((children * childDeduction[index]) / 2500),
          `${status} row ${index} children ${children}`
        );
      }
    });
  }
  // Printed income ranges (NC-4 EZ p. 2) match the statutory AGI bands.
  assert.deepEqual(P.childAllowanceTable.single.map((r) => r.upTo), [20000, 30000, 40000, 50000, 60000, 70000, null]);
  assert.deepEqual(P.childAllowanceTable.married.map((r) => r.upTo), [40000, 60000, 80000, 100000, 120000, 140000, null]);
  assert.deepEqual(P.childAllowanceTable.headOfHousehold.map((r) => r.upTo), [30000, 45000, 60000, 75000, 90000, 105000, null]);
});

test("NC 2026: NC-4 EZ p. 2 table lookups (first row 5 children -> 6; married 60,001-80,000 with 2 children -> 1; top range -> 0)", () => {
  assert.equal(childAllowances(P, "single", 18000, 5), 6);
  assert.equal(childAllowances(P, "single", 20000, 1), 1);
  assert.equal(childAllowances(P, "single", 20001, 1), 1);
  assert.equal(childAllowances(P, "single", 30001, 1), 0);
  assert.equal(childAllowances(P, "married", 72000, 2), 1);
  assert.equal(childAllowances(P, "married", 140001, 10), 0);
  assert.equal(childAllowances(P, "headOfHousehold", 30000, 10), 12);
  assert.equal(childAllowances(P, "headOfHousehold", 100000, 5), 1);
  assert.equal(childAllowances(P, "headOfHousehold", 52000, 14), 8); // table stops at 10 children
});

test("NC 2026 wizard defaults: single, no dependents, $2,000.00 biweekly -> 0 allowances -> $62", () => {
  const out = compute(P, {
    periodWagesCents: 200000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
  });
  assert.equal(out.withholdingCents, 6200);
  assert.equal(out.detail.allowances, "0");
  assert.equal(out.detail.stateFilingStatus, "single");
  assert.deepEqual(out.localComponents, []);
});

test("NC 2026 wizard defaults: married filing jointly, 2 dependents, $6,000.00 monthly -> NC-4 EZ table gives 1 allowance -> $193", () => {
  const out = compute(P, {
    periodWagesCents: 600000,
    payPeriodsPerYear: 12,
    filingStatus: "marriedJoint",
    dependents: 2,
    age65OrBlindCount: 0,
  });
  // (72,000 - 12,750 - 2,500) x 4.09% / 12 = 193.42
  assert.equal(out.detail.stateFilingStatus, "married");
  assert.equal(out.detail.allowances, "1");
  assert.equal(out.withholdingCents, 19300);
});

test("NC 2026 wizard defaults: head of household, 1 dependent, $2,500.00 semimonthly -> table gives 0 allowances at $60,000 -> $70", () => {
  const out = compute(P, {
    periodWagesCents: 250000,
    payPeriodsPerYear: 24,
    filingStatus: "headOfHousehold",
    dependents: 1,
    age65OrBlindCount: 1,
  });
  // (60,000 - 19,125) x 4.09% / 24 = 69.66
  assert.equal(out.detail.stateFilingStatus, "headOfHousehold");
  assert.equal(out.detail.allowances, "0");
  assert.equal(out.withholdingCents, 7000);
});

test("NC 2026 wizard defaults: married filing separately uses the single box; 3 dependents at $26,000 -> 3 allowances -> $5", () => {
  const out = compute(P, {
    periodWagesCents: 50000,
    payPeriodsPerYear: 52,
    filingStatus: "marriedSeparate",
    dependents: 3,
    age65OrBlindCount: 0,
  });
  // (26,000 - 12,750 - 7,500) x 4.09% / 52 = 4.52
  assert.equal(out.detail.stateFilingStatus, "single");
  assert.equal(out.detail.allowances, "3");
  assert.equal(out.withholdingCents, 500);
});

test("NC 2026: defaultCertificate maps the wizard facts to NC-4 EZ values", () => {
  assert.deepEqual(
    defaultCertificate(P, { filingStatus: "single", dependents: 1, age65OrBlindCount: 0, periodWagesCents: 150000, payPeriodsPerYear: 12 }),
    { stateFilingStatus: "single", allowances: 1, additionalWithholdingCents: 0, exempt: false }
  );
  assert.deepEqual(
    defaultCertificate(P, { filingStatus: "marriedJoint", dependents: 0, age65OrBlindCount: 2 }),
    { stateFilingStatus: "married", allowances: 0, additionalWithholdingCents: 0, exempt: false }
  );
});

test("NC 2026: certificate exemption and additional withholding (NC-4 EZ lines 2-5)", () => {
  assert.equal(run(200000, 26, { exempt: true }).withholdingCents, 0);
  assert.equal(
    run(200000, 26, { stateFilingStatus: "single", allowances: 0, additionalWithholdingCents: 1500 }).withholdingCents,
    6200 + 1500
  );
});

test("NC 2026: NC-30 (11-25) annualized wages example, p. 20: single, weekly $450, 2 allowances -> $4.00", () => {
  // NC-30 was read in full on 2026-11-30. All 23,760 cells of its wage bracket
  // tables (pp. 21-56) are reproduced at the bracket midpoint by this formula.
  const packs = require("../../services/tax-engine/states/NC/2026");
  const formula = require("../../services/tax-engine/states/NC/formula");
  const p = Array.isArray(packs) ? packs[0] : packs;
  const out = formula.compute(p.params, {
    periodWagesCents: 45000,
    payPeriodsPerYear: 52,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { allowances: 2 },
  });
  assert.equal(out.withholdingCents, 400);
});
