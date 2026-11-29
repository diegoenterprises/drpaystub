"use strict";

// North Dakota wage withholding for wages paid in 2026.
//
// Primary source: Office of State Tax Commissioner, "Income Tax Withholding Rates and
// Instructions - 2026 Calendar Year" ("For wages paid in 2026").
//   * Section 1 (Forms W-4 before 2020), pp. 2-6: percentage method steps, the amount of
//     one withholding allowance per payroll period, the rounding rule, the worked example
//     and Tables 1-8 were read directly from the booklet.
//   * Section 2 (Forms W-4 for 2020 and after), pp. 45-56: NOT readable with the fetch tool
//     on 2026-11-29 (it returns only the first 50,093 characters of the PDF, which end on
//     p. 22). The Section 2 annual tables below were therefore read from the USDA National
//     Finance Center bulletin that transcribes them, and checked against two State
//     documents: the booklet's own Section 1 annual Table 7 (Single and Married are
//     identical) and the State's 2026 Form ND-1ES tax rate schedules (every table equals a
//     schedule with a constant added to both thresholds: single 49,575 + 8,050; married
//     filing separately 41,400 + 16,100; head of household 66,400 + 12,075, with identical
//     base amounts). See docs/certification/states/ND.md.
//
// Each row reads "Over `over` but not over `notOver`: `base` plus `rate` of excess over
// `over`". Wages not over the first row's `over` have zero withholding.

