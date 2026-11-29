"use strict";

// Idaho income tax withholding for wages paid in 2026.
//
// Idaho revised its withholding tables during 2026, so this file exports two packs:
//
//   1. 2026-01-01: tables dated 04-28-2025 (issued May 1, 2025 after the rate cut to 5.3%),
//      still in force on January 1, 2026. One withholding allowance = $3,868 a year.
//   2. 2026-07-31: tables dated 07-23-2026, announced July 31, 2026 ("use the revised
//      tables going forward", no recalculation of earlier 2026 pay). The Idaho Child Tax
//      Credit sunsetted, so one withholding allowance = $0.
//
// percentageCharts: payroll periods per year -> the amount above which 5.3% applies, as
// printed in the "Table for Percentage Computation Method of Withholding" (EPB00744) for
// "Single persons (including head of household)" and "Married persons".
// EPB00744 prints annual, monthly, semimonthly, biweekly, weekly and daily/miscellaneous
// charts only. formula.js uses the Annualized Wage method for quarterly and semiannual.

const TAX_COMMISSION = "Idaho State Tax Commission";
const NFC = "USDA National Finance Center";

module.exports = [
  {
    stateCode: "ID",
    stateName: "IDAHO",
    taxYear: 2026,
    effectiveFrom: "2026-01-01",
    status: "official",
    hasWageIncomeTax: true,
    sources: [
      {
        title: "Table for Percentage Computation Method of Withholding (EPB00744)",
        publisher: TAX_COMMISSION,
        url: "https://tax.idaho.gov/wp-content/uploads/pubs/EPB00744/EPB00744_04-28-2025.pdf",
        revision: "04-28-2025",
        retrievedOn: "2026-11-29",
        pages: "pp. 1-3 (all charts)",
      },
      {
        title: "Table for Wage Bracket Method of Withholding (EPB00745)",
        publisher: TAX_COMMISSION,
        url: "https://tax.idaho.gov/wp-content/uploads/pubs/EPB00745/EPB00745_04-28-2025.pdf",
        revision: "04-28-2025",
        retrievedOn: "2026-11-29",
        pages: "biweekly, monthly and weekly tables (test spot values, allowance columns 0-10)",
      },
      {
        title: "Form ID W-4, Employee's Withholding Allowance Certificate (EFO00307)",
        publisher: TAX_COMMISSION,
        url: "https://tax.idaho.gov/wp-content/uploads/forms/EFO00307/EFO00307_04-28-2025.pdf",
        revision: "04-28-2025",
        retrievedOn: "2026-11-29",
        pages: "p. 1 (status A/B/C, line 1 allowances), p. 2 worksheet (5.3%, $15,000, $3,868)",
      },
      {
        title: "Withholding tables updated for 2025 (news release)",
        publisher: TAX_COMMISSION,
        url: "https://tax.idaho.gov/?p=213135",
        revision: "May 1, 2025",
        retrievedOn: "2026-11-29",
        pages: "web page",
      },
      {
        title: "Idaho State Income Tax Withholding, NFC-25-1747930413 (cross-check only)",
        publisher: NFC,
        url: "https://help.nfc.usda.gov/bulletins/2025/1747930413.htm",
        revision: "Published June 18, 2025, effective pay period 10, 2025",
        retrievedOn: "2026-11-29",
        pages: "annualized formula: $3,868 per exemption, 5.3% over $15,000 / $30,000",
      },
    ],
    params: {
      rate: 0.053,
      percentageCharts: {
        1: { single: 15000, married: 30000 },
        12: { single: 1250, married: 2500 },
        24: { single: 625, married: 1250 },
        26: { single: 577, married: 1154 },
        52: { single: 288, married: 577 },
        260: { single: 58, married: 115 },
      },
      // One Idaho withholding allowance (Idaho Child Tax Credit Allowance Table), annual value.
      // $205 credit / 5.3%. Printed on Form ID W-4 (04-28-2025), worksheet line 6.
      annualAllowance: 3868,
      // The per-period ICTCAT amounts were published only on the "Computing Withholding" web
      // page, which now shows the post-sunset $0 values. They are not transcribed here:
      // formula.js uses the Annualized Wage method when allowances are claimed.
      allowancePerPeriod: null,
      rounding: "nearest-dollar",
    },
  },
  {
    stateCode: "ID",
    stateName: "IDAHO",
    taxYear: 2026,
    effectiveFrom: "2026-07-31",
    status: "official",
    hasWageIncomeTax: true,
    sources: [
      {
        title: "Table for Percentage Computation Method of Withholding (EPB00744)",
        publisher: TAX_COMMISSION,
        url: "https://tax.idaho.gov/wp-content/uploads/pubs/EPB00744/EPB00744_07-23-2026.pdf",
        revision: "07-23-2026",
        retrievedOn: "2026-11-29",
        pages: "pp. 1-3 (all charts)",
      },
      {
        title: "Table for Wage Bracket Method of Withholding (EPB00745)",
        publisher: TAX_COMMISSION,
        url: "https://tax.idaho.gov/wp-content/uploads/pubs/EPB00745/EPB00745_07-23-2026.pdf",
        revision: "07-23-2026",
        retrievedOn: "2026-11-29",
        pages: "biweekly, monthly and weekly tables (test spot values)",
      },
      {
        title: "Computing Withholding (web guide: methods, worked examples, ICTCAT)",
        publisher: TAX_COMMISSION,
        url: "https://tax.idaho.gov/taxes/income-tax/withholding/computing/",
        revision: "Last updated July 29, 2026",
        retrievedOn: "2026-11-29",
        pages: "Percentage Computation, Annualized Wage and Wage Bracket sections",
      },
      {
        title: "Withholding tables updated for 2026 (news release)",
        publisher: TAX_COMMISSION,
        url: "https://tax.idaho.gov/pressrelease/withholding-tables-updated-for-2026/",
        revision: "July 31, 2026",
        retrievedOn: "2026-11-29",
        pages: "web page",
      },
      {
        title: "Idaho Code section 63-3024 (individual income tax rate, 5.3%)",
        publisher: "Idaho Legislature",
        url: "https://legislature.idaho.gov/statutesrules/idstat/title63/t63ch30/sect63-3024/",
        revision: "As amended 2025, ch. 13, sec. 3",
        retrievedOn: "2026-11-29",
        pages: "subsection (2)",
      },
      {
        title: "Idaho State Income Tax Withholding, NFC-26-1786997961 (cross-check only)",
        publisher: NFC,
        url: "https://help.nfc.usda.gov/bulletins/2026/1786997961.htm",
        revision: "Published September 23, 2026, effective pay period 17, 2026",
        retrievedOn: "2026-11-29",
        pages: "annualized formula: $0 per exemption, 5.3% over $16,100 / $32,200",
      },
    ],
    params: {
      rate: 0.053,
      percentageCharts: {
        1: { single: 16100, married: 32200 },
        12: { single: 1342, married: 2683 },
        24: { single: 671, married: 1342 },
        26: { single: 619, married: 1238 },
        52: { single: 310, married: 619 },
        260: { single: 62, married: 124 },
      },
      // "Because the credit is no longer in effect, the allowance amount will be zero."
      annualAllowance: 0,
      allowancePerPeriod: { 1: 0, 12: 0, 24: 0, 26: 0, 52: 0, 260: 0 },
      rounding: "nearest-dollar",
    },
  },
];
