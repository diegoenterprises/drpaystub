"use strict";

// California personal income tax (PIT) withholding - wages paid in 2026.
//
// Every number in this file was read on 2026-11-29 from the Employment Development
// Department (EDD) publication "California Withholding Schedules for 2026 - Method B
// (Exact Calculation Method)" (the schedule pages the California Employer's Guide, DE 44,
// reproduces from its page 43). The transcription was checked three ways: two independent
// readings of the PDF, an arithmetic chain check of every "plus" column (each accumulated
// amount equals the previous one plus rate x bracket width, within half a cent), and the
// annual tables in the USDA National Finance Center bulletin NFC-26-1777466554.
//
// Layout of each payroll period: Tables 1-4 values for that period, then the three
// Method B tax rate tables ("over ... but not over ... rate ... plus").
// Money is dollars, rates are decimal fractions.

module.exports = {
  stateCode: "CA",
  stateName: "CALIFORNIA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "California Withholding Schedules for 2026 - Method B (Exact Calculation Method)",
      publisher: "California Employment Development Department (EDD)",
      url: "https://edd.ca.gov/siteassets/files/pdf_pub_ctr/26methb.pdf",
      revision: "2026 edition (INTERNET), 10 pages, no revision date printed",
      retrievedOn: "2026-11-29",
      pages: "pp. 1-4 (method and Examples A-F), pp. 5-6 (Tables 1-4), pp. 7-10 (Tables 5-28)",
    },
    {
      title: "California Employer's Guide (DE 44), 2026",
      publisher: "California Employment Development Department (EDD)",
      url: "https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de44.pdf",
      revision: "DE 44 Rev. 52 (4-26)",
      retrievedOn: "2026-11-29",
      pages: "p. 20 (California Withholding Schedules for 2026), p. 43 (Method B); default when no DE 4 is on file",
    },
    {
      title: "Employee's Withholding Allowance Certificate (DE 4)",
      publisher: "California Employment Development Department (EDD)",
      url: "https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de4.pdf",
      revision: "DE 4 Rev. 56 (1-26)",
      retrievedOn: "2026-11-29",
      pages: "p. 1 (filing status, lines 1a-2), Worksheet A (regular withholding allowances)",
    },
    {
      title: "California State Income Tax Withholding (bulletin NFC-26-1777466554, cross-check only)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1777466554.htm",
      revision: "Published 2026-07-06",
      retrievedOn: "2026-11-29",
      pages: "annual formula and tax rate tables",
    },
  ],
  params: {
    // "payroll-period-tables": Method B Steps 1-5 with the tables printed for the payroll
    //   period (Examples A-D). This is the default.
    // "annualized": the alternative EDD describes after Example E - compute on the annual
    //   tables and prorate back to the payroll period (Examples E and F).
    calculationMethod: "payroll-period-tables",
    // DE 4 Worksheet A allows one blindness allowance for the employee and one for a spouse.
    maxBlindnessAllowances: { withoutSpouse: 1, withSpouse: 2 },
    payrollPeriods: {
      // WEEKLY payroll period (52 per year)
      52: {
        name: "weekly",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 363, marriedZeroOrOne: 363, marriedTwoOrMore: 727, headOfHousehold: 727 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 19, 38, 58, 77, 96, 115, 135, 154, 173, 192],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 110, marriedZeroOrOne: 110, marriedTwoOrMore: 219, headOfHousehold: 219 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 3.24, 6.47, 9.71, 12.95, 16.18, 19.42, 22.66, 25.89, 29.13, 32.37],
        taxRateTables: {
          // Table 23 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 213, rate: 0.011, base: 0 },
            { over: 213, upTo: 505, rate: 0.022, base: 2.34 },
            { over: 505, upTo: 797, rate: 0.044, base: 8.76 },
            { over: 797, upTo: 1107, rate: 0.066, base: 21.61 },
            { over: 1107, upTo: 1399, rate: 0.088, base: 42.07 },
            { over: 1399, upTo: 7144, rate: 0.1023, base: 67.77 },
            { over: 7144, upTo: 8573, rate: 0.1133, base: 655.48 },
            { over: 8573, upTo: 14288, rate: 0.1243, base: 817.39 },
            { over: 14288, upTo: 19231, rate: 0.1353, base: 1527.76 },
            { over: 19231, upTo: null, rate: 0.1463, base: 2196.55 },
          ],
          // Table 24 - Married persons
          M: [
            { over: 0, upTo: 426, rate: 0.011, base: 0 },
            { over: 426, upTo: 1010, rate: 0.022, base: 4.69 },
            { over: 1010, upTo: 1594, rate: 0.044, base: 17.54 },
            { over: 1594, upTo: 2214, rate: 0.066, base: 43.24 },
            { over: 2214, upTo: 2798, rate: 0.088, base: 84.16 },
            { over: 2798, upTo: 14288, rate: 0.1023, base: 135.55 },
            { over: 14288, upTo: 17146, rate: 0.1133, base: 1310.98 },
            { over: 17146, upTo: 19231, rate: 0.1243, base: 1634.79 },
            { over: 19231, upTo: 28575, rate: 0.1353, base: 1893.96 },
            { over: 28575, upTo: null, rate: 0.1463, base: 3158.2 },
          ],
          // Table 25 - Unmarried/head of household
          H: [
            { over: 0, upTo: 426, rate: 0.011, base: 0 },
            { over: 426, upTo: 1010, rate: 0.022, base: 4.69 },
            { over: 1010, upTo: 1302, rate: 0.044, base: 17.54 },
            { over: 1302, upTo: 1612, rate: 0.066, base: 30.39 },
            { over: 1612, upTo: 1904, rate: 0.088, base: 50.85 },
            { over: 1904, upTo: 9716, rate: 0.1023, base: 76.55 },
            { over: 9716, upTo: 11659, rate: 0.1133, base: 875.72 },
            { over: 11659, upTo: 19231, rate: 0.1243, base: 1095.86 },
            { over: 19231, upTo: 19431, rate: 0.1353, base: 2037.06 },
            { over: 19431, upTo: null, rate: 0.1463, base: 2064.12 },
          ],
        },
        sourceTables: { S: "Table 23", M: "Table 24", H: "Table 25" },
      },
      // BIWEEKLY payroll period (26 per year)
      26: {
        name: "biweekly",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 727, marriedZeroOrOne: 727, marriedTwoOrMore: 1454, headOfHousehold: 1454 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 38, 77, 115, 154, 192, 231, 269, 308, 346, 385],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 219, marriedZeroOrOne: 219, marriedTwoOrMore: 439, headOfHousehold: 439 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 6.47, 12.95, 19.42, 25.89, 32.37, 38.84, 45.31, 51.78, 58.26, 64.73],
        taxRateTables: {
          // Table 26 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 426, rate: 0.011, base: 0 },
            { over: 426, upTo: 1010, rate: 0.022, base: 4.69 },
            { over: 1010, upTo: 1594, rate: 0.044, base: 17.54 },
            { over: 1594, upTo: 2214, rate: 0.066, base: 43.24 },
            { over: 2214, upTo: 2798, rate: 0.088, base: 84.16 },
            { over: 2798, upTo: 14288, rate: 0.1023, base: 135.55 },
            { over: 14288, upTo: 17146, rate: 0.1133, base: 1310.98 },
            { over: 17146, upTo: 28576, rate: 0.1243, base: 1634.79 },
            { over: 28576, upTo: 38462, rate: 0.1353, base: 3055.54 },
            { over: 38462, upTo: null, rate: 0.1463, base: 4393.12 },
          ],
          // Table 27 - Married persons
          M: [
            { over: 0, upTo: 852, rate: 0.011, base: 0 },
            { over: 852, upTo: 2020, rate: 0.022, base: 9.37 },
            { over: 2020, upTo: 3188, rate: 0.044, base: 35.07 },
            { over: 3188, upTo: 4428, rate: 0.066, base: 86.46 },
            { over: 4428, upTo: 5596, rate: 0.088, base: 168.3 },
            { over: 5596, upTo: 28576, rate: 0.1023, base: 271.08 },
            { over: 28576, upTo: 34292, rate: 0.1133, base: 2621.93 },
            { over: 34292, upTo: 38462, rate: 0.1243, base: 3269.55 },
            { over: 38462, upTo: 57150, rate: 0.1353, base: 3787.88 },
            { over: 57150, upTo: null, rate: 0.1463, base: 6316.37 },
          ],
          // Table 28 - Unmarried/head of household
          H: [
            { over: 0, upTo: 852, rate: 0.011, base: 0 },
            { over: 852, upTo: 2020, rate: 0.022, base: 9.37 },
            { over: 2020, upTo: 2604, rate: 0.044, base: 35.07 },
            { over: 2604, upTo: 3224, rate: 0.066, base: 60.77 },
            { over: 3224, upTo: 3808, rate: 0.088, base: 101.69 },
            { over: 3808, upTo: 19432, rate: 0.1023, base: 153.08 },
            { over: 19432, upTo: 23318, rate: 0.1133, base: 1751.42 },
            { over: 23318, upTo: 38462, rate: 0.1243, base: 2191.7 },
            { over: 38462, upTo: 38862, rate: 0.1353, base: 4074.1 },
            { over: 38862, upTo: null, rate: 0.1463, base: 4128.22 },
          ],
        },
        sourceTables: { S: "Table 26", M: "Table 27", H: "Table 28" },
      },
      // SEMI-MONTHLY payroll period (24 per year)
      24: {
        name: "semi-monthly",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 787, marriedZeroOrOne: 787, marriedTwoOrMore: 1575, headOfHousehold: 1575 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 42, 83, 125, 167, 208, 250, 292, 333, 375, 417],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 238, marriedZeroOrOne: 238, marriedTwoOrMore: 476, headOfHousehold: 476 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 7.01, 14.03, 21.04, 28.05, 35.06, 42.08, 49.09, 56.1, 63.11, 70.13],
        taxRateTables: {
          // Table 17 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 462, rate: 0.011, base: 0 },
            { over: 462, upTo: 1094, rate: 0.022, base: 5.08 },
            { over: 1094, upTo: 1727, rate: 0.044, base: 18.98 },
            { over: 1727, upTo: 2398, rate: 0.066, base: 46.83 },
            { over: 2398, upTo: 3030, rate: 0.088, base: 91.12 },
            { over: 3030, upTo: 15478, rate: 0.1023, base: 146.74 },
            { over: 15478, upTo: 18574, rate: 0.1133, base: 1420.17 },
            { over: 18574, upTo: 30956, rate: 0.1243, base: 1770.95 },
            { over: 30956, upTo: 41667, rate: 0.1353, base: 3310.03 },
            { over: 41667, upTo: null, rate: 0.1463, base: 4759.23 },
          ],
          // Table 18 - Married persons
          M: [
            { over: 0, upTo: 924, rate: 0.011, base: 0 },
            { over: 924, upTo: 2188, rate: 0.022, base: 10.16 },
            { over: 2188, upTo: 3454, rate: 0.044, base: 37.97 },
            { over: 3454, upTo: 4796, rate: 0.066, base: 93.67 },
            { over: 4796, upTo: 6060, rate: 0.088, base: 182.24 },
            { over: 6060, upTo: 30956, rate: 0.1023, base: 293.47 },
            { over: 30956, upTo: 37148, rate: 0.1133, base: 2840.33 },
            { over: 37148, upTo: 41667, rate: 0.1243, base: 3541.88 },
            { over: 41667, upTo: 61913, rate: 0.1353, base: 4103.59 },
            { over: 61913, upTo: null, rate: 0.1463, base: 6842.87 },
          ],
          // Table 19 - Unmarried/head of household
          H: [
            { over: 0, upTo: 924, rate: 0.011, base: 0 },
            { over: 924, upTo: 2189, rate: 0.022, base: 10.16 },
            { over: 2189, upTo: 2822, rate: 0.044, base: 37.99 },
            { over: 2822, upTo: 3492, rate: 0.066, base: 65.84 },
            { over: 3492, upTo: 4125, rate: 0.088, base: 110.06 },
            { over: 4125, upTo: 21050, rate: 0.1023, base: 165.76 },
            { over: 21050, upTo: 25260, rate: 0.1133, base: 1897.19 },
            { over: 25260, upTo: 41667, rate: 0.1243, base: 2374.18 },
            { over: 41667, upTo: 42101, rate: 0.1353, base: 4413.57 },
            { over: 42101, upTo: null, rate: 0.1463, base: 4472.29 },
          ],
        },
        sourceTables: { S: "Table 17", M: "Table 18", H: "Table 19" },
      },
      // MONTHLY payroll period (12 per year)
      12: {
        name: "monthly",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 1575, marriedZeroOrOne: 1575, marriedTwoOrMore: 3149, headOfHousehold: 3149 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 83, 167, 250, 333, 417, 500, 583, 667, 750, 833],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 476, marriedZeroOrOne: 476, marriedTwoOrMore: 951, headOfHousehold: 951 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 14.03, 28.05, 42.08, 56.1, 70.13, 84.15, 98.18, 112.2, 126.23, 140.25],
        taxRateTables: {
          // Table 20 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 924, rate: 0.011, base: 0 },
            { over: 924, upTo: 2188, rate: 0.022, base: 10.16 },
            { over: 2188, upTo: 3454, rate: 0.044, base: 37.97 },
            { over: 3454, upTo: 4796, rate: 0.066, base: 93.67 },
            { over: 4796, upTo: 6060, rate: 0.088, base: 182.24 },
            { over: 6060, upTo: 30956, rate: 0.1023, base: 293.47 },
            { over: 30956, upTo: 37148, rate: 0.1133, base: 2840.33 },
            { over: 37148, upTo: 61912, rate: 0.1243, base: 3541.88 },
            { over: 61912, upTo: 83334, rate: 0.1353, base: 6620.05 },
            { over: 83334, upTo: null, rate: 0.1463, base: 9518.45 },
          ],
          // Table 21 - Married persons
          M: [
            { over: 0, upTo: 1848, rate: 0.011, base: 0 },
            { over: 1848, upTo: 4376, rate: 0.022, base: 20.33 },
            { over: 4376, upTo: 6908, rate: 0.044, base: 75.95 },
            { over: 6908, upTo: 9592, rate: 0.066, base: 187.36 },
            { over: 9592, upTo: 12120, rate: 0.088, base: 364.5 },
            { over: 12120, upTo: 61912, rate: 0.1023, base: 586.96 },
            { over: 61912, upTo: 74296, rate: 0.1133, base: 5680.68 },
            { over: 74296, upTo: 83334, rate: 0.1243, base: 7083.79 },
            { over: 83334, upTo: 123826, rate: 0.1353, base: 8207.21 },
            { over: 123826, upTo: null, rate: 0.1463, base: 13685.78 },
          ],
          // Table 22 - Unmarried/head of household
          H: [
            { over: 0, upTo: 1848, rate: 0.011, base: 0 },
            { over: 1848, upTo: 4378, rate: 0.022, base: 20.33 },
            { over: 4378, upTo: 5644, rate: 0.044, base: 75.99 },
            { over: 5644, upTo: 6984, rate: 0.066, base: 131.69 },
            { over: 6984, upTo: 8250, rate: 0.088, base: 220.13 },
            { over: 8250, upTo: 42100, rate: 0.1023, base: 331.54 },
            { over: 42100, upTo: 50520, rate: 0.1133, base: 3794.4 },
            { over: 50520, upTo: 83334, rate: 0.1243, base: 4748.39 },
            { over: 83334, upTo: 84202, rate: 0.1353, base: 8827.17 },
            { over: 84202, upTo: null, rate: 0.1463, base: 8944.61 },
          ],
        },
        sourceTables: { S: "Table 20", M: "Table 21", H: "Table 22" },
      },
      // QUARTERLY payroll period (4 per year)
      4: {
        name: "quarterly",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 4724, marriedZeroOrOne: 4724, marriedTwoOrMore: 9448, headOfHousehold: 9448 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 250, 500, 750, 1000, 1250, 1500, 1750, 2000, 2250, 2500],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 1427, marriedZeroOrOne: 1427, marriedTwoOrMore: 2853, headOfHousehold: 2853 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 42.08, 84.15, 126.23, 168.3, 210.38, 252.45, 294.53, 336.6, 378.68, 420.75],
        taxRateTables: {
          // Table 11 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 2770, rate: 0.011, base: 0 },
            { over: 2770, upTo: 6566, rate: 0.022, base: 30.47 },
            { over: 6566, upTo: 10363, rate: 0.044, base: 113.98 },
            { over: 10363, upTo: 14386, rate: 0.066, base: 281.05 },
            { over: 14386, upTo: 18181, rate: 0.088, base: 546.57 },
            { over: 18181, upTo: 92870, rate: 0.1023, base: 880.53 },
            { over: 92870, upTo: 111443, rate: 0.1133, base: 8521.21 },
            { over: 111443, upTo: 185738, rate: 0.1243, base: 10625.53 },
            { over: 185738, upTo: 250000, rate: 0.1353, base: 19860.4 },
            { over: 250000, upTo: null, rate: 0.1463, base: 28555.05 },
          ],
          // Table 12 - Married persons
          M: [
            { over: 0, upTo: 5540, rate: 0.011, base: 0 },
            { over: 5540, upTo: 13132, rate: 0.022, base: 60.94 },
            { over: 13132, upTo: 20726, rate: 0.044, base: 227.96 },
            { over: 20726, upTo: 28772, rate: 0.066, base: 562.1 },
            { over: 28772, upTo: 36362, rate: 0.088, base: 1093.14 },
            { over: 36362, upTo: 185740, rate: 0.1023, base: 1761.06 },
            { over: 185740, upTo: 222886, rate: 0.1133, base: 17042.43 },
            { over: 222886, upTo: 250000, rate: 0.1243, base: 21251.07 },
            { over: 250000, upTo: 371477, rate: 0.1353, base: 24621.34 },
            { over: 371477, upTo: null, rate: 0.1463, base: 41057.18 },
          ],
          // Table 13 - Unmarried/head of household
          H: [
            { over: 0, upTo: 5543, rate: 0.011, base: 0 },
            { over: 5543, upTo: 13133, rate: 0.022, base: 60.97 },
            { over: 13133, upTo: 16929, rate: 0.044, base: 227.95 },
            { over: 16929, upTo: 20951, rate: 0.066, base: 394.97 },
            { over: 20951, upTo: 24748, rate: 0.088, base: 660.42 },
            { over: 24748, upTo: 126302, rate: 0.1023, base: 994.56 },
            { over: 126302, upTo: 151563, rate: 0.1133, base: 11383.53 },
            { over: 151563, upTo: 250000, rate: 0.1243, base: 14245.6 },
            { over: 250000, upTo: 252604, rate: 0.1353, base: 26481.32 },
            { over: 252604, upTo: null, rate: 0.1463, base: 26833.64 },
          ],
        },
        sourceTables: { S: "Table 11", M: "Table 12", H: "Table 13" },
      },
      // SEMI-ANNUAL payroll period (2 per year)
      2: {
        name: "semi-annual",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 9448, marriedZeroOrOne: 9448, marriedTwoOrMore: 18896, headOfHousehold: 18896 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 2853, marriedZeroOrOne: 2853, marriedTwoOrMore: 5706, headOfHousehold: 5706 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 84.15, 168.3, 252.45, 336.6, 420.75, 504.9, 589.05, 673.2, 757.35, 841.5],
        taxRateTables: {
          // Table 14 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 5540, rate: 0.011, base: 0 },
            { over: 5540, upTo: 13132, rate: 0.022, base: 60.94 },
            { over: 13132, upTo: 20726, rate: 0.044, base: 227.96 },
            { over: 20726, upTo: 28772, rate: 0.066, base: 562.1 },
            { over: 28772, upTo: 36362, rate: 0.088, base: 1093.14 },
            { over: 36362, upTo: 185740, rate: 0.1023, base: 1761.06 },
            { over: 185740, upTo: 222886, rate: 0.1133, base: 17042.43 },
            { over: 222886, upTo: 371476, rate: 0.1243, base: 21251.07 },
            { over: 371476, upTo: 500000, rate: 0.1353, base: 39720.81 },
            { over: 500000, upTo: null, rate: 0.1463, base: 57110.11 },
          ],
          // Table 15 - Married persons
          M: [
            { over: 0, upTo: 11080, rate: 0.011, base: 0 },
            { over: 11080, upTo: 26264, rate: 0.022, base: 121.88 },
            { over: 26264, upTo: 41452, rate: 0.044, base: 455.93 },
            { over: 41452, upTo: 57544, rate: 0.066, base: 1124.2 },
            { over: 57544, upTo: 72724, rate: 0.088, base: 2186.27 },
            { over: 72724, upTo: 371480, rate: 0.1023, base: 3522.11 },
            { over: 371480, upTo: 445772, rate: 0.1133, base: 34084.85 },
            { over: 445772, upTo: 500000, rate: 0.1243, base: 42502.13 },
            { over: 500000, upTo: 742954, rate: 0.1353, base: 49242.67 },
            { over: 742954, upTo: null, rate: 0.1463, base: 82114.35 },
          ],
          // Table 16 - Unmarried/head of household
          H: [
            { over: 0, upTo: 11086, rate: 0.011, base: 0 },
            { over: 11086, upTo: 26266, rate: 0.022, base: 121.95 },
            { over: 26266, upTo: 33858, rate: 0.044, base: 455.91 },
            { over: 33858, upTo: 41902, rate: 0.066, base: 789.96 },
            { over: 41902, upTo: 49496, rate: 0.088, base: 1320.86 },
            { over: 49496, upTo: 252604, rate: 0.1023, base: 1989.13 },
            { over: 252604, upTo: 303126, rate: 0.1133, base: 22767.08 },
            { over: 303126, upTo: 500000, rate: 0.1243, base: 28491.22 },
            { over: 500000, upTo: 505208, rate: 0.1353, base: 52962.66 },
            { over: 505208, upTo: null, rate: 0.1463, base: 53667.3 },
          ],
        },
        sourceTables: { S: "Table 14", M: "Table 15", H: "Table 16" },
      },
      // ANNUAL payroll period (1 per year)
      1: {
        name: "annual",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 18896, marriedZeroOrOne: 18896, marriedTwoOrMore: 37791, headOfHousehold: 37791 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 5706, marriedZeroOrOne: 5706, marriedTwoOrMore: 11412, headOfHousehold: 11412 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 168.3, 336.6, 504.9, 673.2, 841.5, 1009.8, 1178.1, 1346.4, 1514.7, 1683],
        taxRateTables: {
          // Table 5 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 11079, rate: 0.011, base: 0 },
            { over: 11079, upTo: 26264, rate: 0.022, base: 121.87 },
            { over: 26264, upTo: 41452, rate: 0.044, base: 455.94 },
            { over: 41452, upTo: 57542, rate: 0.066, base: 1124.21 },
            { over: 57542, upTo: 72724, rate: 0.088, base: 2186.15 },
            { over: 72724, upTo: 371479, rate: 0.1023, base: 3522.17 },
            { over: 371479, upTo: 445771, rate: 0.1133, base: 34084.81 },
            { over: 445771, upTo: 742953, rate: 0.1243, base: 42502.09 },
            { over: 742953, upTo: 1000000, rate: 0.1353, base: 79441.81 },
            { over: 1000000, upTo: null, rate: 0.1463, base: 114220.27 },
          ],
          // Table 6 - Married persons
          M: [
            { over: 0, upTo: 22158, rate: 0.011, base: 0 },
            { over: 22158, upTo: 52528, rate: 0.022, base: 243.74 },
            { over: 52528, upTo: 82904, rate: 0.044, base: 911.88 },
            { over: 82904, upTo: 115084, rate: 0.066, base: 2248.42 },
            { over: 115084, upTo: 145448, rate: 0.088, base: 4372.3 },
            { over: 145448, upTo: 742958, rate: 0.1023, base: 7044.33 },
            { over: 742958, upTo: 891542, rate: 0.1133, base: 68169.6 },
            { over: 891542, upTo: 1000000, rate: 0.1243, base: 85004.17 },
            { over: 1000000, upTo: 1485906, rate: 0.1353, base: 98485.5 },
            { over: 1485906, upTo: null, rate: 0.1463, base: 164228.58 },
          ],
          // Table 7 - Unmarried/head of household
          H: [
            { over: 0, upTo: 22173, rate: 0.011, base: 0 },
            { over: 22173, upTo: 52530, rate: 0.022, base: 243.9 },
            { over: 52530, upTo: 67716, rate: 0.044, base: 911.75 },
            { over: 67716, upTo: 83805, rate: 0.066, base: 1579.93 },
            { over: 83805, upTo: 98990, rate: 0.088, base: 2641.8 },
            { over: 98990, upTo: 505208, rate: 0.1023, base: 3978.08 },
            { over: 505208, upTo: 606251, rate: 0.1133, base: 45534.18 },
            { over: 606251, upTo: 1000000, rate: 0.1243, base: 56982.35 },
            { over: 1000000, upTo: 1010417, rate: 0.1353, base: 105925.35 },
            { over: 1010417, upTo: null, rate: 0.1463, base: 107334.77 },
          ],
        },
        sourceTables: { S: "Table 5", M: "Table 6", H: "Table 7" },
      },
      // DAILY/MISCELLANEOUS payroll period (260 per year)
      260: {
        name: "daily/miscellaneous",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 73, marriedZeroOrOne: 73, marriedTwoOrMore: 145, headOfHousehold: 145 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 4, 8, 12, 15, 19, 23, 27, 31, 35, 38],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 22, marriedZeroOrOne: 22, marriedTwoOrMore: 44, headOfHousehold: 44 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 0.65, 1.29, 1.94, 2.59, 3.24, 3.88, 4.53, 5.18, 5.83, 6.47],
        taxRateTables: {
          // Table 8 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 43, rate: 0.011, base: 0 },
            { over: 43, upTo: 101, rate: 0.022, base: 0.47 },
            { over: 101, upTo: 159, rate: 0.044, base: 1.75 },
            { over: 159, upTo: 221, rate: 0.066, base: 4.3 },
            { over: 221, upTo: 280, rate: 0.088, base: 8.39 },
            { over: 280, upTo: 1429, rate: 0.1023, base: 13.58 },
            { over: 1429, upTo: 1715, rate: 0.1133, base: 131.12 },
            { over: 1715, upTo: 2858, rate: 0.1243, base: 163.52 },
            { over: 2858, upTo: 3846, rate: 0.1353, base: 305.59 },
            { over: 3846, upTo: null, rate: 0.1463, base: 439.27 },
          ],
          // Table 9 - Married persons
          M: [
            { over: 0, upTo: 86, rate: 0.011, base: 0 },
            { over: 86, upTo: 202, rate: 0.022, base: 0.95 },
            { over: 202, upTo: 318, rate: 0.044, base: 3.5 },
            { over: 318, upTo: 442, rate: 0.066, base: 8.6 },
            { over: 442, upTo: 560, rate: 0.088, base: 16.78 },
            { over: 560, upTo: 2858, rate: 0.1023, base: 27.16 },
            { over: 2858, upTo: 3430, rate: 0.1133, base: 262.25 },
            { over: 3430, upTo: 3846, rate: 0.1243, base: 327.06 },
            { over: 3846, upTo: 5715, rate: 0.1353, base: 378.77 },
            { over: 5715, upTo: null, rate: 0.1463, base: 631.65 },
          ],
          // Table 10 - Unmarried/head of household
          H: [
            { over: 0, upTo: 85, rate: 0.011, base: 0 },
            { over: 85, upTo: 202, rate: 0.022, base: 0.94 },
            { over: 202, upTo: 260, rate: 0.044, base: 3.51 },
            { over: 260, upTo: 322, rate: 0.066, base: 6.06 },
            { over: 322, upTo: 381, rate: 0.088, base: 10.15 },
            { over: 381, upTo: 1943, rate: 0.1023, base: 15.34 },
            { over: 1943, upTo: 2332, rate: 0.1133, base: 175.13 },
            { over: 2332, upTo: 3846, rate: 0.1243, base: 219.2 },
            { over: 3846, upTo: 3886, rate: 0.1353, base: 407.39 },
            { over: 3886, upTo: null, rate: 0.1463, base: 412.8 },
          ],
        },
        sourceTables: { S: "Table 8", M: "Table 9", H: "Table 10" },
      },
    },
  },
};