module.exports = {
  stateCode: "ND",
  stateName: "NORTH DAKOTA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Income Tax Withholding Rates and Instructions - 2026 Calendar Year (for wages paid in 2026)",
      publisher: "North Dakota Office of State Tax Commissioner",
      url: "https://www.tax.nd.gov/sites/www/files/documents/forms/individual/2026-iit/2026-income-tax-withholding-rates-booklet.pdf",
      revision: "2026 calendar year edition (listed under 2025 on tax.nd.gov/forms)",
      retrievedOn: "2026-11-29",
      pages: "pp. 1-6 (Introduction, Section 1 percentage method, Tables 1-8), pp. 7-20 (wage bracket spot values); pp. 45-57 not readable with the fetch tool",
    },
    {
      title: "North Dakota State Income Tax Withholding (bulletin NFC-26-1767646699)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1767646699.htm",
      revision: "Published August 5, 2026, effective Pay Period 13, 2026",
      retrievedOn: "2026-11-29",
      pages: "web page (annual tables for pre-2020 and 2020-or-later Forms W-4; $5,050 allowance; whole-dollar rounding)",
    },
    {
      title: "Form ND-1ES 2026 Estimated Income Tax - Individuals (2026 Tax Rate Schedules)",
      publisher: "North Dakota Office of State Tax Commissioner",
      url: "https://www.tax.nd.gov/sites/www/files/documents/forms/software-developer/individual-income-forms/28709-form-nd-1es-2026%20final.pdf",
      revision: "SFN 28709 (12-2025)",
      retrievedOn: "2026-11-29",
      pages: "p. 2 (2026 Tax Rate Schedules)",
    },
    {
      title: "Income Tax Withholding (page linking the booklet in force)",
      publisher: "North Dakota Office of State Tax Commissioner",
      url: "https://www.tax.nd.gov/income-tax-withholding",
      revision: "page as published on 2026-11-29",
      retrievedOn: "2026-11-29",
      pages: "web page",
    },
  ],
  params: {
    publication: "ND Income Tax Withholding Rates and Instructions, 2026 calendar year",

    // Table used for each wizard filing status with a 2020-or-later Form W-4.
    // A pre-2020 form has only Single (including head of household) and Married tables.
    filingStatusTable: {
      single: "single",
      marriedSeparate: "single",
      marriedJoint: "married",
      headOfHousehold: "headOfHousehold",
    },

    // Section 1, step 1 (booklet p. 3): amount of one withholding allowance, by payroll
    // period, for Forms W-4 from before 2020 only. Figures exactly as printed.
    allowancePerPeriod: {
      52: 97,
      26: 194,
      24: 210,
      12: 420,
      4: 1268,
      2: 2525,
      1: 5050,
      260: 19,
    },

    // "2026 Percentage Method Tables", Tables 1-8 (booklet pp. 4-5), keyed by pay periods
    // per year. `single` is "(a) SINGLE person (including head of household)" and `married`
    // is "(b) MARRIED person".
    periodTables: {
      // Table 1 - Weekly Payroll Period
      52: {
        single: [
          { over: 1108, notOver: 4970, base: 0, rate: 0.0195 },
          { over: 4970, notOver: null, base: 75.31, rate: 0.025 },
        ],
        married: [
          { over: 1106, notOver: 3241, base: 0, rate: 0.0195 },
          { over: 3241, notOver: null, base: 41.63, rate: 0.025 },
        ],
      },
      // Table 2 - Biweekly Payroll Period
      26: {
        single: [
          { over: 2216, notOver: 9940, base: 0, rate: 0.0195 },
          { over: 9940, notOver: null, base: 150.62, rate: 0.025 },
        ],
        married: [
          { over: 2212, notOver: 6482, base: 0, rate: 0.0195 },
          { over: 6482, notOver: null, base: 83.27, rate: 0.025 },
        ],
      },
      // Table 3 - Semimonthly Payroll Period
      24: {
        single: [
          { over: 2401, notOver: 10769, base: 0, rate: 0.0195 },
          { over: 10769, notOver: null, base: 163.18, rate: 0.025 },
        ],
        married: [
          { over: 2396, notOver: 7022, base: 0, rate: 0.0195 },
          { over: 7022, notOver: null, base: 90.21, rate: 0.025 },
        ],
      },
      // Table 4 - Monthly Payroll Period
      12: {
        single: [
          { over: 4802, notOver: 21538, base: 0, rate: 0.0195 },
          { over: 21538, notOver: null, base: 326.35, rate: 0.025 },
        ],
        married: [
          { over: 4792, notOver: 14044, base: 0, rate: 0.0195 },
          { over: 14044, notOver: null, base: 180.41, rate: 0.025 },
        ],
      },
      // Table 5 - Quarterly Payroll Period
      4: {
        single: [
          { over: 14406, notOver: 64613, base: 0, rate: 0.0195 },
          { over: 64613, notOver: null, base: 979.04, rate: 0.025 },
        ],
        married: [
          { over: 14375, notOver: 42131, base: 0, rate: 0.0195 },
          { over: 42131, notOver: null, base: 541.24, rate: 0.025 },
        ],
      },
      // Table 6 - Semiannual Payroll Period
      2: {
        single: [
          { over: 28813, notOver: 129225, base: 0, rate: 0.0195 },
          { over: 129225, notOver: null, base: 1958.03, rate: 0.025 },
        ],
        married: [
          { over: 28750, notOver: 84263, base: 0, rate: 0.0195 },
          { over: 84263, notOver: null, base: 1082.5, rate: 0.025 },
        ],
      },
      // Table 7 - Annual Payroll Period
      1: {
        single: [
          { over: 57625, notOver: 258450, base: 0, rate: 0.0195 },
          { over: 258450, notOver: null, base: 3916.09, rate: 0.025 },
        ],
        married: [
          { over: 57500, notOver: 168525, base: 0, rate: 0.0195 },
          { over: 168525, notOver: null, base: 2164.99, rate: 0.025 },
        ],
      },
      // Table 8 - Daily or Miscellaneous Payroll Period (wages divided by the number of
      // days in the payroll period; one day for a daily payroll)
      260: {
        single: [
          { over: 222, notOver: 994, base: 0, rate: 0.0195 },
          { over: 994, notOver: null, base: 15.05, rate: 0.025 },
        ],
        married: [
          { over: 221, notOver: 648, base: 0, rate: 0.0195 },
          { over: 648, notOver: null, base: 8.33, rate: 0.025 },
        ],
      },
    },

    // Annual tables for Forms W-4 dated 2020 or later, as transcribed in USDA NFC bulletin
    // NFC-26-1767646699: "Single (Including Married Filing Separate)", "Married Filing
    // Jointly (Including Married)" and "Head of Household". Single and married equal
    // Table 7 above; the formula uses only the head-of-household rows from here.
    annualTables2020: {
      single: [
        { over: 57625, notOver: 258450, base: 0, rate: 0.0195 },
        { over: 258450, notOver: null, base: 3916.09, rate: 0.025 },
      ],
      married: [
        { over: 57500, notOver: 168525, base: 0, rate: 0.0195 },
        { over: 168525, notOver: null, base: 2164.99, rate: 0.025 },
      ],
      headOfHousehold: [
        { over: 78475, notOver: 289675, base: 0, rate: 0.0195 },
        { over: 289675, notOver: null, base: 4118.4, rate: 0.025 },
      ],
    },
  },
};
