"use strict";

// Massachusetts income tax withholding - wages paid on or after January 1, 2026.
//
// Source of every number: Massachusetts Department of Revenue, Circular M,
// "Income Tax Withholding Tables at 5.0% Effective January 1, 2026" (Rev. 12/25),
// p. 12 "How to use the percentage method" (regular wages) and p. 13 (periodic and
// supplemental payments), plus Form M-4 (Rev. 3/24) for how exemptions are counted.
//
// Keys of the per-period maps are pay periods per year:
//   52 weekly, 26 biweekly, 24 semimonthly, 12 monthly, 260 daily, 1 annual,
//   4 quarterly, 2 semiannual.

module.exports = {
  stateCode: "MA",
  stateName: "MASSACHUSETTS",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Circular M, Massachusetts Income Tax Withholding Tables at 5.0% Effective January 1, 2026",
      publisher: "Massachusetts Department of Revenue",
      url: "https://www.mass.gov/doc/massachusetts-circular-m-income-tax-withholding-tables-at-50-effective-january-1-2026/download",
      revision: "Rev. 12/25",
      retrievedOn: "2026-11-29",
      pages: "p. 12 (percentage method, steps 1-7), p. 13 (periodic payments, supplemental example), pp. 2-11 (wage-bracket tables)",
    },
    {
      title: "Form M-4, Massachusetts Employee's Withholding Exemption Certificate",
      publisher: "Massachusetts Department of Revenue",
      url: "https://www.mass.gov/doc/form-m-4-massachusetts-employees-withholding-exemption-certificate/download",
      revision: "Rev. 3/24",
      retrievedOn: "2026-11-29",
      pages: "Lines 1-5, boxes A-D, instructions A-D",
    },
    {
      title: "Massachusetts 4% surtax on taxable income (2026 threshold $1,107,750; employer withholding per Circular M)",
      publisher: "Massachusetts Department of Revenue",
      url: "https://mass.gov/info-details/4-surtax-on-taxable-income-over-1000000",
      revision: "Updated June 1, 2026",
      retrievedOn: "2026-11-29",
      pages: "Thresholds by year; withholding section",
    },
    {
      title: "Massachusetts tax rates (wages 5.00%; 4% surtax over $1,107,750 for tax year 2026)",
      publisher: "Massachusetts Department of Revenue",
      url: "https://www.mass.gov/info-details/tax-rates",
      revision: "Updated December 30, 2025",
      retrievedOn: "2026-11-29",
      pages: "Personal income tax rates",
    },
    {
      title: "Topic no. 751, Social Security and Medicare withholding rates (6.2% and 1.45%)",
      publisher: "Internal Revenue Service",
      url: "https://www.irs.gov/taxtopics/tc751",
      revision: "Page last reviewed or updated 09-Nov-2026",
      retrievedOn: "2026-11-29",
      pages: "Rates used only to estimate the Step 1 FICA/Medicare deduction when the actual deduction is not supplied",
    },
    {
      title: "Massachusetts State Income Tax Withholding (NFC-26-1769797447) - cross-check only",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1769797447.htm",
      revision: "Published June 9, 2026",
      retrievedOn: "2026-11-29",
      pages: "Tax formula",
    },
  ],
  params: {
    method: "Circular M percentage method (p. 12)",

    // Step 1: amounts deducted for U.S. Social Security (FICA), Medicare, Massachusetts,
    // United States or Railroad Retirement systems; "The total amount subtracted may not
    // exceed $2,000"; discontinue the step once the year's total reaches the maximum.
    retirementDeduction: {
      annualMaximum: 2000,
      // Used only to estimate the deduction when the caller does not supply the actual
      // amounts withheld (IRS Topic 751: employee Social Security 6.2%, Medicare 1.45%).
      socialSecurityRate: 0.062,
      medicareRate: 0.0145,
    },

    // Step 2: exemption factors for the payroll period (Circular M p. 12).
    //   `one`           - employee claims "1"
    //   `perExemption`,
    //   `plus`          - employee claims more than "1": perExemption x number claimed, plus `plus`
    // Quarterly and semiannual rows are not printed on p. 12 for wages; they are the
    // amounts Circular M p. 13 (section G) prints for periodic payments.
    exemptionFactors: {
      52: { one: 85, perExemption: 19, plus: 66 },
      26: { one: 169, perExemption: 38, plus: 131 },
      24: { one: 183, perExemption: 42, plus: 141 },
      12: { one: 367, perExemption: 83, plus: 284 },
      260: { one: 12, perExemption: 3, plus: 9 },
      1: { one: 4400, perExemption: 1000, plus: 3400 },
      4: { one: 1100, perExemption: 250, plus: 850 },
      2: { one: 2200, perExemption: 500, plus: 1700 },
    },
    // Form M-4 line 2 / Circular M pp. 2-10: "A claimed spouse counts as "4" exemptions".
    spouseExemptions: 4,

    // Steps 3-5: annualize, 5% up to the surtax threshold, 9% (5% + 4% surtax) above it,
    // divide by the number of pay periods. $1,107,750 is "the 2026 inflation-adjusted
    // threshold for the 4% surtax" (Circular M p. 12 footnote).
    rate: 0.05,
    surtaxThreshold: 1107750,
    rateAboveSurtaxThreshold: 0.09,

    // Step 6: head of household tax value subtracted from the step 5 result.
    // Quarterly and semiannual values are the printed annual $120.00 divided by 4 and 2
    // (equal to 5% of the $600 / $1,200 amounts printed on p. 13 for periodic payments).
    headOfHouseholdTaxValue: { 52: 2.31, 26: 4.62, 24: 5, 12: 10, 260: 0.33, 1: 120, 4: 30, 2: 60 },

    // Step 7: blindness tax value, per blind person (employee and/or spouse).
    // Quarterly and semiannual values are the printed annual $110.00 divided by 4 and 2
    // (equal to 5% of the $550 / $1,100 amounts printed on p. 13 for periodic payments).
    blindnessTaxValue: { 52: 2.12, 26: 4.23, 24: 4.58, 12: 9.17, 260: 0.3, 1: 110, 4: 27.5, 2: 55 },

    // "Do not withhold from employees who claim one or more exemptions if their wages are
    // less than" these amounts (Circular M p. 12). Quarterly and semiannual values are the
    // printed annual $8,000 divided by 4 and 2.
    noWithholdingBelowWages: { 52: 154, 26: 308, 24: 333, 12: 667, 260: 22, 1: 8000, 4: 2000, 2: 4000 },

    // Pay periods whose values above are not printed for wages on p. 12 (see comments).
    periodsNotPrintedForWages: [4, 2],

    // Circular M gives no rounding rule; its tables print dollars and cents.
    rounding: "cent-half-up",
  },
};
