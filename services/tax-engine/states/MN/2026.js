"use strict";

// Minnesota withholding rule pack for wages paid in 2026.
//
// In force: 2026 Minnesota Income Tax Withholding Instruction Booklet and Tax Tables
// ("Start using this booklet Jan. 1, 2026"). The Department of Revenue did not
// reissue it during 2026 (its Withholding Tax page, last updated December 26, 2025,
// still listed only this booklet on 2026-11-29), so one pack covers the whole year.
//
// How each number was verified on 2026-11-29 (see docs/certification/states/MN.md):
//   * The booklet's "Computer Formula" page (p. 34) is beyond the part of the PDF
//     the fetch tool could read (text stops on p. 24), so the annual charts below
//     were read from the USDA National Finance Center's reproduction of the 2026
//     formula (bulletin NFC-26-1782924992).
//   * Every chart threshold was then re-derived from figures the Department itself
//     publishes for 2026 (income tax brackets, standard deduction, $5,300 exemption;
//     see `crossCheck`), and the formula was run against the booklet's own 2026
//     wage-bracket tables (pp. 18-23, 180+ printed cells) with exact agreement.
//   * The $5,300 allowance amount also appears on the 2026 Form W-4MN worksheet.

module.exports = {
  stateCode: "MN",
  stateName: "MINNESOTA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title:
        "2026 Minnesota Income Tax Withholding, Instruction Booklet and Tax Tables (Start using this booklet Jan. 1, 2026)",
      publisher: "Minnesota Department of Revenue",
      url: "https://www.revenue.state.mn.us/sites/default/files/2025-12/wh-inst-26.pdf",
      revision: "2026 edition, posted December 2025",
      retrievedOn: "2026-11-29",
      pages:
        "p. 3 What's New; p. 6 Form W-4MN; p. 7 Determine Amount to Withhold; pp. 15-24 withholding tax tables (daily pp. 16-17, weekly pp. 18-21, every two weeks pp. 22-23). Computer Formula is on p. 34 (not machine-readable in this session).",
    },
    {
      title: "Minnesota State Income Tax Withholding (2026 formula: $5,300 allowance; Single and Married tables)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1782924992.htm",
      revision: "NFC-26-1782924992, published July 17, 2026 (effective Pay Period 13, 2026)",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title:
        "Minnesota income tax brackets, standard deduction and dependent exemption amounts for tax year 2026 (press release)",
      publisher: "Minnesota Department of Revenue",
      url: "https://www.revenue.state.mn.us/press-release/2025-12-16/minnesota-income-tax-brackets-standard-deduction-and-dependent-exemption",
      revision: "December 16, 2025",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "Income Tax Rates and Brackets (2026 table)",
      publisher: "Minnesota Department of Revenue",
      url: "https://www.revenue.state.mn.us/mndor-pp/6511?type=html",
      revision: "Last updated January 9, 2026",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "2026 Form W-4MN, Minnesota Employee Withholding Allowance/Exemption Certificate",
      publisher: "Minnesota Department of Revenue",
      url: "https://www.revenue.state.mn.us/sites/default/files/2026-04/w-4mn.pdf",
      revision: "Rev. 4/26",
      retrievedOn: "2026-11-29",
      pages: "Section 1 lines A-F; lines 1-2; Section 2; Itemized Deductions and Additional Income Worksheet; instructions",
    },
    {
      title: "Minnesota Withholding Computer Formula (2016 edition of the same page; used for the step wording only)",
      publisher: "Minnesota Department of Revenue",
      url: "https://www.revenue.state.mn.us/sites/default/files/2015-12/wh_formula_16.pdf",
      revision: "Supersedes formulas before Jan. 1, 2016",
      retrievedOn: "2026-11-29",
      pages: "p. 34 of the 2016 booklet: Steps 1-6 (360 payroll periods for daily pay; \"You may round the amount to the nearest dollar\")",
    },
    {
      title: "Withholding Tax (lists the 2026 instruction booklet only; no 2027 documents)",
      publisher: "Minnesota Department of Revenue",
      url: "https://www.revenue.state.mn.us/withholding-tax",
      revision: "Last updated December 26, 2025",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
  ],
  params: {
    // Step 3: annual amount per withholding allowance (Form W-4MN line 1).
    allowanceAmount: 5300,

    // Step 2: payroll periods per year where Minnesota differs from the calendar
    // count. The computer formula lists 360 for daily pay and the 2026 "paid every
    // day" tables are built on 360 (top threshold $577 = $207,850 / 360).
    payrollPeriodsPerYear: { 260: 360 },

    // Step 6: "You may round the amount to the nearest dollar"; the wage-bracket
    // tables are whole dollars ("round total to the nearest whole dollar").
    roundToWholeDollar: true,

    // Step 5 charts: annual wages less allowances; tax = base + rate x (amount - over).
    charts: {
      single: [
        { over: 4700, base: 0, rate: 0.0535 },
        { over: 38010, base: 1782.09, rate: 0.068 },
        { over: 114130, base: 6958.25, rate: 0.0785 },
        { over: 207850, base: 14315.27, rate: 0.0985 },
      ],
      married: [
        { over: 14700, base: 0, rate: 0.0535 },
        { over: 63400, base: 2605.45, rate: 0.068 },
        { over: 208180, base: 12450.49, rate: 0.0785 },
        { over: 352630, base: 23789.82, rate: 0.0985 },
      ],
    },

    // Not used by the formula. Figures the Department of Revenue published for tax
    // year 2026 (press release of December 16, 2025), kept so the tests can prove
    // that each chart threshold equals
    //   standard deduction - built-in allowances x allowance amount + bracket limit
    // (2 built-in allowances on the single chart, 3 on the married chart).
    crossCheck: {
      builtInAllowances: { single: 2, married: 3 },
      standardDeduction: { single: 15300, married: 30600 },
      bracketUpperLimits: {
        single: [33310, 109430, 203150],
        married: [48700, 193480, 337930],
      },
      rates: [0.0535, 0.068, 0.0785, 0.0985],
    },
  },
};
