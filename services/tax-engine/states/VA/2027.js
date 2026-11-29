"use strict";

// Virginia income tax withholding: wages paid in 2027.
//
// Virginia Tax has published "Employer Withholding Tables (January 2027 and Later)"
// ("Withholding Table for Wages Paid January 1, 2027, to December 31, 2027"), read on
// 2026-11-29. It is headed "Effective for wages paid after January 1, 2027, but before
// January 1, 2028" and states: "The tables apply to the increases in the standard
// deduction for taxable year 2027 only ($9,200 for single filers and $18,400 for married
// filers filing jointly)." Only the standard deduction in step 1 differs from 2026.
// Because the publication covers taxable year 2027 only, do not carry this pack into 2028.

module.exports = {
  stateCode: "VA",
  stateName: "VIRGINIA",
  taxYear: 2027,
  effectiveFrom: "2027-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title:
        "Employer Withholding Tables (January 2027 and Later): Withholding Table for Wages Paid January 1, 2027, to December 31, 2027",
      publisher: "Virginia Department of Taxation (Virginia Tax)",
      url: "https://www.tax.virginia.gov/sites/default/files/taxforms/withholding/any/employer-withholding-tables-january-2027-and-later-any.pdf",
      revision: "Effective for wages paid after January 1, 2027, but before January 1, 2028",
      retrievedOn: "2026-11-29",
      pages:
        "Formula for Computing Tax to be Withheld; Example; Pay Period Conversion Table (P); Weekly, Bi-weekly, Semi-monthly and Monthly tables",
    },
  ],
  notes:
    "Published for wages paid January 1, 2027 through December 31, 2027 only (standard deduction increase for taxable year 2027 only).",
  params: {
    // Step 1: (G)P - [$9,200 + (E1 x $930) + (E2 x $800)] = T
    standardDeduction: 9200,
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
    // Semi-monthly 24, Bi-weekly 26, Weekly 52, Daily 300.
    payPeriodConversion: { 260: 300 },
    // See 2026.js: the worked example shows W in whole dollars ($720 + $1,882 = $2,602;
    // $2,602 / 24 = $108.42, against $108.41 unrounded); the Weekly table printed to the
    // cent equals W / P without intermediate rounding.
    roundAnnualTaxToDollar: false,
  },
};
