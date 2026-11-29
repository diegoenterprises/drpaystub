"use strict";

// Mississippi withholding tests.
//
// Formula: Mississippi Department of Revenue "Computer Payroll Accounting - For Periods In 2026"
// (Revised 8/13/25) and Pub 89-700-25-1 (Rev. 07/25) section 17.
// Expected values: the Department's wage-bracket tables "Effective January 1, 2026"
// (Weekly2026.pdf, Bi-weekly2026.pdf, Monthly2026.pdf): Table A - Single, Table B - Head of
// Family, Table C - Married (Spouse Not Employed). Each printed amount is the computer formula
// evaluated at the midpoint of the wage bracket and rounded to whole dollars, so the formula
// reproduces the cell exactly when it is given the midpoint wage and the column's exemption.
//
// Table D (married, both spouses employed) is not used: its printed amounts reproduce only with
// a $4,600 standard deduction, while the computer formula and Pub 89-700 section 17 give $2,300
// for that status (see docs/certification/states/MS.md).

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/MS/formula");
const pack = require("../../services/tax-engine/states/MS/2026");
const pack2027 = require("../../services/tax-engine/states/MS/2027");

const PERIODS = { weekly: 52, biweekly: 26, monthly: 12 };
const COLUMNS = {
  A: [0, 6000, 7500, 9000, 10500, 12000, 13500, 15000, 16500, 18000],
  B: [0, 9500, 11000, 12500, 14000, 15500, 17000, 18500, 20000, 21500, 23000],
  C: [0, 12000, 13500, 15000, 16500, 18000, 19500, 21000, 22500, 24000, 25500],
};
const CODE = { A: "S", B: "H", C: "M" };
const TABLE_NAME = {
  A: "Table A - Single",
  B: "Table B - Head of Family",
  C: "Table C - Married (Spouse Not Employed)",
};

function withhold(params, periodDollars, periods, code, exemptionDollars, extra = {}) {
  return compute(params, {
    periodWagesCents: Math.round(periodDollars * 100),
    payPeriodsPerYear: periods,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { maritalStatusCode: code, exemptionDollars, ...extra },
  }).withholdingCents;
}

test("MS 2026: rule pack carries the 2026 computer-formula numbers", () => {
  assert.equal(pack.stateCode, "MS");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.params.rate, 0.04);
  assert.equal(pack.params.taxFreeTaxableIncome, 10000);
  assert.deepEqual(pack.params.standardDeductionByCode, { S: 2300, M: 4600, B: 2300, H: 3400 });
  assert.equal(pack.params.exemptions.single, 6000);
  assert.equal(pack.params.exemptions.married, 12000);
  assert.equal(pack.params.exemptions.headOfFamily, 9500);
  assert.equal(pack.params.exemptions.dependent, 1500);
  assert.equal(pack.params.exemptions.age65OrBlind, 1500);
});

// [frequency, table, wages at least, but less than, printed amounts left to right
//  (cells the table leaves blank are omitted)]
const TABLE_ROWS = [
  ["weekly", "A", 300, 310, [3]],
  ["weekly", "A", 400, 410, [7, 2, 1]],
  ["weekly", "A", 500, 510, [11, 6, 5, 4, 3, 2]],
  ["weekly", "A", 700, 710, [19, 14, 13, 12, 11, 10, 8, 7, 6, 5]],
  ["weekly", "A", 950, 960, [29, 24, 23, 22, 21, 20, 18, 17, 16, 15]],
  ["weekly", "B", 400, 410, [6]],
  ["weekly", "B", 700, 710, [18, 11, 9, 8, 7, 6, 5, 4, 3, 1]],
  ["weekly", "B", 970, 980, [29, 21, 20, 19, 18, 17, 16, 14, 13, 12, 11]],
  ["weekly", "C", 400, 410, [5, 0]],
  ["weekly", "C", 700, 710, [17, 8, 7, 5, 4, 3, 2, 1]],
  ["weekly", "C", 990, 1000, [29, 19, 18, 17, 16, 15, 14, 12, 11, 10, 9]],
  ["biweekly", "A", 600, 620, [5]],
  ["biweekly", "A", 1000, 1020, [21, 12, 10, 8, 5, 3, 1]],
  ["biweekly", "A", 1400, 1420, [37, 28, 26, 24, 21, 19, 17, 14, 12, 10]],
  ["biweekly", "A", 1880, 1900, [57, 47, 45, 43, 41, 38, 36, 34, 31, 29]],
  ["biweekly", "B", 1000, 1020, [20, 5, 3, 1]],
  ["biweekly", "B", 1400, 1420, [36, 21, 19, 17, 14, 12, 10, 7, 5, 3]],
  ["biweekly", "B", 1920, 1940, [57, 42, 40, 37, 35, 33, 30, 28, 26, 24, 21]],
  ["biweekly", "C", 1000, 1020, [18]],
  ["biweekly", "C", 1400, 1420, [34, 15, 13, 11, 9, 6, 4, 2]],
  ["biweekly", "C", 1980, 2000, [57, 39, 36, 34, 32, 29, 27, 25, 23, 20, 18]],
  ["monthly", "A", 3760, 3800, [110, 90, 85, 80, 75, 70, 65, 60, 55, 50]],
  ["monthly", "B", 3840, 3880, [110, 78, 73, 68, 63, 58, 53, 48, 43, 38, 33]],
  ["monthly", "C", 3960, 4000, [111, 71, 66, 61, 56, 51, 46, 41, 36, 31, 26]],
];

