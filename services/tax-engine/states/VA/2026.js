"use strict";

// Virginia income tax withholding: wages paid in 2026.
//
// Every number below was read on 2026-11-29 from Virginia Tax publications:
//   * "Income Tax Withholding Guide for Employers" (Form 2614086, Rev. 10/26), section
//     "Formula for Computing Tax to be Withheld", pp. 21-22;
//   * "Employer Withholding Tables (July 2025 - December 2026)" ("Withholding Tables for
//     Wages Paid after July 1, 2025"), which prints the same formula, the Pay Period
//     Conversion Table and the wage-bracket tables used as test anchors.
// The formula is headed "Effective for wages paid after July 1, 2025 (for Taxable Year
// 2025 and after filers)". It was not revised during 2026; Virginia Tax lists this edition
// for July 2025 through December 2026 and a separate edition for January 2027 and later.

module.exports = {
  stateCode: "VA",
  stateName: "VIRGINIA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Income Tax Withholding Guide for Employers (Form 2614086)",
      publisher: "Virginia Department of Taxation (Virginia Tax)",
      url: "https://www.tax.virginia.gov/sites/default/files/vatax-pdf/employer-withholding-instructions.pdf",
      revision: "Rev. 10/26",
      retrievedOn: "2026-11-29",
      pages:
        "p. 21 (Formula for Computing Tax to be Withheld; standard deduction note), p. 22 (Example; Pay Period Conversion Table (P))",
    },
    {
      title:
        "Employer Withholding Tables (July 2025 - December 2026): Withholding Tables for Wages Paid after July 1, 2025",
      publisher: "Virginia Department of Taxation (Virginia Tax)",
      url: "https://www.tax.virginia.gov/sites/default/files/taxforms/withholding/any/employer-withholding-tables-july-2025-december-2026-any.pdf",
      revision: "Effective for wages paid after July 1, 2025",
      retrievedOn: "2026-11-29",
      pages:
        "Formula for Computing Tax to be Withheld; Pay Period Conversion Table (P); Daily, Weekly, Bi-weekly, Semi-monthly and Monthly tables",
    },
  ],
  params: {
    // Step 1: (G)P - [$8,750 + (E1 x $930) + (E2 x $800)] = T
    standardDeduction: 8750,
    personalExemption: 930, // E1: personal and dependent exemptions
    age65BlindExemption: 800, // E2: age 65 and over & blind exemptions
    // Step 2: "If T is: ... W is:"
    rateSchedule: [
      { over: 0, base: 0, rate: 0.02 }, // not over $3,000: 2% of T
      { over: 3000, base: 60, rate: 0.03 }, // $60 + (3% of excess over $3,000)
      { over: 5000, base: 120, rate: 0.05 }, // $120 + (5% of excess over $5,000)
      { over: 17000, base: 720, rate: 0.0575 }, // $720 + (5.75% of excess over $17,000)
    ],
    // Pay Period Conversion Table (P): Annual 1, Semiannual 2, Quarterly 4, Monthly 12,
    // Semi-monthly 24, Bi-weekly 26, Weekly 52, Daily 300. Only the daily value differs
    // from the pay-period count the engine passes in (260), so it is the only override.
    payPeriodConversion: { 260: 300 },
    // The formula has no rounding step and Virginia's Daily and Weekly tables (printed to
    // the cent) equal W / P without intermediate rounding. The guide's worked example
    // shows W in whole dollars ($720 + $1,908 = $2,628; $2,628 / 24 = $109.50, against
    // $109.48 unrounded); set this to true to reproduce that presentation.
    roundAnnualTaxToDollar: false,
  },
};
