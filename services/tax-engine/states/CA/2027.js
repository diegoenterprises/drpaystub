"use strict";

// California personal income tax (PIT) withholding - wages paid in 2027.
//
// Every number in this file was read on 2026-11-29 from the Employment Development
// Department (EDD) publication "California Withholding Schedules for 2027 - Method B
// (Exact Calculation Method)", linked from EDD's "Rates and Withholding" page as the 2027
// withholding schedules. The transcription was checked by two independent readings of the
// PDF and an arithmetic chain check of every "plus" column.
//
// Note for reviewers: the head-of-household 13.53% bracket ends at the equivalent of
// $1,034,000 a year in every 2027 table. Every other indexed 2027 threshold is the 2026
// value times about 1.034, which would put this one near $1,044,771. The number below is
// the one EDD printed.
//
// Money is dollars, rates are decimal fractions.

module.exports = {
  stateCode: "CA",
  stateName: "CALIFORNIA",
  taxYear: 2027,
  effectiveFrom: "2027-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "California Withholding Schedules for 2027 - Method B (Exact Calculation Method)",
      publisher: "California Employment Development Department (EDD)",
      url: "https://edd.ca.gov/siteassets/files/pdf_pub_ctr/27methb.pdf",
      revision: "2027 edition (INTERNET), 10 pages, no revision date printed",
      retrievedOn: "2026-11-29",
      pages: "pp. 1-4 (method and Examples A-F), pp. 5-6 (Tables 1-4), pp. 7-10 (Tables 5-28)",
    },
    {
      title: "Contribution Rates, Withholding Schedules, and Meals and Lodging Values (lists the 2027 withholding schedules)",
      publisher: "California Employment Development Department (EDD)",
      url: "https://edd.ca.gov/en/payroll_taxes/rates_and_withholding",
      revision: "Web page, no date printed",
      retrievedOn: "2026-11-29",
      pages: "2027 Withholding Schedules - Method A and Method B links",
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
        lowIncomeExemption: { single: 376, marriedZeroOrOne: 376, marriedTwoOrMore: 751, headOfHousehold: 751 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 19, 38, 58, 77, 96, 115, 135, 154, 173, 192],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 113, marriedZeroOrOne: 113, marriedTwoOrMore: 227, headOfHousehold: 227 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 3.34, 6.68, 10.03, 13.37, 16.71, 20.05, 23.4, 26.74, 30.08, 33.42],
        taxRateTables: {
          // Table 23 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 220, rate: 0.011, base: 0 },
            { over: 220, upTo: 522, rate: 0.022, base: 2.42 },
            { over: 522, upTo: 824, rate: 0.044, base: 9.06 },
            { over: 824, upTo: 1144, rate: 0.066, base: 22.35 },
            { over: 1144, upTo: 1446, rate: 0.088, base: 43.47 },
            { over: 1446, upTo: 7387, rate: 0.1023, base: 70.05 },
            { over: 7387, upTo: 8864, rate: 0.1133, base: 677.81 },
            { over: 8864, upTo: 14773, rate: 0.1243, base: 845.15 },
            { over: 14773, upTo: 19231, rate: 0.1353, base: 1579.64 },
            { over: 19231, upTo: null, rate: 0.1463, base: 2182.81 },
          ],
          // Table 24 - Married persons
          M: [
            { over: 0, upTo: 440, rate: 0.011, base: 0 },
            { over: 440, upTo: 1044, rate: 0.022, base: 4.84 },
            { over: 1044, upTo: 1648, rate: 0.044, base: 18.13 },
            { over: 1648, upTo: 2288, rate: 0.066, base: 44.71 },
            { over: 2288, upTo: 2892, rate: 0.088, base: 86.95 },
            { over: 2892, upTo: 14774, rate: 0.1023, base: 140.1 },
            { over: 14774, upTo: 17728, rate: 0.1133, base: 1355.63 },
            { over: 17728, upTo: 19231, rate: 0.1243, base: 1690.32 },
            { over: 19231, upTo: 29547, rate: 0.1353, base: 1877.14 },
            { over: 29547, upTo: null, rate: 0.1463, base: 3272.89 },
          ],
          // Table 25 - Unmarried/head of household
          H: [
            { over: 0, upTo: 441, rate: 0.011, base: 0 },
            { over: 441, upTo: 1045, rate: 0.022, base: 4.85 },
            { over: 1045, upTo: 1347, rate: 0.044, base: 18.14 },
            { over: 1347, upTo: 1666, rate: 0.066, base: 31.43 },
            { over: 1666, upTo: 1968, rate: 0.088, base: 52.48 },
            { over: 1968, upTo: 10046, rate: 0.1023, base: 79.06 },
            { over: 10046, upTo: 12055, rate: 0.1133, base: 905.44 },
            { over: 12055, upTo: 19231, rate: 0.1243, base: 1133.06 },
            { over: 19231, upTo: 19885, rate: 0.1353, base: 2025.04 },
            { over: 19885, upTo: null, rate: 0.1463, base: 2113.53 },
          ],
        },
        sourceTables: { S: "Table 23", M: "Table 24", H: "Table 25" },
      },
      // BIWEEKLY payroll period (26 per year)
      26: {
        name: "biweekly",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 751, marriedZeroOrOne: 751, marriedTwoOrMore: 1502, headOfHousehold: 1502 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 38, 77, 115, 154, 192, 231, 269, 308, 346, 385],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 227, marriedZeroOrOne: 227, marriedTwoOrMore: 454, headOfHousehold: 454 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 6.68, 13.37, 20.05, 26.74, 33.42, 40.11, 46.79, 53.48, 60.16, 66.85],
        taxRateTables: {
          // Table 26 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 440, rate: 0.011, base: 0 },
            { over: 440, upTo: 1044, rate: 0.022, base: 4.84 },
            { over: 1044, upTo: 1648, rate: 0.044, base: 18.13 },
            { over: 1648, upTo: 2288, rate: 0.066, base: 44.71 },
            { over: 2288, upTo: 2892, rate: 0.088, base: 86.95 },
            { over: 2892, upTo: 14774, rate: 0.1023, base: 140.1 },
            { over: 14774, upTo: 17728, rate: 0.1133, base: 1355.63 },
            { over: 17728, upTo: 29546, rate: 0.1243, base: 1690.32 },
            { over: 29546, upTo: 38462, rate: 0.1353, base: 3159.3 },
            { over: 38462, upTo: null, rate: 0.1463, base: 4365.63 },
          ],
          // Table 27 - Married persons
          M: [
            { over: 0, upTo: 880, rate: 0.011, base: 0 },
            { over: 880, upTo: 2088, rate: 0.022, base: 9.68 },
            { over: 2088, upTo: 3296, rate: 0.044, base: 36.26 },
            { over: 3296, upTo: 4576, rate: 0.066, base: 89.41 },
            { over: 4576, upTo: 5784, rate: 0.088, base: 173.89 },
            { over: 5784, upTo: 29548, rate: 0.1023, base: 280.19 },
            { over: 29548, upTo: 35456, rate: 0.1133, base: 2711.25 },
            { over: 35456, upTo: 38462, rate: 0.1243, base: 3380.63 },
            { over: 38462, upTo: 59094, rate: 0.1353, base: 3754.28 },
            { over: 59094, upTo: null, rate: 0.1463, base: 6545.79 },
          ],
          // Table 28 - Unmarried/head of household
          H: [
            { over: 0, upTo: 882, rate: 0.011, base: 0 },
            { over: 882, upTo: 2090, rate: 0.022, base: 9.7 },
            { over: 2090, upTo: 2694, rate: 0.044, base: 36.28 },
            { over: 2694, upTo: 3332, rate: 0.066, base: 62.86 },
            { over: 3332, upTo: 3936, rate: 0.088, base: 104.97 },
            { over: 3936, upTo: 20092, rate: 0.1023, base: 158.12 },
            { over: 20092, upTo: 24110, rate: 0.1133, base: 1810.88 },
            { over: 24110, upTo: 38462, rate: 0.1243, base: 2266.12 },
            { over: 38462, upTo: 39770, rate: 0.1353, base: 4050.07 },
            { over: 39770, upTo: null, rate: 0.1463, base: 4227.04 },
          ],
        },
        sourceTables: { S: "Table 26", M: "Table 27", H: "Table 28" },
      },
      // SEMI-MONTHLY payroll period (24 per year)
      24: {
        name: "semi-monthly",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 814, marriedZeroOrOne: 814, marriedTwoOrMore: 1627, headOfHousehold: 1627 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 42, 83, 125, 167, 208, 250, 292, 333, 375, 417],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 246, marriedZeroOrOne: 246, marriedTwoOrMore: 492, headOfHousehold: 492 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 7.24, 14.48, 21.73, 28.97, 36.21, 43.45, 50.69, 57.93, 65.18, 72.42],
        taxRateTables: {
          // Table 17 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 477, rate: 0.011, base: 0 },
            { over: 477, upTo: 1132, rate: 0.022, base: 5.25 },
            { over: 1132, upTo: 1786, rate: 0.044, base: 19.66 },
            { over: 1786, upTo: 2479, rate: 0.066, base: 48.44 },
            { over: 2479, upTo: 3133, rate: 0.088, base: 94.18 },
            { over: 3133, upTo: 16005, rate: 0.1023, base: 151.73 },
            { over: 16005, upTo: 19205, rate: 0.1133, base: 1468.54 },
            { over: 19205, upTo: 32009, rate: 0.1243, base: 1831.1 },
            { over: 32009, upTo: 41667, rate: 0.1353, base: 3422.64 },
            { over: 41667, upTo: null, rate: 0.1463, base: 4729.37 },
          ],
          // Table 18 - Married persons
          M: [
            { over: 0, upTo: 954, rate: 0.011, base: 0 },
            { over: 954, upTo: 2264, rate: 0.022, base: 10.49 },
            { over: 2264, upTo: 3572, rate: 0.044, base: 39.31 },
            { over: 3572, upTo: 4958, rate: 0.066, base: 96.86 },
            { over: 4958, upTo: 6266, rate: 0.088, base: 188.34 },
            { over: 6266, upTo: 32010, rate: 0.1023, base: 303.44 },
            { over: 32010, upTo: 38410, rate: 0.1133, base: 2937.05 },
            { over: 38410, upTo: 41667, rate: 0.1243, base: 3662.17 },
            { over: 41667, upTo: 64018, rate: 0.1353, base: 4067.02 },
            { over: 64018, upTo: null, rate: 0.1463, base: 7091.11 },
          ],
          // Table 19 - Unmarried/head of household
          H: [
            { over: 0, upTo: 955, rate: 0.011, base: 0 },
            { over: 955, upTo: 2263, rate: 0.022, base: 10.51 },
            { over: 2263, upTo: 2917, rate: 0.044, base: 39.29 },
            { over: 2917, upTo: 3611, rate: 0.066, base: 68.07 },
            { over: 3611, upTo: 4265, rate: 0.088, base: 113.87 },
            { over: 4265, upTo: 21766, rate: 0.1023, base: 171.42 },
            { over: 21766, upTo: 26119, rate: 0.1133, base: 1961.77 },
            { over: 26119, upTo: 41667, rate: 0.1243, base: 2454.96 },
            { over: 41667, upTo: 43083, rate: 0.1353, base: 4387.58 },
            { over: 43083, upTo: null, rate: 0.1463, base: 4579.16 },
          ],
        },
        sourceTables: { S: "Table 17", M: "Table 18", H: "Table 19" },
      },
      // MONTHLY payroll period (12 per year)
      12: {
        name: "monthly",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 1627, marriedZeroOrOne: 1627, marriedTwoOrMore: 3255, headOfHousehold: 3255 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 83, 167, 250, 333, 417, 500, 583, 667, 750, 833],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 492, marriedZeroOrOne: 492, marriedTwoOrMore: 983, headOfHousehold: 983 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 14.48, 28.97, 43.45, 57.93, 72.42, 86.9, 101.38, 115.87, 130.35, 144.83],
        taxRateTables: {
          // Table 20 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 954, rate: 0.011, base: 0 },
            { over: 954, upTo: 2264, rate: 0.022, base: 10.49 },
            { over: 2264, upTo: 3572, rate: 0.044, base: 39.31 },
            { over: 3572, upTo: 4958, rate: 0.066, base: 96.86 },
            { over: 4958, upTo: 6266, rate: 0.088, base: 188.34 },
            { over: 6266, upTo: 32010, rate: 0.1023, base: 303.44 },
            { over: 32010, upTo: 38410, rate: 0.1133, base: 2937.05 },
            { over: 38410, upTo: 64018, rate: 0.1243, base: 3662.17 },
            { over: 64018, upTo: 83334, rate: 0.1353, base: 6845.24 },
            { over: 83334, upTo: null, rate: 0.1463, base: 9458.69 },
          ],
          // Table 21 - Married persons
          M: [
            { over: 0, upTo: 1908, rate: 0.011, base: 0 },
            { over: 1908, upTo: 4528, rate: 0.022, base: 20.99 },
            { over: 4528, upTo: 7144, rate: 0.044, base: 78.63 },
            { over: 7144, upTo: 9916, rate: 0.066, base: 193.73 },
            { over: 9916, upTo: 12532, rate: 0.088, base: 376.68 },
            { over: 12532, upTo: 64020, rate: 0.1023, base: 606.89 },
            { over: 64020, upTo: 76820, rate: 0.1133, base: 5874.11 },
            { over: 76820, upTo: 83334, rate: 0.1243, base: 7324.35 },
            { over: 83334, upTo: 128036, rate: 0.1353, base: 8134.04 },
            { over: 128036, upTo: null, rate: 0.1463, base: 14182.22 },
          ],
          // Table 22 - Unmarried/head of household
          H: [
            { over: 0, upTo: 1910, rate: 0.011, base: 0 },
            { over: 1910, upTo: 4526, rate: 0.022, base: 21.01 },
            { over: 4526, upTo: 5834, rate: 0.044, base: 78.56 },
            { over: 5834, upTo: 7222, rate: 0.066, base: 136.11 },
            { over: 7222, upTo: 8530, rate: 0.088, base: 227.72 },
            { over: 8530, upTo: 43532, rate: 0.1023, base: 342.82 },
            { over: 43532, upTo: 52238, rate: 0.1133, base: 3923.52 },
            { over: 52238, upTo: 83334, rate: 0.1243, base: 4909.91 },
            { over: 83334, upTo: 86166, rate: 0.1353, base: 8775.14 },
            { over: 86166, upTo: null, rate: 0.1463, base: 9158.31 },
          ],
        },
        sourceTables: { S: "Table 20", M: "Table 21", H: "Table 22" },
      },
      // QUARTERLY payroll period (4 per year)
      4: {
        name: "quarterly",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 4882, marriedZeroOrOne: 4882, marriedTwoOrMore: 9764, headOfHousehold: 9764 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 250, 500, 750, 1000, 1250, 1500, 1750, 2000, 2250, 2500],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 1475, marriedZeroOrOne: 1475, marriedTwoOrMore: 2950, headOfHousehold: 2950 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 43.45, 86.9, 130.35, 173.8, 217.25, 260.7, 304.15, 347.6, 391.05, 434.5],
        taxRateTables: {
          // Table 11 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 2864, rate: 0.011, base: 0 },
            { over: 2864, upTo: 6789, rate: 0.022, base: 31.5 },
            { over: 6789, upTo: 10715, rate: 0.044, base: 117.85 },
            { over: 10715, upTo: 14875, rate: 0.066, base: 290.59 },
            { over: 14875, upTo: 18799, rate: 0.088, base: 565.15 },
            { over: 18799, upTo: 96027, rate: 0.1023, base: 910.46 },
            { over: 96027, upTo: 115232, rate: 0.1133, base: 8810.88 },
            { over: 115232, upTo: 192053, rate: 0.1243, base: 10986.81 },
            { over: 192053, upTo: 250000, rate: 0.1353, base: 20535.66 },
            { over: 250000, upTo: null, rate: 0.1463, base: 28375.89 },
          ],
          // Table 12 - Married persons
          M: [
            { over: 0, upTo: 5728, rate: 0.011, base: 0 },
            { over: 5728, upTo: 13578, rate: 0.022, base: 63.01 },
            { over: 13578, upTo: 21430, rate: 0.044, base: 235.71 },
            { over: 21430, upTo: 29750, rate: 0.066, base: 581.2 },
            { over: 29750, upTo: 37598, rate: 0.088, base: 1130.32 },
            { over: 37598, upTo: 192054, rate: 0.1023, base: 1820.94 },
            { over: 192054, upTo: 230464, rate: 0.1133, base: 17621.79 },
            { over: 230464, upTo: 250000, rate: 0.1243, base: 21973.64 },
            { over: 250000, upTo: 384107, rate: 0.1353, base: 24401.96 },
            { over: 384107, upTo: null, rate: 0.1463, base: 42546.64 },
          ],
          // Table 13 - Unmarried/head of household
          H: [
            { over: 0, upTo: 5732, rate: 0.011, base: 0 },
            { over: 5732, upTo: 13579, rate: 0.022, base: 63.05 },
            { over: 13579, upTo: 17505, rate: 0.044, base: 235.68 },
            { over: 17505, upTo: 21664, rate: 0.066, base: 408.42 },
            { over: 21664, upTo: 25589, rate: 0.088, base: 682.91 },
            { over: 25589, upTo: 130596, rate: 0.1023, base: 1028.31 },
            { over: 130596, upTo: 156716, rate: 0.1133, base: 11770.53 },
            { over: 156716, upTo: 250000, rate: 0.1243, base: 14729.93 },
            { over: 250000, upTo: 258500, rate: 0.1353, base: 26325.13 },
            { over: 258500, upTo: null, rate: 0.1463, base: 27475.18 },
          ],
        },
        sourceTables: { S: "Table 11", M: "Table 12", H: "Table 13" },
      },
      // SEMI-ANNUAL payroll period (2 per year)
      2: {
        name: "semi-annual",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 9764, marriedZeroOrOne: 9764, marriedTwoOrMore: 19528, headOfHousehold: 19528 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 500, 1000, 1500, 2000, 2500, 3000, 3500, 4000, 4500, 5000],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 2950, marriedZeroOrOne: 2950, marriedTwoOrMore: 5900, headOfHousehold: 5900 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 86.9, 173.8, 260.7, 347.6, 434.5, 521.4, 608.3, 695.2, 782.1, 869],
        taxRateTables: {
          // Table 14 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 5728, rate: 0.011, base: 0 },
            { over: 5728, upTo: 13578, rate: 0.022, base: 63.01 },
            { over: 13578, upTo: 21430, rate: 0.044, base: 235.71 },
            { over: 21430, upTo: 29750, rate: 0.066, base: 581.2 },
            { over: 29750, upTo: 37598, rate: 0.088, base: 1130.32 },
            { over: 37598, upTo: 192054, rate: 0.1023, base: 1820.94 },
            { over: 192054, upTo: 230464, rate: 0.1133, base: 17621.79 },
            { over: 230464, upTo: 384106, rate: 0.1243, base: 21973.64 },
            { over: 384106, upTo: 500000, rate: 0.1353, base: 41071.34 },
            { over: 500000, upTo: null, rate: 0.1463, base: 56751.8 },
          ],
          // Table 15 - Married persons
          M: [
            { over: 0, upTo: 11456, rate: 0.011, base: 0 },
            { over: 11456, upTo: 27156, rate: 0.022, base: 126.02 },
            { over: 27156, upTo: 42860, rate: 0.044, base: 471.42 },
            { over: 42860, upTo: 59500, rate: 0.066, base: 1162.4 },
            { over: 59500, upTo: 75196, rate: 0.088, base: 2260.64 },
            { over: 75196, upTo: 384108, rate: 0.1023, base: 3641.89 },
            { over: 384108, upTo: 460928, rate: 0.1133, base: 35243.59 },
            { over: 460928, upTo: 500000, rate: 0.1243, base: 43947.3 },
            { over: 500000, upTo: 768214, rate: 0.1353, base: 48803.95 },
            { over: 768214, upTo: null, rate: 0.1463, base: 85093.3 },
          ],
          // Table 16 - Unmarried/head of household
          H: [
            { over: 0, upTo: 11464, rate: 0.011, base: 0 },
            { over: 11464, upTo: 27158, rate: 0.022, base: 126.1 },
            { over: 27158, upTo: 35010, rate: 0.044, base: 471.37 },
            { over: 35010, upTo: 43328, rate: 0.066, base: 816.86 },
            { over: 43328, upTo: 51178, rate: 0.088, base: 1365.85 },
            { over: 51178, upTo: 261192, rate: 0.1023, base: 2056.65 },
            { over: 261192, upTo: 313432, rate: 0.1133, base: 23541.08 },
            { over: 313432, upTo: 500000, rate: 0.1243, base: 29459.87 },
            { over: 500000, upTo: 517000, rate: 0.1353, base: 52650.27 },
            { over: 517000, upTo: null, rate: 0.1463, base: 54950.37 },
          ],
        },
        sourceTables: { S: "Table 14", M: "Table 15", H: "Table 16" },
      },
      // ANNUAL payroll period (1 per year)
      1: {
        name: "annual",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 19528, marriedZeroOrOne: 19528, marriedTwoOrMore: 39056, headOfHousehold: 39056 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 5900, marriedZeroOrOne: 5900, marriedTwoOrMore: 11800, headOfHousehold: 11800 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 173.8, 347.6, 521.4, 695.2, 869, 1042.8, 1216.6, 1390.4, 1564.2, 1738],
        taxRateTables: {
          // Table 5 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 11456, rate: 0.011, base: 0 },
            { over: 11456, upTo: 27157, rate: 0.022, base: 126.02 },
            { over: 27157, upTo: 42861, rate: 0.044, base: 471.44 },
            { over: 42861, upTo: 59498, rate: 0.066, base: 1162.42 },
            { over: 59498, upTo: 75197, rate: 0.088, base: 2260.46 },
            { over: 75197, upTo: 384109, rate: 0.1023, base: 3641.97 },
            { over: 384109, upTo: 460927, rate: 0.1133, base: 35243.67 },
            { over: 460927, upTo: 768213, rate: 0.1243, base: 43947.15 },
            { over: 768213, upTo: 1000000, rate: 0.1353, base: 82142.8 },
            { over: 1000000, upTo: null, rate: 0.1463, base: 113503.58 },
          ],
          // Table 6 - Married persons
          M: [
            { over: 0, upTo: 22912, rate: 0.011, base: 0 },
            { over: 22912, upTo: 54314, rate: 0.022, base: 252.03 },
            { over: 54314, upTo: 85722, rate: 0.044, base: 942.87 },
            { over: 85722, upTo: 118996, rate: 0.066, base: 2324.82 },
            { over: 118996, upTo: 150394, rate: 0.088, base: 4520.9 },
            { over: 150394, upTo: 768218, rate: 0.1023, base: 7283.92 },
            { over: 768218, upTo: 921854, rate: 0.1133, base: 70487.32 },
            { over: 921854, upTo: 1000000, rate: 0.1243, base: 87894.28 },
            { over: 1000000, upTo: 1536426, rate: 0.1353, base: 97607.83 },
            { over: 1536426, upTo: null, rate: 0.1463, base: 170186.27 },
          ],
          // Table 7 - Unmarried/head of household
          H: [
            { over: 0, upTo: 22927, rate: 0.011, base: 0 },
            { over: 22927, upTo: 54316, rate: 0.022, base: 252.2 },
            { over: 54316, upTo: 70018, rate: 0.044, base: 942.76 },
            { over: 70018, upTo: 86654, rate: 0.066, base: 1633.65 },
            { over: 86654, upTo: 102356, rate: 0.088, base: 2731.63 },
            { over: 102356, upTo: 522385, rate: 0.1023, base: 4113.41 },
            { over: 522385, upTo: 626864, rate: 0.1133, base: 47082.38 },
            { over: 626864, upTo: 1000000, rate: 0.1243, base: 58919.85 },
            { over: 1000000, upTo: 1034000, rate: 0.1353, base: 105300.65 },
            { over: 1034000, upTo: null, rate: 0.1463, base: 109900.85 },
          ],
        },
        sourceTables: { S: "Table 5", M: "Table 6", H: "Table 7" },
      },
      // DAILY/MISCELLANEOUS payroll period (260 per year)
      260: {
        name: "daily/miscellaneous",
        // Table 1 - Low Income Exemption Table
        lowIncomeExemption: { single: 75, marriedZeroOrOne: 75, marriedTwoOrMore: 150, headOfHousehold: 150 },
        // Table 2 - Estimated Deduction Table (index = additional withholding allowances 0-10)
        estimatedDeduction: [0, 4, 8, 12, 15, 19, 23, 27, 31, 35, 38],
        // Table 3 - Standard Deduction Table
        standardDeduction: { single: 23, marriedZeroOrOne: 23, marriedTwoOrMore: 45, headOfHousehold: 45 },
        // Table 4 - Exemption Allowance Table (index = regular withholding allowances 0-10)
        exemptionAllowanceCredit: [0, 0.67, 1.34, 2.01, 2.67, 3.34, 4.01, 4.68, 5.35, 6.02, 6.68],
        taxRateTables: {
          // Table 8 - Single persons, dual income married or married with multiple employers
          S: [
            { over: 0, upTo: 44, rate: 0.011, base: 0 },
            { over: 44, upTo: 104, rate: 0.022, base: 0.48 },
            { over: 104, upTo: 165, rate: 0.044, base: 1.8 },
            { over: 165, upTo: 229, rate: 0.066, base: 4.48 },
            { over: 229, upTo: 289, rate: 0.088, base: 8.7 },
            { over: 289, upTo: 1477, rate: 0.1023, base: 13.98 },
            { over: 1477, upTo: 1773, rate: 0.1133, base: 135.51 },
            { over: 1773, upTo: 2955, rate: 0.1243, base: 169.05 },
            { over: 2955, upTo: 3846, rate: 0.1353, base: 315.97 },
            { over: 3846, upTo: null, rate: 0.1463, base: 436.52 },
          ],
          // Table 9 - Married persons
          M: [
            { over: 0, upTo: 88, rate: 0.011, base: 0 },
            { over: 88, upTo: 208, rate: 0.022, base: 0.97 },
            { over: 208, upTo: 330, rate: 0.044, base: 3.61 },
            { over: 330, upTo: 458, rate: 0.066, base: 8.98 },
            { over: 458, upTo: 578, rate: 0.088, base: 17.43 },
            { over: 578, upTo: 2954, rate: 0.1023, base: 27.99 },
            { over: 2954, upTo: 3546, rate: 0.1133, base: 271.05 },
            { over: 3546, upTo: 3846, rate: 0.1243, base: 338.12 },
            { over: 3846, upTo: 5909, rate: 0.1353, base: 375.41 },
            { over: 5909, upTo: null, rate: 0.1463, base: 654.53 },
          ],
          // Table 10 - Unmarried/head of household
          H: [
            { over: 0, upTo: 88, rate: 0.011, base: 0 },
            { over: 88, upTo: 209, rate: 0.022, base: 0.97 },
            { over: 209, upTo: 269, rate: 0.044, base: 3.63 },
            { over: 269, upTo: 333, rate: 0.066, base: 6.27 },
            { over: 333, upTo: 394, rate: 0.088, base: 10.49 },
            { over: 394, upTo: 2009, rate: 0.1023, base: 15.86 },
            { over: 2009, upTo: 2411, rate: 0.1133, base: 181.07 },
            { over: 2411, upTo: 3846, rate: 0.1243, base: 226.62 },
            { over: 3846, upTo: 3977, rate: 0.1353, base: 404.99 },
            { over: 3977, upTo: null, rate: 0.1463, base: 422.71 },
          ],
        },
        sourceTables: { S: "Table 8", M: "Table 9", H: "Table 10" },
      },
    },
  },
};