for (const [frequency, table, atLeast, lessThan, amounts] of TABLE_ROWS) {
  test(`MS 2026: ${frequency} ${TABLE_NAME[table]}, wages ${atLeast}-${lessThan}, exemption columns ${COLUMNS[table]
    .slice(0, amounts.length)
    .join(" / ")}`, () => {
    const midpoint = (atLeast + lessThan) / 2;
    amounts.forEach((dollars, index) => {
      const exemption = COLUMNS[table][index];
      assert.equal(
        withhold(pack.params, midpoint, PERIODS[frequency], CODE[table], exemption),
        dollars * 100,
        `exemption column ${exemption}`
      );
    });
  });
}

test("MS 2026: computer formula steps for a married employee, spouse not employed (flowchart p. 1)", () => {
  // Bi-weekly $2,500, code M, EX $15,000 (12,000 + 2 dependents):
  // AGP = 2,500 * 26 = 65,000; TI = 65,000 - (15,000 + 4,600) = 45,400;
  // TAX = (45,400 - 10,000) * .04 = 1,416; PWT = 1,416 / 26 = 54.46 -> 54
  const out = compute(pack.params, {
    periodWagesCents: 250000,
    payPeriodsPerYear: 26,
    filingStatus: "marriedJoint",
    dependents: 2,
    age65OrBlindCount: 0,
    certificate: { maritalStatusCode: "M", exemptionDollars: 15000 },
  });
  assert.equal(out.detail.annualGrossPay, "65000");
  assert.equal(out.detail.standardDeduction, "4600");
  assert.equal(out.detail.taxableIncome, "45400");
  assert.equal(out.detail.annualTax, "1416");
  assert.equal(out.withholdingCents, 5400);
});

test("MS 2026: taxable income at or below $10,000 owes nothing; no certificate means zero exemption", () => {
  // Weekly $350, code S, EX 6,000: TI = 18,200 - 8,300 = 9,900 -> TAX 0.
  assert.equal(withhold(pack.params, 350, 52, "S", 6000), 0);
  // TI exactly 10,000 (annual 18,300): still zero.
  assert.equal(withhold(pack.params, 18300, 1, "S", 6000), 0);
  // No Form 89-350 on file: withhold on total wages without exemption (Table A column 0).
  assert.equal(withhold(pack.params, 705, 52, "S", 0), 1900);
  assert.equal(withhold(pack.params, 0, 52, "S", 0), 0);
});

test("MS 2026: married, both spouses employed (code B) uses the $2,300 standard deduction of Pub 89-700 section 17", () => {
  // Weekly $705, EX 6,000: TI = 36,660 - (6,000 + 2,300) = 28,360;
  // TAX = 18,360 * .04 = 734.40; PWT = 14.12 -> 14
  const out = compute(pack.params, {
    periodWagesCents: 70500,
    payPeriodsPerYear: 52,
    filingStatus: "marriedSeparate",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { maritalStatusCode: "B", exemptionDollars: 6000 },
  });
  assert.equal(out.detail.standardDeduction, "2300");
  assert.equal(out.withholdingCents, 1400);
});

