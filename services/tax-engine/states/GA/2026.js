"use strict";

// Georgia - state income tax withholding for wages paid in 2026.
//
// TWO packs: Georgia changed its withholding formula during 2026.
//
//   2026-01-01  Employer's Withholding Tax Guide 2026 (revised December 2025):
//               flat 5.19%; standard deduction $12,000 / $24,000; $4,000 per
//               dependent allowance.
//   2026-05-11  HB 463 signed May 11, 2026 (guide revised June 2026 and again
//               September 2026): flat 4.99%; standard deduction $15,000 /
//               $30,000; $5,000 per dependent allowance. The guide says
//               employers "must continue to withhold at the rate of 5.19%
//               before the effective date of the change and can begin
//               withholding at the new rate of 4.99%, starting May 11, 2026".
//
// Every number was read on 2026-11-29 from the Department of Revenue documents
// listed in `sources` (annual amounts as stated on p. 3 of the guides and on
// Form G-4) and cross-checked against the USDA NFC bulletins.
//
// NOT VERIFIED: the guide's wage-bracket tables and the percentage-method
// Tables E and F (pp. 31-52 of the September 2026 edition) could not be read
// with the available fetch tool. See docs/certification/states/GA.md.
//
// standardDeduction keys are the Form G-4 (Rev. 06/03/26) line 3 letters:
//   A Single
//   B Married Filing Separate or Married Filing Joint, both spouses working
//   C Married Filing Joint, one spouse working
//   D Head of Household

const NFC_2026 = {
  title: "Georgia State Income Tax Withholding, bulletin NFC-26-1784643404 (cross-check)",
  publisher: "USDA National Finance Center",
  url: "https://help.nfc.usda.gov/bulletins/2026/1784643404.htm",
  revision: "Published July 21, 2026; effective Pay Period 13, 2026",
  retrievedOn: "2026-11-29",
  pages: "old and new rate, standard deductions by status code, dependent allowance, annualized formula steps",
};

// Shown to reviewers; not used by the formula.
const CAVEATS = [
  "The guide's wage-bracket tables and percentage-method Tables E and F were not readable on 2026-11-29; " +
    "the annualized formula uses the Department's stated annual amounts and has not been compared with a printed table row.",
  "Tests for Georgia are hand-computed from the Department's stated parameters, not official worked examples.",
];

module.exports = [
  {
    stateCode: "GA",
    stateName: "GEORGIA",
    taxYear: 2026,
    effectiveFrom: "2026-01-01",
    status: "official",
    hasWageIncomeTax: true,
    caveats: CAVEATS,
    sources: [
      {
        title: "Employer's Withholding Tax Guide 2026",
        publisher: "Georgia Department of Revenue",
        url: "https://dor.georgia.gov/document/document/2026-employers-tax-guide/download",
        revision: "REVISED: December 2025",
        retrievedOn: "2026-11-29",
        pages: "p. 3 (rate remains a flat 5.19%), pp. 12-14 (methods, bonuses at 5.19%, no G-4 = single with zero allowances)",
      },
      {
        title: "Employer's Withholding Tax Guide 2025 (amounts carried into 2026 until HB 463)",
        publisher: "Georgia Department of Revenue",
        url: "https://dor.georgia.gov/document/document-document/2025-employers-tax-guide-updated-june-2025/download",
        revision: "REVISED: April 2025 (posted as updated June 2025)",
        retrievedOn: "2026-11-29",
        pages: "p. 3 (standard deductions $24,000 married filing joint, $12,000 single / head of household / married filing separate; dependent deduction $4,000)",
      },
      {
        title: "Georgia State Income Tax Withholding, bulletin NFC-25-1751391155 (cross-check)",
        publisher: "USDA National Finance Center",
        url: "https://help.nfc.usda.gov/bulletins/2025/1751391155.htm",
        revision: "Published July 31, 2025; effective Pay Period 14, 2025",
        retrievedOn: "2026-11-29",
        pages: "5.19%, standard deductions $12,000 / $24,000, $4,000 per dependent or additional allowance, formula steps",
      },
      NFC_2026,
    ],
    params: {
      // "The income tax rate remains a flat rate of 5.19%."
      rate: 0.0519,
      // "$24,000 for taxpayers filing Married Filing Joint and $12,000 for Single,
      // Head of Household, and Married Filing Separate taxpayers."
      standardDeduction: { A: 12000, B: 12000, C: 24000, D: 12000 },
      // "The dependent deduction was raised from $3000 to $4000." (in force until HB 463)
      allowanceAmount: 4000,
    },
  },
  {
    stateCode: "GA",
    stateName: "GEORGIA",
    taxYear: 2026,
    effectiveFrom: "2026-05-11",
    status: "official",
    hasWageIncomeTax: true,
    caveats: [
      ...CAVEATS,
      "The guide lets employers begin the 4.99% formula on May 11, 2026 (the day HB 463 was signed); the revised " +
        "guide itself was issued in June 2026, so real pay stubs dated shortly after May 11 may still show the 5.19% formula.",
    ],
    sources: [
      {
        title: "Employer's Withholding Tax Guide 2026",
        publisher: "Georgia Department of Revenue",
        url: "https://dor.georgia.gov/document/document/2026-employers-tax-guide-updated-september-2026/download",
        revision: "REVISED: September 2026",
        retrievedOn: "2026-11-29",
        pages: "p. 3 (HB 463: 4.99%, standard deductions, dependent deduction, May 11, 2026), pp. 14-17 (methods, bonuses, Form G-4)",
      },
      {
        title: "Employer's Withholding Tax Guide 2026",
        publisher: "Georgia Department of Revenue",
        url: "https://dor.georgia.gov/document/document/2026-employers-tax-guide-updated-june-2026/download",
        revision: "REVISED: June 2026",
        retrievedOn: "2026-11-29",
        pages: "p. 3 (same HB 463 changes; first edition with the revised formula)",
      },
      {
        title: "Form G-4, State of Georgia Employee's Withholding Allowance Certificate",
        publisher: "Georgia Department of Revenue",
        url: "https://dor.georgia.gov/document/form/tsdemployeeswithholdingallowancecertificateg-4pdf/download",
        revision: "Rev. 06/03/26",
        retrievedOn: "2026-11-29",
        pages: "line 3 marital status letters A-D, lines 4-8, worksheet lines B and H ($15,000 / $30,000 standard deduction, $5,000 per allowance)",
      },
      NFC_2026,
      {
        title: "Tax Changes Implemented Pay Period 2026-15: Georgia State Income Tax Withholding (cross-check)",
        publisher: "U.S. Department of the Interior, Interior Business Center",
        url: "https://ibc.doi.gov/node/685",
        revision: "July 16, 2026",
        retrievedOn: "2026-11-29",
        pages: "formula changed effective May 11, 2026: 4.99%, $15,000 / $30,000, $5,000 per dependent",
      },
    ],
    params: {
      // "The income tax rate has been reduced from a flat rate of 5.19% to a flat rate of 4.99%."
      rate: 0.0499,
      // "Georgia standard deductions have increased to $30,000 for taxpayers filing
      // Married Filing Jointly and $15,000 for Single, Head of Household, and
      // Married Filing Separate taxpayers."
      standardDeduction: { A: 15000, B: 15000, C: 30000, D: 15000 },
      // "The dependent deduction was raised from $4,000 to $5,000."
      allowanceAmount: 5000,
    },
  },
];
