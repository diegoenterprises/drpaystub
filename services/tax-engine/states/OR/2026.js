"use strict";

// Oregon personal income tax withholding, wages paid on or after January 1, 2026.
//
// Source of every number: Oregon Department of Revenue, "Oregon Withholding Tax Formulas,
// effective January 1, 2026" (150-206-436, Rev. 12-31-25), pp. 6-7 "Use the formula that
// matches your payroll". Each formula row below is one printed line, for example
//   "4,550 - 11,400  WH = 479 + [(BASE - 4,550) x 0.0675] - (263 x allowances)"
// becomes { over: 4550, base: 479, rate: 0.0675 }.
//
// No mid-year revision: the department issued one 2026 edition.

module.exports = {
  stateCode: "OR",
  stateName: "OREGON",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Oregon Withholding Tax Formulas, effective January 1, 2026 (150-206-436)",
      publisher: "Oregon Department of Revenue",
      url: "https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-formulas_206-436_2026.pdf",
      revision: "Rev. 12-31-25",
      retrievedOn: "2026-11-29",
      pages:
        "p. 4 (rounding), p. 5 (computer formula, examples 1-4), p. 6 (annual wages up to $50,000), p. 7 (annual wages of $50,000 or higher, phase-outs), p. 8 (FAQ)",
    },
    {
      title: "Oregon Withholding Tax Tables, effective January 1, 2026 (150-206-430)",
      publisher: "Oregon Department of Revenue",
      url: "https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-tables_206-430_2026.pdf",
      revision: "Rev. 12-18-25",
      retrievedOn: "2026-11-29",
      pages: "weekly and monthly wage-bracket tables (cross-check only, see certification notes)",
    },
    {
      title: "2026 Form OR-W-4 Instructions, Oregon Withholding Statement and Exemption Certificate (150-101-402-1)",
      publisher: "Oregon Department of Revenue",
      url: "https://www.oregon.gov/dor/forms/FormsPubs/form-or-W-4-instr_101-402-1_2026.pdf",
      revision: "Rev. 02-17-26",
      retrievedOn: "2026-11-29",
      pages: "line 1 boxes, Worksheet A (allowances), income limit for allowances",
    },
    {
      title: "Oregon State Income Tax Withholding, NFC-26-1778117419 (cross-check only)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1778117419.htm",
      revision: "Published September 11, 2026, effective pay period 16, 2026",
      retrievedOn: "2026-11-29",
      pages: "steps 5-11",
    },
  ],
  params: {
    // "Annual wages up to $50,000" versus "Annual wages of $50,000 or higher".
    highWageThreshold: 50000,

    // Standard deduction: [S] single with fewer than 3 allowances; [M] married, or single
    // with 3 or more allowances.
    standardDeduction: { single: 2910, married: 5820 },
    marriedScheduleMinimumAllowances: 3,

    // Personal allowance credit, subtracted after the other calculations.
    allowanceCredit: 263,

    // "If single and wages are greater than $100,000 then allowances = 0."
    // "If married and wages are greater than $200,000 then allowances = 0."
    allowanceWageLimit: { single: 100000, married: 200000 },

    // Federal tax withheld that may be subtracted: "not to exceed $8,750" under $50,000.
    federalTaxSubtractionLimit: 8750,
    // [S] and [M] PHASE OUT tables for annual wages of $50,000 or higher.
    // The married table applies only when the "Married" box is checked.
    federalTaxPhaseOut: {
      single: [
        { wagesAtLeast: 50000, limit: 8750 },
        { wagesAtLeast: 125000, limit: 7000 },
        { wagesAtLeast: 130000, limit: 5250 },
        { wagesAtLeast: 135000, limit: 3500 },
        { wagesAtLeast: 140000, limit: 1750 },
        { wagesAtLeast: 145000, limit: 0 },
      ],
      married: [
        { wagesAtLeast: 50000, limit: 8750 },
        { wagesAtLeast: 250000, limit: 7000 },
        { wagesAtLeast: 260000, limit: 5250 },
        { wagesAtLeast: 270000, limit: 3500 },
        { wagesAtLeast: 280000, limit: 1750 },
        { wagesAtLeast: 290000, limit: 0 },
      ],
    },

    // Annual wages up to $50,000: WH = base + [(BASE - over) x rate] - (263 x allowances)
    lowWageFormulas: {
      single: [
        { over: 0, base: 263, rate: 0.0475 },
        { over: 4550, base: 479, rate: 0.0675 },
        { over: 11400, base: 941, rate: 0.0875 },
      ],
      married: [
        { over: 0, base: 263, rate: 0.0475 },
        { over: 9100, base: 695, rate: 0.0675 },
        { over: 22800, base: 1620, rate: 0.0875 },
      ],
    },

    // Annual wages of $50,000 or higher. `baseAtLeast` is the printed lower end of the BASE
    // range ("38,340 - 125,000"), `over` the amount subtracted from BASE inside the formula.
    highWageFormulas: {
      single: [
        { baseAtLeast: 38340, base: 678, over: 11400, rate: 0.0875 },
        { baseAtLeast: 125000, base: 10618, over: 125000, rate: 0.099 },
      ],
      married: [
        { baseAtLeast: 35430, base: 1357, over: 22800, rate: 0.0875 },
        { baseAtLeast: 250000, base: 21237, over: 250000, rate: 0.099 },
      ],
    },

    // "the tax for the pay period may be rounded to the nearest dollar, but it's not required".
    // The publication's worked examples and wage-bracket tables are in whole dollars.
    roundToWholeDollar: true,

    // No withholding statement or exemption certificate on file: 8 percent of wages.
    noStatementFlatRate: 0.08,

    // Form OR-W-4 Worksheet B (2026 instructions, Rev. 02-17-26). Used only to turn the
    // wizard's age-65 / blind count into Form OR-W-4 allowances for an employee who does not
    // itemize: additional standard deduction of $1,000 per taxpayer if married (or qualifying
    // surviving spouse), $1,200 for everyone else; line B4 divides by $3,200 and rounds to the
    // nearest whole number.
    worksheetB: {
      additionalStandardDeduction: { married: 1000, other: 1200 },
      deductionPerAllowance: 3200,
    },
  },
};