test("MS 2026: wages above the tables - formula agrees with the Pub 89-700 section 13(e) excess-wage rule", () => {
  // Weekly $2,000, code S, EX 6,000. Formula: TI = 104,000 - 8,300 = 95,700;
  // TAX = 85,700 * .04 = 3,428; PWT = 65.92 -> 66.
  // Section 13(e): largest figure in the column (weekly Table A, 950-960, column 6,000 = 24)
  // plus 4% of the excess over the table (2,000 - 960 = 1,040 -> 41.60) = 65.60 -> 66.
  assert.equal(withhold(pack.params, 2000, 52, "S", 6000), 6600);
  // Monthly $20,000, code M, EX 15,000: TI = 240,000 - 19,600 = 220,400;
  // TAX = 210,400 * .04 = 8,416; PWT = 701.33 -> 701.
  assert.equal(withhold(pack.params, 20000, 12, "M", 15000), 70100);
});

test("MS 2026: additional withholding (Form 89-350 Line 7) and exempt (Line 8)", () => {
  assert.equal(withhold(pack.params, 705, 52, "S", 6000, { additionalWithholdingCents: 2500 }), 3900);
  assert.equal(withhold(pack.params, 705, 52, "S", 6000, { exempt: true }), 0);
});

test("MS 2026: daily, semimonthly, quarterly, semiannual and annual pay periods annualize with the period count", () => {
  // Annual salary $65,000, code S, EX 6,000: TAX = (65,000 - 8,300 - 10,000) * .04 = 1,868.
  assert.equal(withhold(pack.params, 65000, 1, "S", 6000), 186800);
  assert.equal(withhold(pack.params, 32500, 2, "S", 6000), 93400); // 934.00
  assert.equal(withhold(pack.params, 16250, 4, "S", 6000), 46700); // 467.00
  assert.equal(withhold(pack.params, 250, 260, "S", 6000), 700); // 7.18 -> 7
  // Semimonthly $2,708.33: AGP 64,999.92 -> TAX 1,867.9968 -> 77.83 -> 78
  assert.equal(withhold(pack.params, 2708.33, 24, "S", 6000), 7800);
});

test("MS 2026: wizard facts only - single (Table A weekly 700-710, column 6,000 -> 14; age 65 adds 1,500 -> 13)", () => {
  const base = { periodWagesCents: 70500, payPeriodsPerYear: 52, filingStatus: "single", dependents: 0 };
  const plain = compute(pack.params, { ...base, age65OrBlindCount: 0 });
  assert.equal(plain.withholdingCents, 1400);
  assert.equal(plain.detail.maritalStatusCode, "S");
  assert.equal(plain.detail.exemption, "6000");
  assert.ok(plain.assumptions.length > 0);
  const senior = compute(pack.params, { ...base, age65OrBlindCount: 1 });
  assert.equal(senior.detail.exemption, "7500");
  assert.equal(senior.withholdingCents, 1300);
});

test("MS 2026: wizard facts only - married filing jointly (Table C weekly 700-710, column 12,000 -> 8; two dependents -> column 15,000 -> 5)", () => {
  const base = { periodWagesCents: 70500, payPeriodsPerYear: 52, filingStatus: "marriedJoint", age65OrBlindCount: 0 };
  const couple = compute(pack.params, { ...base, dependents: 0 });
  assert.equal(couple.detail.maritalStatusCode, "M");
  assert.equal(couple.detail.exemption, "12000");
  assert.equal(couple.withholdingCents, 800);
  const family = compute(pack.params, { ...base, dependents: 2 });
  assert.equal(family.detail.exemption, "15000");
  assert.equal(family.withholdingCents, 500);
});

test("MS 2026: wizard facts only - head of household (Table B weekly 700-710, column 9,500 -> 11; three dependents -> column 12,500 -> 8)", () => {
  const base = { periodWagesCents: 70500, payPeriodsPerYear: 52, filingStatus: "headOfHousehold", age65OrBlindCount: 0 };
  const one = compute(pack.params, { ...base, dependents: 1 });
  assert.equal(one.detail.maritalStatusCode, "H");
  assert.equal(one.detail.exemption, "9500");
  assert.equal(one.withholdingCents, 1100);
  // The $9,500 already covers the dependent required for the status: 9,500 + 2 x 1,500.
  // Form 89-350 instructions give this very case: a head of family with 2 dependent children and
  // a dependent mother "may claim 2 additional exemptions".
  const three = compute(pack.params, { ...base, dependents: 3 });
  assert.equal(three.detail.exemption, "12500");
  assert.equal(three.withholdingCents, 800);
  const none = compute(pack.params, { ...base, dependents: 0 });
  assert.equal(none.detail.exemption, "9500");
});

