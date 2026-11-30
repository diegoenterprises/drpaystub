"use strict";

// Arkansas withholding rule packs for wages PAID in 2026.
//
// The Department of Finance and Administration (DFA) issued two formula sheets for
// tax year 2026, both headed "Effective 01/01/2026":
//   * the sheet released December 2025 (top rate 3.9%), in force from January 1, 2026;
//   * the sheet DFA posted on 05/29/2026 after Act 1 of the First Extraordinary Session
//     of 2026 (approved 5/6/26) cut the top rate to 3.7% for tax years beginning on or
//     after January 1, 2026.
// The law is retroactive, so the revised sheet keeps the 01/01/2026 heading. Employers
// could only apply it once DFA published it, so the second pack starts on the posting
// date. See docs/certification/states/AR.md.
//
// params.brackets copies the formula sheet's table: for the row holding the income,
// annual gross tax = income x `rate` - `minus` (rounded to the nearest whole dollar).
// The $100-wide rows above $94,700 phase in the higher-income tax table.

const RETRIEVED_ON = "2026-11-29";
const PUBLISHER = "Arkansas Department of Finance and Administration";

const AR4EC = {
  title: "Form AR4EC: Employee's Withholding Exemption Certificate",
  publisher: PUBLISHER,
  url: "https://www.dfa.arkansas.gov/wp-content/uploads/AR4EC2026.pdf",
  revision: "R 12/04/2025",
  retrievedOn: RETRIEVED_ON,
  pages: "p. 1",
};

const packJanuary2026 = {
  stateCode: "AR",
  stateName: "ARKANSAS",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  notes:
    "Formula sheet released December 2025 (top rate 3.9%). In force until DFA posted the revised sheet on 05/29/2026.",
  sources: [
    {
      title: "Withholding Tax Formula Method, Tax Year 2026 (top rate 3.9%)",
      publisher: PUBLISHER,
      url: "https://www.dfa.arkansas.gov/wp-content/uploads/whformula_2026.pdf",
      revision: "Effective 01/01/2026",
      retrievedOn: RETRIEVED_ON,
      pages: "formula steps, example and bracket table",
    },
    {
      title: "Withholding Tax Regular Income Tax Tables (top rate 3.9%)",
      publisher: PUBLISHER,
      url: "https://www.dfa.arkansas.gov/wp-content/uploads/withholdTaxTablesRegularIncome_2026.pdf",
      revision: "Effective 01/01/2026",
      retrievedOn: RETRIEVED_ON,
      pages: "Weekly Payroll Period table",
    },
    AR4EC,
    {
      title: "Arkansas State Income Tax Withholding, bulletin NFC-26-1767630235 (cross-check)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1767630235.htm",
      revision: "Published March 19, 2026",
      retrievedOn: RETRIEVED_ON,
      pages: "bulletin",
    },
  ],
  params: {
    standardDeduction: 2470,
    personalCreditPerExemption: 29,
    // "If Net Taxable Income is below $100,001, look up the income at the $50 range
    // (midrange of $100). For $100,001 and over, use the exact dollar figure."
    exactIncomeFrom: 100001,
    midrangeStep: 100,
    brackets: [
      { from: 0, to: 5599, rate: 0, minus: 0 },
      { from: 5600, to: 11199, rate: 0.02, minus: 111.98 },
      { from: 11200, to: 15999, rate: 0.03, minus: 223.97 },
      { from: 16000, to: 26399, rate: 0.034, minus: 287.97 },
      { from: 26400, to: 94700, rate: 0.039, minus: 419.96 },
      { from: 94701, to: 94800, rate: 0.039, minus: 399.3 },
      { from: 94801, to: 94900, rate: 0.039, minus: 389.3 },
      { from: 94901, to: 95000, rate: 0.039, minus: 379.3 },
      { from: 95001, to: 95100, rate: 0.039, minus: 369.3 },
      { from: 95101, to: 95200, rate: 0.039, minus: 359.3 },
      { from: 95201, to: 95300, rate: 0.039, minus: 349.3 },
      { from: 95301, to: 95400, rate: 0.039, minus: 339.3 },
      { from: 95401, to: 95500, rate: 0.039, minus: 329.3 },
      { from: 95501, to: 95600, rate: 0.039, minus: 319.3 },
      { from: 95601, to: 95700, rate: 0.039, minus: 309.3 },
      { from: 95701, to: 95800, rate: 0.039, minus: 299.3 },
      { from: 95801, to: 95900, rate: 0.039, minus: 289.3 },
      { from: 95901, to: 96000, rate: 0.039, minus: 279.3 },
      { from: 96001, to: 96100, rate: 0.039, minus: 269.3 },
      { from: 96101, to: 96200, rate: 0.039, minus: 259.3 },
      { from: 96201, to: 96300, rate: 0.039, minus: 249.3 },
      { from: 96301, to: 96400, rate: 0.039, minus: 239.3 },
      { from: 96401, to: 96500, rate: 0.039, minus: 229.3 },
      { from: 96501, to: 96600, rate: 0.039, minus: 219.3 },
      { from: 96601, to: 96700, rate: 0.039, minus: 209.3 },
      { from: 96701, to: 96800, rate: 0.039, minus: 199.3 },
      { from: 96801, to: 96900, rate: 0.039, minus: 189.3 },
      { from: 96901, to: 97000, rate: 0.039, minus: 179.3 },
      { from: 97001, to: 97100, rate: 0.039, minus: 169.3 },
      { from: 97101, to: 97200, rate: 0.039, minus: 159.3 },
      { from: 97201, to: 97300, rate: 0.039, minus: 149.3 },
      { from: 97301, to: 97400, rate: 0.039, minus: 139.3 },
      { from: 97401, to: 97500, rate: 0.039, minus: 129.3 },
      { from: 97501, to: 97600, rate: 0.039, minus: 119.3 },
      { from: 97601, to: 97700, rate: 0.039, minus: 109.3 },
      { from: 97701, to: 97800, rate: 0.039, minus: 99.3 },
      { from: 97801, to: null, rate: 0.039, minus: 89.3 },
    ],
  },
};

