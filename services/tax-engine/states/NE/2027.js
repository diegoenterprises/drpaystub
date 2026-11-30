"use strict";

// Nebraska withholding rule pack for wages PAID on or after January 1, 2027.
//
// The Nebraska Department of Revenue has published the 2027 Circular EN
// ("Income Tax Withholding on Wages, Pensions and Annuities, and Gambling
// Winnings Paid on or after January 1, 2027", Form 8-429-1998 Rev. 8-2026,
// superseding Rev. 11-2025). Its withholding page states that all tables within
// the Circular EN have changed and are to be used for payments on or after
// January 1, 2027. Every number below was read on 2026-11-29 from that
// publication: the Withholding Allowance Table on p. 9 and the Percentage
// Method Tables 1-8 on pp. 12-13.
//
// Each table is in "of excess over" form; wage amounts are the wages after
// subtracting withholding allowances. The table rates (2.26% to 4.03%) are the
// Tax Commissioner's withholding rates, not the statutory income tax rates.

module.exports = {
  stateCode: "NE",
  stateName: "NEBRASKA",
  taxYear: 2027,
  effectiveFrom: "2027-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title:
        "Nebraska Circular EN: Income Tax Withholding on Wages, Pensions and Annuities, and Gambling Winnings Paid on or after January 1, 2027",
      publisher: "Nebraska Department of Revenue",
      url: "https://revenue.nebraska.gov/sites/default/files/doc/business/Cir_En_2026/2027cir_en_whole.pdf",
      revision: "Form 8-429-1998 Rev. 8-2026 (supersedes Rev. 11-2025)",
      retrievedOn: "2026-11-29",
      pages: "p. 2 (special income tax withholding procedures); p. 9 (percentage method, withholding allowance table, wage bracket method); pp. 12-13 (Tables 1-8); pp. 14-31 (wage bracket tables)",
    },
    {
      title: "Nebraska Income Tax Withholding Percentage Method Tables (For Wages Paid on or After January 1, 2027)",
      publisher: "Nebraska Department of Revenue",
      url: "https://revenue.nebraska.gov/sites/revenue.nebraska.gov/files/doc/business/Cir_En_2026/2027_percent.pdf",
      revision: "Circular EN 2027, pp. 12-13",
      retrievedOn: "2026-11-29",
      pages: "Tables 1-8, Single (including head of household) and Married (including surviving spouse)",
    },
    {
      title: "Circular EN Instructions (wages paid on or after January 1, 2027)",
      publisher: "Nebraska Department of Revenue",
      url: "https://revenue.nebraska.gov/sites/revenue.nebraska.gov/files/doc/business/Cir_En_2026/2027_instruct.pdf",
      revision: "Circular EN 2027, p. 9",
      retrievedOn: "2026-11-29",
      pages: "Percentage Method steps; Withholding Allowance Table effective January 1, 2027; Wage Bracket Method",
    },
    {
      title: "Nebraska Income Tax Withholding Wage Bracket Tables, Biweekly and Monthly Payroll Periods (For Wages Paid on or After January 1, 2027)",
      publisher: "Nebraska Department of Revenue",
      url: "https://revenue.nebraska.gov/sites/revenue.nebraska.gov/files/doc/business/Cir_En_2026/2027_biweekly.pdf",
      revision: "Circular EN 2027, pp. 18-21 and 26-29",
      retrievedOn: "2026-11-29",
      pages: "wage-bracket rows used as test vectors (monthly tables: .../Cir_En_2026/2027_monthly.pdf)",
    },
    {
      title: "Form W-4N, Nebraska Withholding Allowance Certificate",
      publisher: "Nebraska Department of Revenue",
      url: "https://revenue.nebraska.gov/sites/default/files/doc/tax-forms/w4n.pdf",
      revision: "Form 8-810-2019 Rev. 1-2022 (supersedes Rev. 12-2020)",
      retrievedOn: "2026-11-29",
      pages: "Personal Allowances Worksheet lines 4a-4f; marital status boxes; lines 1-3",
    },
  ],
  params: {
    // "Value of One Income Tax Withholding Allowance", effective January 1, 2027,
    // keyed by pay periods per year.
    allowanceValue: {
      52: 48.27, // Weekly
      26: 96.54, // Biweekly
      24: 104.58, // Semimonthly
      12: 209.17, // Monthly
      4: 627.50, // Quarterly
      2: 1255, // Semiannual
      1: 2510, // Annual
      260: 9.65, // Daily or Miscellaneous
    },
    // Percentage Method Tables 1-8, keyed by pay periods per year.
    percentageTables: {
      // Table 1 Weekly
      52: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 68, base: 0, rate: 0.0226 },
          { over: 133, base: 1.47, rate: 0.0322 },
          { over: 432, base: 11.10, rate: 0.0369 },
          { over: 626, base: 18.26, rate: 0.0381 },
          { over: 794, base: 24.66, rate: 0.0393 },
          { over: 1492, base: 52.09, rate: 0.0403 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 162, base: 0, rate: 0.0226 },
          { over: 258, base: 2.17, rate: 0.0322 },
          { over: 642, base: 14.53, rate: 0.0369 },
          { over: 998, base: 27.67, rate: 0.0381 },
          { over: 1238, base: 36.81, rate: 0.0393 },
          { over: 1642, base: 52.69, rate: 0.0403 },
        ],
      },
      // Table 2 Biweekly
      26: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 136, base: 0, rate: 0.0226 },
          { over: 266, base: 2.94, rate: 0.0322 },
          { over: 863, base: 22.16, rate: 0.0369 },
          { over: 1252, base: 36.51, rate: 0.0381 },
          { over: 1589, base: 49.35, rate: 0.0393 },
          { over: 2984, base: 104.17, rate: 0.0403 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 324, base: 0, rate: 0.0226 },
          { over: 515, base: 4.32, rate: 0.0322 },
          { over: 1283, base: 29.05, rate: 0.0369 },
          { over: 1996, base: 55.36, rate: 0.0381 },
          { over: 2476, base: 73.65, rate: 0.0393 },
          { over: 3283, base: 105.37, rate: 0.0403 },
        ],
      },
      // Table 3 Semimonthly
      24: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 147, base: 0, rate: 0.0226 },
          { over: 288, base: 3.19, rate: 0.0322 },
          { over: 935, base: 24.02, rate: 0.0369 },
          { over: 1356, base: 39.55, rate: 0.0381 },
          { over: 1721, base: 53.46, rate: 0.0393 },
          { over: 3233, base: 112.88, rate: 0.0403 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 351, base: 0, rate: 0.0226 },
          { over: 558, base: 4.68, rate: 0.0322 },
          { over: 1390, base: 31.47, rate: 0.0369 },
          { over: 2162, base: 59.96, rate: 0.0381 },
          { over: 2682, base: 79.77, rate: 0.0393 },
          { over: 3557, base: 114.16, rate: 0.0403 },
        ],
      },
      // Table 4 Monthly
      12: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 294, base: 0, rate: 0.0226 },
          { over: 576, base: 6.37, rate: 0.0322 },
          { over: 1871, base: 48.07, rate: 0.0369 },
          { over: 2712, base: 79.10, rate: 0.0381 },
          { over: 3443, base: 106.95, rate: 0.0393 },
          { over: 6466, base: 225.75, rate: 0.0403 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 703, base: 0, rate: 0.0226 },
          { over: 1116, base: 9.33, rate: 0.0322 },
          { over: 2780, base: 62.91, rate: 0.0369 },
          { over: 4324, base: 119.88, rate: 0.0381 },
          { over: 5364, base: 159.50, rate: 0.0393 },
          { over: 7114, base: 228.28, rate: 0.0403 },
        ],
      },
      // Table 5 Quarterly
      4: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 883, base: 0, rate: 0.0226 },
          { over: 1728, base: 19.10, rate: 0.0322 },
          { over: 5613, base: 144.20, rate: 0.0369 },
          { over: 8135, base: 237.26, rate: 0.0381 },
          { over: 10328, base: 320.81, rate: 0.0393 },
          { over: 19398, base: 677.26, rate: 0.0403 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 2108, base: 0, rate: 0.0226 },
          { over: 3348, base: 28.02, rate: 0.0322 },
          { over: 8340, base: 188.76, rate: 0.0369 },
          { over: 12973, base: 359.72, rate: 0.0381 },
          { over: 16093, base: 478.59, rate: 0.0393 },
          { over: 21343, base: 684.92, rate: 0.0403 },
        ],
      },
      // Table 6 Semiannual
      2: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 1765, base: 0, rate: 0.0226 },
          { over: 3455, base: 38.19, rate: 0.0322 },
          { over: 11225, base: 288.38, rate: 0.0369 },
          { over: 16270, base: 474.54, rate: 0.0381 },
          { over: 20655, base: 641.61, rate: 0.0393 },
          { over: 38795, base: 1354.51, rate: 0.0403 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 4215, base: 0, rate: 0.0226 },
          { over: 6695, base: 56.05, rate: 0.0322 },
          { over: 16680, base: 377.57, rate: 0.0369 },
          { over: 25945, base: 719.45, rate: 0.0381 },
          { over: 32185, base: 957.19, rate: 0.0393 },
          { over: 42685, base: 1369.84, rate: 0.0403 },
        ],
      },
      // Table 7 Annual
      1: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 3530, base: 0, rate: 0.0226 },
          { over: 6910, base: 76.39, rate: 0.0322 },
          { over: 22450, base: 576.78, rate: 0.0369 },
          { over: 32540, base: 949.10, rate: 0.0381 },
          { over: 41310, base: 1283.24, rate: 0.0393 },
          { over: 77590, base: 2709.04, rate: 0.0403 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 8430, base: 0, rate: 0.0226 },
          { over: 13390, base: 112.10, rate: 0.0322 },
          { over: 33360, base: 755.13, rate: 0.0369 },
          { over: 51890, base: 1438.89, rate: 0.0381 },
          { over: 64370, base: 1914.38, rate: 0.0393 },
          { over: 85370, base: 2739.68, rate: 0.0403 },
        ],
      },
      // Table 8 Daily or Miscellaneous
      260: {
        single: [
          { over: 0, base: 0, rate: 0 },
          { over: 14, base: 0, rate: 0.0226 },
          { over: 27, base: 0.29, rate: 0.0322 },
          { over: 86, base: 2.19, rate: 0.0369 },
          { over: 125, base: 3.63, rate: 0.0381 },
          { over: 159, base: 4.93, rate: 0.0393 },
          { over: 298, base: 10.39, rate: 0.0403 },
        ],
        married: [
          { over: 0, base: 0, rate: 0 },
          { over: 32, base: 0, rate: 0.0226 },
          { over: 52, base: 0.45, rate: 0.0322 },
          { over: 128, base: 2.90, rate: 0.0369 },
          { over: 200, base: 5.56, rate: 0.0381 },
          { over: 248, base: 7.39, rate: 0.0393 },
          { over: 328, base: 10.53, rate: 0.0403 },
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