test("MS 2026: wizard facts only - married filing separately is code B with one-half of the joint exemption", () => {
  const out = compute(pack.params, {
    periodWagesCents: 70500,
    payPeriodsPerYear: 52,
    filingStatus: "marriedSeparate",
    dependents: 1,
    age65OrBlindCount: 0,
  });
  assert.equal(out.detail.maritalStatusCode, "B");
  assert.equal(out.detail.standardDeduction, "2300");
  assert.equal(out.detail.exemption, "7500");
  // Same arithmetic as Table A weekly 700-710, column 7,500 -> 13.
  assert.equal(out.withholdingCents, 1300);
});

test("MS 2026: a certificate that names only the code gets that code's default Line 6 exemption", () => {
  // Wizard says single with 1 dependent, the certificate says code H: 9,500 (first dependent included).
  const out = compute(pack.params, {
    periodWagesCents: 70500,
    payPeriodsPerYear: 52,
    filingStatus: "single",
    dependents: 1,
    age65OrBlindCount: 0,
    certificate: { maritalStatusCode: "H" },
  });
  assert.equal(out.detail.exemption, "9500");
  assert.equal(out.detail.standardDeduction, "3400");
  assert.equal(out.withholdingCents, 1100); // weekly Table B, 700-710, column 9,500
});

test("MS default certificate mapping", () => {
  const cert = (filingStatus, dependents, age65OrBlindCount) =>
    defaultCertificate(pack.params, { filingStatus, dependents, age65OrBlindCount });
  assert.deepEqual(cert("single", 0, 0), {
    maritalStatusCode: "S", exemptionDollars: 6000, additionalWithholdingCents: 0, exempt: false,
  });
  assert.equal(cert("marriedJoint", 3, 2).exemptionDollars, 12000 + 4500 + 3000);
  assert.equal(cert("marriedSeparate", 0, 0).exemptionDollars, 6000);
  assert.equal(cert("headOfHousehold", 2, 1).exemptionDollars, 9500 + 1500 + 1500);
});

// ---------------------------------------------------------------------------------------------
// 2027: the rate is fixed by statute (House Bill 1, 2025 Regular Session, Laws 2025 ch. 435,
// Miss. Code Ann. Section 27-7-5(1)(b)(ii): 3.75% for calendar year 2027 on taxable income over
// $10,000). The Department had not posted its 2027 flowchart or tables on 2026-11-29, so these
// values are the 2026 computer formula evaluated with the statutory 2027 rate.
// ---------------------------------------------------------------------------------------------

test("MS 2027: rule pack differs from 2026 only by the statutory 3.75% rate", () => {
  assert.equal(pack2027.stateCode, "MS");
  assert.equal(pack2027.taxYear, 2027);
  assert.equal(pack2027.effectiveFrom, "2027-01-01");
  assert.equal(pack2027.params.rate, 0.0375);
  const { rate: rate2026, ...rest2026 } = pack.params;
  const { rate: rate2027, ...rest2027 } = pack2027.params;
  assert.equal(rate2026, 0.04);
  assert.equal(rate2027, 0.0375);
  assert.deepEqual(rest2027, rest2026);
});

test("MS 2027: statutory 3.75% rate applied by the computer formula", () => {
  // Weekly $705, code S, EX 6,000: TI = 28,360; TAX = 18,360 * .0375 = 688.50; 13.24 -> 13
  assert.equal(withhold(pack2027.params, 705, 52, "S", 6000), 1300);
  // Bi-weekly $2,500, code M, EX 15,000: TI = 45,400; TAX = 35,400 * .0375 = 1,327.50; 51.06 -> 51
  assert.equal(withhold(pack2027.params, 2500, 26, "M", 15000), 5100);
  // Monthly $3,860, code H, EX 9,500: TI = 46,320 - 12,900 = 33,420; TAX = 23,420 * .0375 = 878.25; 73.19 -> 73
  assert.equal(withhold(pack2027.params, 3860, 12, "H", 9500), 7300);
  // Annual $65,000, code S, EX 6,000: TAX = 46,700 * .0375 = 1,751.25 -> 1,751
  assert.equal(withhold(pack2027.params, 65000, 1, "S", 6000), 175100);
  // TI of $10,000 or less still owes nothing.
  assert.equal(withhold(pack2027.params, 350, 52, "S", 6000), 0);
});
