"use strict";

// South Carolina - state income tax withholding for wages paid in 2026.
//
// Every number below was read on 2026-11-29 from the South Carolina Department
// of Revenue's "Formula for Computing South Carolina 2026 Withholding Tax",
// Form WH-1603F (Rev. 11/4/25), and cross-checked against the 2026 WH-1603
// wage-bracket tables (Rev. 10/30/25) and USDA NFC bulletin NFC-26-1773173131.
//
// No mid-year change. Act 110 of 2026 (signed March 30, 2026) rewrote the
// income tax itself for tax years beginning after 2025, but the Department did
// not reissue the 2026 withholding formula or tables: the adjusted withholding
// method first appears in the 2027 edition (see 2027.js). One pack therefore
// covers every 2026 payment date.

module.exports = {
  stateCode: "SC",
  stateName: "SOUTH CAROLINA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Formula for Computing South Carolina 2026 Withholding Tax, Form WH-1603F",
      publisher: "South Carolina Department of Revenue",
      url: "https://dor.sc.gov/sites/dor/files/forms/WH1603F_2026.pdf",
      revision: "Rev. 11/4/25",
      retrievedOn: "2026-11-29",
      pages: "p. 1 (steps I-IV, rate schedule, per-period amounts, worked examples)",
    },
    {
      title: "Withholding Tax Tables 2026, Form WH-1603",
      publisher: "South Carolina Department of Revenue",
      url: "https://dor.sc.gov/sites/dor/files/forms/WH1603_2026.pdf",
      revision: "Rev. 10/30/25",
      retrievedOn: "2026-11-29",
      pages: "daily, weekly, bi-weekly, semi-monthly and monthly tables (spot values used in tests)",
    },
    {
      title: "SC W-4 (2026), South Carolina Employee's Withholding Allowance Certificate",
      publisher: "South Carolina Department of Revenue",
      url: "https://www.dor.sc.gov/sites/dor/files/forms/SCW4_2026.pdf",
      revision: "Rev. 12/5/25",
      retrievedOn: "2026-11-29",
      pages: "lines 3, 5-7; Personal Allowances Worksheet lines A-G",
    },
    {
      title: "South Carolina Withholding tables updated for 2026",
      publisher: "South Carolina Department of Revenue",
      url: "https://www.dor.sc.gov/news/south-carolina-withholding-tables-updated-2026",
      revision: "News release, November 6, 2025",
      retrievedOn: "2026-11-29",
      pages: "use the 2026 tables and 2026 SC W-4 beginning January 1, 2026",
    },
    {
      title: "South Carolina State Income Tax Withholding, bulletin NFC-26-1773173131 (cross-check)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1773173131.htm",
      revision: "Published March 10, 2026; effective Pay Period 03, 2026",
      retrievedOn: "2026-11-29",
      pages: "formula steps, standard deduction, exemption amount, annual tax table",
    },
  ],
  params: {
    // Step II, personal allowance: "$5,000 per allowance" ($0 with zero allowances).
    allowanceAmount: 5000,
    // Step II, standard deduction: 10% of annual gross wages, at most $7,500,
    // only when one or more allowances are claimed.
    percentageDeduction: { name: "standard deduction", rate: 0.1, maximum: 7500 },
    // Step III, annual rate schedule (Addition Method):
    //   under $3,640                 0%
    //   $3,640 to under $18,230      3% of the excess over $3,640
    //   $18,230 and over             $437.70 + 6% of the excess over $18,230
    // (Subtraction Method equivalents: 3% less $109.20; 6% less $656.10.)
    taxTable: [
      { over: 0, base: 0, rate: 0 },
      { over: 3640, base: 0, rate: 0.03 },
      { over: 18230, base: 437.7, rate: 0.06 },
    ],
  },
};
