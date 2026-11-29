"use strict";

// Iowa withholding rule pack for wages paid in 2026.
// Every number below was read on 2026-11-29 from the Iowa Department of Revenue's
// "Iowa Individual Income Tax Withholding Formula" for taxable wages paid beginning
// January 1, 2026 (released November 2025) and from the 2026 IA W-4 (44-019a,
// 11/13/2025). The Department's 2026 page states the documents are effective
// January 1, 2026 - December 31, 2026; no mid-year revision was issued.

module.exports = {
  stateCode: "IA",
  stateName: "IOWA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title:
        "Iowa Individual Income Tax Withholding Formula, for taxable wages paid beginning January 1, 2026 (Withholding Formula and Instructions)",
      publisher: "Iowa Department of Revenue",
      url: "https://revenue.iowa.gov/media/53/download?inline",
      revision: "Released November 2025; effective January 1, 2026",
      retrievedOn: "2026-11-29",
      pages:
        "Steps 1-4; Step 1A and Step 1B deduction tables; Step 3 pay-period table; \"Pay period not provided\"; Examples 1-10",
    },
    {
      title: "2026 Withholding Tax Information (lists the 2026 formula, instructions and tables; \"Effective January 1, 2026 - December 31, 2026\")",
      publisher: "Iowa Department of Revenue",
      url: "https://revenue.iowa.gov/taxes/tax-guidance/withholding-tax/iowa-withholding-tax-information/2026-withholding-tax-information",
      revision: "2026 page",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "2026 IA W-4, Employee Withholding Allowance Certificate, with instructions",
      publisher: "Iowa Department of Revenue",
      url: "https://revenue.iowa.gov/media/4324/download?inline",
      revision: "44-019a (11/13/2025); instructions 44-019b / 44-019c (11/13/2025)",
      retrievedOn: "2026-11-29",
      pages: "Step 1 filing status; lines 1-8; instructions for lines 1-6",
    },
    {
      title: "IDR Issues New Income Withholding Tax Tables for 2026 (press release)",
      publisher: "Iowa Department of Revenue",
      url: "https://revenue.iowa.gov/press-release/2025-11-03/idr-issues-new-income-withholding-tax-tables-2026",
      revision: "November 3, 2025",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "Impact of One Big Beautiful Bill Act on Employee Withholding",
      publisher: "Iowa Department of Revenue",
      url: "https://revenue.iowa.gov/taxes/tax-guidance/withholding-tax/impact-one-big-beautiful-bill-act-employee-withholding",
      revision: "Page updated December 31, 2025",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
  ],
  params: {
    // Step 2: R, the withholding rate ("3.80% (or 0.038)").
    rate: 0.038,

    // Step 1A deduction, annual column, in dollars. The formula notes that this
    // amount "is not the same as the federal standard deduction amount".
    //   other                 column (A): "Other"; married filing jointly / qualifying
    //                         surviving spouse whose spouse has earned income; no status
    //   headOfHousehold       column (B)
    //   marriedJointOneEarner column (C): married filing jointly / qualifying surviving
    //                         spouse whose spouse has no earned income
    // Step 1B (IA W-4 from 2023 or earlier): Single = column (A) amounts,
    // Married = column (C) amounts.
    annualDeductions: {
      other: 13000,
      headOfHousehold: 19500,
      marriedJointOneEarner: 26000,
    },

    // Step 3: pay periods per year printed in the formula (P). Any other frequency
    // follows "Pay period not provided" (annualize).
    payPeriodNames: {
      260: "daily",
      52: "weekly",
      26: "biweekly",
      24: "semimonthly",
      12: "monthly",
      1: "annually",
    },

    // The Step 1A table exactly as printed, kept so the tests can prove that
    // annual / P rounded to the cent reproduces every printed cell.
    printedDeductionTable: {
      other: { 260: 50, 52: 250, 26: 500, 24: 541.67, 12: 1083.33, 1: 13000 },
      headOfHousehold: { 260: 75, 52: 375, 26: 750, 24: 812.5, 12: 1625, 1: 19500 },
      marriedJointOneEarner: { 260: 100, 52: 500, 26: 1000, 24: 1083.33, 12: 2166.67, 1: 26000 },
    },

    // Step 3: an IA W-4 from 2023 or earlier states a number of allowances; W is that
    // number multiplied by this dollar amount.
    legacyAllowanceAmount: 40,

    // 2026 IA W-4 standard dollar amounts used to build the default certificate.
    certificateAllowances: {
      personal: 40, // line 1: "$40 for yourself"
      headOfHousehold: 80, // line 1: "$80 if unmarried and eligible for head of household status"
      spouse: 40, // line 1: spouse who does not work / does not claim allowances on a separate W-4
      age65OrBlind: 20, // line 1: +$20 if 65 or older, +$20 if blind (employee or spouse)
      dependent: 40, // line 2: $40 for each dependent
    },
  },
};