const packMay2026 = {
  stateCode: "AR",
  stateName: "ARKANSAS",
  taxYear: 2026,
  effectiveFrom: "2026-05-29",
  status: "official",
  hasWageIncomeTax: true,
  notes:
    "Revised formula sheet (top rate 3.7%) posted by DFA on 05/29/2026 under Act 1 of the First Extraordinary Session of 2026. The sheet is headed Effective 01/01/2026 because the Act is retroactive.",
  sources: [
    {
      title: "Withholding Tax Formula (Formula Method, Tax Year 2026, top rate 3.7%)",
      publisher: PUBLISHER,
      url: "https://www.dfa.arkansas.gov/wp-content/uploads/Withholding-Tax-Formula.pdf",
      revision: "Effective 01/01/2026, posted 05/29/2026",
      retrievedOn: RETRIEVED_ON,
      pages: "formula steps, example and bracket table",
    },
    {
      title: "Withholding Tax Tables for Employers (Regular Income Tax Tables, top rate 3.7%)",
      publisher: PUBLISHER,
      url: "https://www.dfa.arkansas.gov/wp-content/uploads/Withholding-Tax-Tables-for-Employers.pdf",
      revision: "Effective 01/01/2026, posted 05/29/2026",
      retrievedOn: RETRIEVED_ON,
      pages: "Weekly Payroll Period table",
    },
    {
      title: "Withholding Tax Forms and Instructions (posting dates of the revised formula and tables)",
      publisher: PUBLISHER,
      url: "https://www.dfa.arkansas.gov/office/taxes/income-tax-administration/withholding-tax-branch/withholding-tax-forms-instructions/",
      revision: "Page modified 2026-05-29",
      retrievedOn: RETRIEVED_ON,
      pages: "web page",
    },
    {
      title: "Withholding Tax Employer's Instructions",
      publisher: PUBLISHER,
      url: "https://www.dfa.arkansas.gov/wp-content/uploads/Withholding-Tax-Instructions-for-Employers.pdf",
      revision: "Revised 4/27/26",
      retrievedOn: RETRIEVED_ON,
      pages: "supplemental wage paragraph (3.7%)",
    },
    {
      title: "Act 1 of the First Extraordinary Session of 2026 (HB1001): individual income tax tables and bracket adjustments",
      publisher: "Arkansas General Assembly",
      url: "https://arkleg.state.ar.us/Acts/FTPDocument?path=%2FACTS%2F2026S1%2FPublic%2F&file=1.pdf&ddBienniumSession=2025%2F2026S1",
      revision: "Approved 5/6/26",
      retrievedOn: RETRIEVED_ON,
      pages: "Section 1",
    },
    AR4EC,
    {
      title: "Arkansas State Income Tax Withholding, bulletin NFC-26-1781190112 (cross-check)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1781190112.htm",
      revision: "Published August 24, 2026",
      retrievedOn: RETRIEVED_ON,
      pages: "bulletin",
    },
  ],
  params: {
    standardDeduction: 2470,
    personalCreditPerExemption: 29,
    exactIncomeFrom: 100001,
    midrangeStep: 100,
    brackets: [
      { from: 0, to: 5599, rate: 0, minus: 0 },
      { from: 5600, to: 11199, rate: 0.02, minus: 111.98 },
      { from: 11200, to: 15999, rate: 0.03, minus: 223.97 },
      { from: 16000, to: 26399, rate: 0.034, minus: 287.97 },
      { from: 26400, to: 94700, rate: 0.037, minus: 367.16 },
      { from: 94701, to: 94800, rate: 0.037, minus: 369.9 },
      { from: 94801, to: 94900, rate: 0.037, minus: 359.9 },
      { from: 94901, to: 95000, rate: 0.037, minus: 349.9 },
      { from: 95001, to: 95100, rate: 0.037, minus: 339.9 },
      { from: 95101, to: 95200, rate: 0.037, minus: 329.9 },
      { from: 95201, to: 95300, rate: 0.037, minus: 319.9 },
      { from: 95301, to: 95400, rate: 0.037, minus: 309.9 },
      { from: 95401, to: 95500, rate: 0.037, minus: 299.9 },
      { from: 95501, to: 95600, rate: 0.037, minus: 289.9 },
      { from: 95601, to: 95700, rate: 0.037, minus: 279.9 },
      { from: 95701, to: 95800, rate: 0.037, minus: 269.9 },
      { from: 95801, to: 95900, rate: 0.037, minus: 259.9 },
      { from: 95901, to: 96000, rate: 0.037, minus: 249.9 },
      { from: 96001, to: 96100, rate: 0.037, minus: 239.9 },
      { from: 96101, to: 96200, rate: 0.037, minus: 229.9 },
      { from: 96201, to: 96300, rate: 0.037, minus: 219.9 },
      { from: 96301, to: 96400, rate: 0.037, minus: 209.9 },
      { from: 96401, to: 96500, rate: 0.037, minus: 199.9 },
      { from: 96501, to: 96600, rate: 0.037, minus: 189.9 },
      { from: 96601, to: 96700, rate: 0.037, minus: 179.9 },
      { from: 96701, to: 96800, rate: 0.037, minus: 169.9 },
      { from: 96801, to: 96900, rate: 0.037, minus: 159.9 },
      { from: 96901, to: 97000, rate: 0.037, minus: 149.9 },
      { from: 97001, to: 97100, rate: 0.037, minus: 139.9 },
      { from: 97101, to: 97200, rate: 0.037, minus: 129.9 },
      { from: 97201, to: 97300, rate: 0.037, minus: 119.9 },
      { from: 97301, to: 97400, rate: 0.037, minus: 109.9 },
      { from: 97401, to: 97500, rate: 0.037, minus: 99.9 },
      { from: 97501, to: 97600, rate: 0.037, minus: 89.9 },
      { from: 97601, to: null, rate: 0.037, minus: 79.9 },
    ],
  },
};

module.exports = [packJanuary2026, packMay2026];
