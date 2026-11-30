"use strict";

// Rhode Island income tax withholding - wages paid on or after January 1, 2026.
//
// Source of every number: Rhode Island Division of Taxation,
// "2026 Rhode Island Employer's Income Tax Withholding Tables" (booklet updated as of
// 11/04/2025), Withholding Tax Percentage Method, Tables 1-8, and Form RI W-4 (2026).
//
// Keys of `periods` are pay periods per year. Each entry is the printed table for that
// payroll period ("TABLES ARE FOR ALL FILING STATUS TYPES"):
//   exemption            amount of one withholding exemption for the payroll period
//   exemptionZeroOver    "HOWEVER, IF: <period> wages are more than" this amount, the
//                        exemption amount is $0.00 (annual figure: $290,800)
//   table                "Over / But not over": base + rate x excess over `over`

module.exports = {
  stateCode: "RI",
  stateName: "RHODE ISLAND",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "2026 Rhode Island Employer's Income Tax Withholding Tables (Withholding Tax Booklet)",
      publisher: "Rhode Island Division of Taxation",
      url: "https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-12/2026%20Withholding%20Tax%20Booklet.pdf",
      revision: "Updated as of 11/04/2025",
      retrievedOn: "2026-11-29",
      pages: "pp. 8-10 (percentage method, exemption amounts, Tables 1-8, example), pp. 11-18 (wage-bracket tables)",
    },
    {
      title: "Form RI W-4 (2026), Employee's Withholding Allowance Certificate",
      publisher: "Rhode Island Division of Taxation",
      url: "https://www.dartmouth.edu/finance/documents/employee_services_tab_documents/rhodeislandw4.pdf",
      revision: "2026 form (copy of the Division of Taxation form hosted by Dartmouth College; the tax.ri.gov forms page lists it without a retrievable link)",
      retrievedOn: "2026-11-29",
      pages: "Lines 1A-1E, 2, 3",
    },
    {
      title: "Rhode Island State Income Tax Withholding (NFC-26-1772030778) - cross-check only",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1772030778.htm",
      revision: "Published March 9, 2026",
      retrievedOn: "2026-11-29",
      pages: "Tax formula",
    },
  ],
  params: {
    method: "Withholding tax percentage method, per-payroll-period tables (booklet Tables 1-8)",
    // Annual figures behind the per-period tables (annual table, Form RI W-4).
    annualExemption: 1000,
    annualExemptionZeroOver: 290800,
    // Form RI W-4 line 1E: a total above 10 is entered as 10.
    maxAllowances: 10,
    periods: {
      // Table 1 - Weekly
      52: {
        name: "weekly",
        exemption: 19.23,
        exemptionZeroOver: 5592.31,
        table: [
          { over: 0, base: 0, rate: 0.0375 },
          { over: 1578, base: 59.18, rate: 0.0475 },
          { over: 3586, base: 154.56, rate: 0.0599 },
        ],
      },
      // Table 2 - Biweekly
      26: {
        name: "biweekly",
        exemption: 38.46,
        exemptionZeroOver: 11184.62,
        table: [
          { over: 0, base: 0, rate: 0.0375 },
          { over: 3156, base: 118.35, rate: 0.0475 },
          { over: 7171, base: 309.06, rate: 0.0599 },
        ],
      },
      // Table 3 - Semimonthly
      24: {
        name: "semimonthly",
        exemption: 41.67,
        exemptionZeroOver: 12116.67,
        table: [
          { over: 0, base: 0, rate: 0.0375 },
          { over: 3419, base: 128.21, rate: 0.0475 },
          { over: 7769, base: 334.84, rate: 0.0599 },
        ],
      },
      // Table 4 - Monthly
      12: {
        name: "monthly",
        exemption: 83.33,
        exemptionZeroOver: 24233.33,
        table: [
          { over: 0, base: 0, rate: 0.0375 },
          { over: 6838, base: 256.43, rate: 0.0475 },
          { over: 15538, base: 669.68, rate: 0.0599 },
        ],
      },
      // Table 5 - Quarterly
      4: {
        name: "quarterly",
        exemption: 250,
        exemptionZeroOver: 72700,
        table: [
          { over: 0, base: 0, rate: 0.0375 },
          { over: 20513, base: 769.24, rate: 0.0475 },
          { over: 46613, base: 2008.99, rate: 0.0599 },
        ],
      },
      // Table 6 - Semiannual
      2: {
        name: "semiannual",
        exemption: 500,
        exemptionZeroOver: 145400,
        table: [
          { over: 0, base: 0, rate: 0.0375 },
          { over: 41025, base: 1538.44, rate: 0.0475 },
          { over: 93225, base: 4017.94, rate: 0.0599 },
        ],
      },
      // Table 7 - Annual
      1: {
        name: "annual",
        exemption: 1000,
        exemptionZeroOver: 290800,
        table: [
          { over: 0, base: 0, rate: 0.0375 },
          { over: 82050, base: 3076.88, rate: 0.0475 },
          { over: 186450, base: 8035.88, rate: 0.0599 },
        ],
      },
      // Table 8 - Daily or miscellaneous (per day)
      260: {
        name: "daily",
        exemption: 3.85,
        exemptionZeroOver: 1118.46,
        table: [
          { over: 0, base: 0, rate: 0.0375 },
          { over: 315.58, base: 11.83, rate: 0.0475 },
          { over: 717.12, base: 30.9, rate: 0.0599 },
        ],
      },
    },
    // Booklet: "The Supplemental withholding rate is 5.99%." (not used: the wizard's
    // period wages are taxed with the aggregate method).
    supplementalRate: 0.0599,
    // The booklet gives no rounding rule; its tables print dollars and cents.
    rounding: "cent-half-up",
  },
};
