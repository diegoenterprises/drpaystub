"use strict";

// Illinois withholding rule pack for wages paid in 2026.
// Every number below was read on 2026-11-29 from Booklet IL-700-T (R-12/25),
// "Illinois Withholding Tax Tables", effective January 1, 2026. The Department of
// Revenue did not reissue the booklet during 2026 (the R-12/25 edition was still the
// current-year booklet on the retrieval date), so one pack covers the whole year.

module.exports = {
  stateCode: "IL",
  stateName: "ILLINOIS",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Booklet IL-700-T, Illinois Withholding Tax Tables (Effective January 1, 2026; tax rate 4.95%)",
      publisher: "Illinois Department of Revenue",
      url: "https://tax.illinois.gov/content/dam/soi/en/web/tax/forms/withholding/documents/currentyear/il-700-t.pdf",
      revision: "R-12/25",
      retrievedOn: "2026-11-29",
      pages:
        "p. 3 (tax-table instructions and example), p. 4 (automated payroll method, Steps 1-5, and example), p. 5 (Daily table), pp. 6-10 (Weekly), pp. 11-14 (Bi-weekly), pp. 15-18 (Semi-monthly), p. 19 onward (Monthly)",
    },
    {
      title: "2026 IL-700-T Illinois Withholding Tax Tables (web version, one-line formula)",
      publisher: "Illinois Department of Revenue",
      url: "https://tax.illinois.gov/forms/withholding/currentyear/il-700-t-withholding-guide-tables.html",
      revision: "R-12/25",
      retrievedOn: "2026-11-29",
      pages: "Section \"What other method may I use to figure the amount of tax that I should withhold?\"",
    },
    {
      title: "2026 Withholding (Payroll) Tax Forms (lists IL-700-T as effective Jan 1 to Dec 31, 2026)",
      publisher: "Illinois Department of Revenue",
      url: "https://tax.illinois.gov/forms/withholding/currentyear.html",
      revision: "2026 forms page",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "Form IL-W-4, Employee's and other Payee's Illinois Withholding Allowance Certificate and Instructions",
      publisher: "Illinois Department of Revenue",
      url: "https://tax.illinois.gov/content/dam/soi/en/web/tax/forms/withholding/documents/currentyear/il-w-4.pdf",
      revision: "R-07/23",
      retrievedOn: "2026-11-29",
      pages: "Worksheet Steps 1-2; certificate Lines 1-3; general information",
    },
    {
      title: "Illinois State Income Tax Withholding (cross-check only)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1784121339.htm",
      revision: "NFC-26-1784121339, published July 16, 2026",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "Payroll Bulletin 1-26, Illinois State Income Tax Exemptions - 2026 (cross-check only)",
      publisher: "Illinois Office of Comptroller",
      url: "https://illinoiscomptroller.gov/__media/sites/comptroller/assets/File/PayrollBulletins/Payroll%20Bulletin%201-26%20-%20Illinois%20State%20Income%20Tax%20Exemptions%20-%202026.pdf",
      revision: "January 05, 2026",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
  ],
  params: {
    // IL-700-T: "Illinois Income Tax withholding at 4.95 percent (.0495)".
    rate: 0.0495,
    // Value of each allowance claimed on Form IL-W-4 Line 1 (basic allowances).
    basicAllowance: 2925,
    // Value of each allowance claimed on Form IL-W-4 Line 2 (age 65 or over / legally blind / deductions).
    additionalAllowance: 1000,
    // The booklet's Daily Payroll Period table gives each allowance 1/365 of its annual value
    // (Line 2 subtraction $0.14 a day; "$100 or more" line 4.95, 4.55, 4.16 ...).
    dailyPayPeriodsPerYear: 365,
    // Form IL-W-4 (R-07/23) general information: the exemption may not be claimed on Form IL-1040
    // above these adjusted gross incomes. Informational only: IL-700-T does not change the
    // withholding formula, so this drives a note in `assumptions`, never the amount.
    exemptionIncomeLimits: { marriedJoint: 500000, other: 250000 },
  },
};
