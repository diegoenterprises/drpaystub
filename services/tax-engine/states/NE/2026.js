"use strict";

// Nebraska withholding rule pack for wages PAID in 2026.
//
// Every number below was read on 2026-11-29 from the Nebraska Department of
// Revenue Circular EN "Income Tax Withholding on Wages, Pensions and Annuities,
// and Gambling Winnings Paid on or after January 1, 2026" (Form 8-429-1998
// Rev. 11-2025): the Withholding Allowance Table on p. 9 and the Percentage
// Method Tables 1-8 on pp. 12-13. The annual tables and the $2,440 allowance
// were cross-checked against the USDA National Finance Center bulletin of
// 2026-03-25. The Department's withholding page says these tables are used
// through December 31, 2026, so there is one pack for the year.
//
// Each table is in "of excess over" form; wage amounts are the wages after
// subtracting withholding allowances. The table rates (2.26% to 4.60%) are the
// Tax Commissioner's withholding rates, not the statutory income tax rates.

module.exports = {
  stateCode: "NE",
  stateName: "NEBRASKA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title:
        "Nebraska Circular EN: Income Tax Withholding on Wages, Pensions and Annuities, and Gambling Winnings Paid on or after January 1, 2026",
      publisher: "Nebraska Department of Revenue",
      url: "https://revenue.nebraska.gov/sites/default/files/doc/business/Cir_En_2025/2026cir_en_whole.pdf",
      revision: "Form 8-429-1998 Rev. 11-2025 (supersedes Rev. 11-2024)",
      retrievedOn: "2026-11-29",
      pages: "p. 2 (special income tax withholding procedures); p. 9 (percentage method, withholding allowance table, wage bracket method); pp. 12-13 (Tables 1-8); pp. 14-31 (wage bracket tables)",
    },
    {
      title: "Nebraska Income Tax Withholding Percentage Method Tables (For Wages Paid on or After January 1, 2026)",
      publisher: "Nebraska Department of Revenue",
      url: "https://revenue.nebraska.gov/sites/revenue.nebraska.gov/files/doc/business/Cir_En_2025/2026_percent.pdf",
      revision: "Circular EN 2026, pp. 12-13",
      retrievedOn: "2026-11-29",
      pages: "Tables 1-8, Single (including head of household) and Married (including surviving spouse)",
    },
    {
      title: "Nebraska Income Tax Withholding Wage Bracket Tables, Weekly and Biweekly Payroll Periods (For Wages Paid on or After January 1, 2026)",
      publisher: "Nebraska Department of Revenue",
      url: "https://revenue.nebraska.gov/sites/revenue.nebraska.gov/files/doc/business/Cir_En_2025/2026_biweekly.pdf",
      revision: "Circular EN 2026, pp. 14-21",
      retrievedOn: "2026-11-29",
      pages: "wage-bracket rows used as test vectors (weekly tables: .../Cir_En_2025/2026_weekly.pdf)",
    },
    {
      title: "Form W-4N, Nebraska Withholding Allowance Certificate",
      publisher: "Nebraska Department of Revenue",
      url: "https://revenue.nebraska.gov/sites/default/files/doc/tax-forms/w4n.pdf",
      revision: "Form 8-810-2019 Rev. 1-2022 (supersedes Rev. 12-2020)",
      retrievedOn: "2026-11-29",
      pages: "Personal Allowances Worksheet lines 4a-4f; marital status boxes; lines 1-3",
    },
    {
      title: "Nebraska State Income Tax Withholding (NFC-26-1774374744), cross-check only",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1774374744.htm",
      revision: "Published 2026-03-25, effective pay period 04, 2026",
      retrievedOn: "2026-11-29",
      pages: "Withholding formula steps 5-8 and annual tax tables",
    },
  ],
  params: {
    // "Value of One Income Tax Withholding Allowance", effective January 1, 2026,
    // keyed by pay periods per year.
    allowanceValue: {
      52: 46.92, // Weekly
      26: 93.85, // Biweekly
      24: 101.67, // Semimonthly
      12: 203.33, // Monthly
      4: 610, // Quarterly
      2: 1220, // Semiannual
      1: 2440, // Annual
      260: 9.38, // Daily or Miscellaneous
    },
    // Percentage Method Tables 1-8, keyed by pay periods per year.
    percentageTables: {
      // Table 1 Weekly
      52: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 66, base: 0, rate: 0.0226 },
          { over: 129, base: 1.42, rate: 0.0322 },
          { over: 419, base: 10.76, rate: 0.0421 },
          { over: 608, base: 18.72, rate: 0.0435 },
          { over: 772, base: 25.85, rate: 0.0448 },
          { over: 1449, base: 56.18, rate: 0.046 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 158, base: 0, rate: 0.0226 },
          { over: 250, base: 2.08, rate: 0.0322 },
          { over: 623, base: 14.09, rate: 0.0421 },
          { over: 969, base: 28.66, rate: 0.0435 },
          { over: 1203, base: 38.84, rate: 0.0448 },
          { over: 1595, base: 56.40, rate: 0.046 },
        ],
      },
      // Table 2 Biweekly
      26: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 132, base: 0, rate: 0.0226 },
          { over: 258, base: 2.85, rate: 0.0322 },
          { over: 839, base: 21.56, rate: 0.0421 },
          { over: 1216, base: 37.43, rate: 0.0435 },
          { over: 1543, base: 51.65, rate: 0.0448 },
          { over: 2899, base: 112.40, rate: 0.046 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 315, base: 0, rate: 0.0226 },
          { over: 500, base: 4.18, rate: 0.0322 },
          { over: 1246, base: 28.20, rate: 0.0421 },
          { over: 1938, base: 57.33, rate: 0.0435 },
          { over: 2405, base: 77.64, rate: 0.0448 },
          { over: 3189, base: 112.76, rate: 0.046 },
        ],
      },
      // Table 3 Semimonthly
      24: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 143, base: 0, rate: 0.0226 },
          { over: 280, base: 3.10, rate: 0.0322 },
          { over: 909, base: 23.35, rate: 0.0421 },
          { over: 1317, base: 40.53, rate: 0.0435 },
          { over: 1672, base: 55.97, rate: 0.0448 },
          { over: 3140, base: 121.74, rate: 0.046 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 341, base: 0, rate: 0.0226 },
          { over: 542, base: 4.54, rate: 0.0322 },
          { over: 1350, base: 30.56, rate: 0.0421 },
          { over: 2100, base: 62.14, rate: 0.0435 },
          { over: 2605, base: 84.11, rate: 0.0448 },
          { over: 3455, base: 122.19, rate: 0.046 },
        ],
      },
      // Table 4 Monthly
      12: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 286, base: 0, rate: 0.0226 },
          { over: 559, base: 6.17, rate: 0.0322 },
          { over: 1818, base: 46.71, rate: 0.0421 },
          { over: 2634, base: 81.06, rate: 0.0435 },
          { over: 3344, base: 111.95, rate: 0.0448 },
          { over: 6281, base: 243.53, rate: 0.046 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 683, base: 0, rate: 0.0226 },
          { over: 1084, base: 9.06, rate: 0.0322 },
          { over: 2700, base: 61.10, rate: 0.0421 },
          { over: 4200, base: 124.25, rate: 0.0435 },
          { over: 5211, base: 168.23, rate: 0.0448 },
          { over: 6910, base: 244.35, rate: 0.046 },
        ],
      },
      // Table 5 Quarterly
      4: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 858, base: 0, rate: 0.0226 },
          { over: 1678, base: 18.53, rate: 0.0322 },
          { over: 5453, base: 140.09, rate: 0.0421 },
          { over: 7903, base: 243.24, rate: 0.0435 },
          { over: 10033, base: 335.90, rate: 0.0448 },
          { over: 18843, base: 730.59, rate: 0.046 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 2048, base: 0, rate: 0.0226 },
          { over: 3253, base: 27.23, rate: 0.0322 },
          { over: 8100, base: 183.30, rate: 0.0421 },
          { over: 12600, base: 372.75, rate: 0.0435 },
          { over: 15633, base: 504.69, rate: 0.0448 },
          { over: 20730, base: 733.04, rate: 0.046 },
        ],
      },
      // Table 6 Semiannual
      2: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 1715, base: 0, rate: 0.0226 },
          { over: 3355, base: 37.06, rate: 0.0322 },
          { over: 10905, base: 280.17, rate: 0.0421 },
          { over: 15805, base: 486.46, rate: 0.0435 },
          { over: 20065, base: 671.77, rate: 0.0448 },
          { over: 37685, base: 1461.15, rate: 0.046 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 4095, base: 0, rate: 0.0226 },
          { over: 6505, base: 54.47, rate: 0.0322 },
          { over: 16200, base: 366.65, rate: 0.0421 },
          { over: 25200, base: 745.55, rate: 0.0435 },
          { over: 31265, base: 1009.38, rate: 0.0448 },
          { over: 41460, base: 1466.12, rate: 0.046 },
        ],
      },
      // Table 7 Annual
      1: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 3430, base: 0, rate: 0.0226 },
          { over: 6710, base: 74.13, rate: 0.0322 },
          { over: 21810, base: 560.35, rate: 0.0421 },
          { over: 31610, base: 972.93, rate: 0.0435 },
          { over: 40130, base: 1343.55, rate: 0.0448 },
          { over: 75370, base: 2922.30, rate: 0.046 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 8190, base: 0, rate: 0.0226 },
          { over: 13010, base: 108.93, rate: 0.0322 },
          { over: 32400, base: 733.29, rate: 0.0421 },
          { over: 50400, base: 1491.09, rate: 0.0435 },
          { over: 62530, base: 2018.75, rate: 0.0448 },
          { over: 82920, base: 2932.22, rate: 0.046 },
        ],
      },
      // Table 8 Daily or Miscellaneous
      260: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 13, base: 0, rate: 0.0226 },
          { over: 26, base: 0.29, rate: 0.0322 },
          { over: 84, base: 2.16, rate: 0.0421 },
          { over: 122, base: 3.76, rate: 0.0435 },
          { over: 154, base: 5.15, rate: 0.0448 },
          { over: 290, base: 11.24, rate: 0.046 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 32, base: 0, rate: 0.0226 },
          { over: 50, base: 0.41, rate: 0.0322 },
          { over: 125, base: 2.83, rate: 0.0421 },
          { over: 194, base: 5.73, rate: 0.0435 },
          { over: 241, base: 7.77, rate: 0.0448 },
          { over: 319, base: 11.26, rate: 0.046 },
        ],
      },
    },
    // Special income tax withholding procedure (Circular EN p. 2 and p. 9):
    // every employer with more than 24 employees must withhold at least 1.5% of
    // each employee's taxable wages unless the employee documents a lesser
    // amount. Percentage method rule: if the computed amount is less than 1.5%
    // of the taxable wage amount, adjust it to at least 50% of the withholding
    // for a single employee with one allowance, or a married employee with two.
    specialWithholding: {
      minimumRate: 0.015,
      referenceFraction: 0.5,
      referenceAllowances: { single: 1, married: 2 },
      employerMoreThanEmployees: 24,
    },
    // The Circular EN gives no rounding instruction; its wage-bracket tables are
    // printed in dollars and cents.
    rounding: "nearest-cent",
    // Informational (not used by the aggregate method): optional flat rate on
    // supplemental wages.
    supplementalFlatRate: 0.035,
  },
};
