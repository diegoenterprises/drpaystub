"use strict";

// South Carolina - state income tax withholding for wages paid in 2027.
//
// Officially published. Every number below was read on 2026-11-29 from the
// South Carolina Department of Revenue's "Formula for Computing South Carolina
// 2027 Withholding Tax", Form WH-1603F (Rev. 10/28/26), and cross-checked
// against the 2027 WH-1603 wage-bracket tables (Rev. 11/19/26).
//
// The 2027 edition is the first withholding method that reflects Act 110 of
// 2026 (individual income tax reform): two rates (1.99% and 5.21%), a smaller
// per-allowance amount, and the 10% deduction renamed "SCIAD" with a lower cap.

module.exports = {
  stateCode: "SC",
  stateName: "SOUTH CAROLINA",
  taxYear: 2027,
  effectiveFrom: "2027-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Formula for Computing South Carolina 2027 Withholding Tax, Form WH-1603F",
      publisher: "South Carolina Department of Revenue",
      url: "https://dor.sc.gov/sites/dor/files/forms/WH1603F_2027.pdf",
      revision: "Rev. 10/28/26",
      retrievedOn: "2026-11-29",
      pages: "p. 1 (steps I-IV, rate schedule, per-period amounts, worked examples)",
    },
    {
      title: "Withholding Tax Tables 2027, Form WH-1603",
      publisher: "South Carolina Department of Revenue",
      url: "https://dor.sc.gov/sites/dor/files/forms/WH1603_2027.pdf",
      revision: "Rev. 11/19/26",
      retrievedOn: "2026-11-29",
      pages: "daily, weekly, bi-weekly, semi-monthly and monthly tables (spot values used in tests)",
    },
    {
      title: "SC W-4 (2027), South Carolina Employee's Withholding Allowance Certificate",
      publisher: "South Carolina Department of Revenue",
      url: "https://dor.sc.gov/sites/dor/files/forms/SCW4_2027.pdf",
      revision: "Rev. 11/3/26",
      retrievedOn: "2026-11-29",
      pages: "Personal Allowances Worksheet lines A-G; $2,250 divisor in the adjustments worksheet",
    },
    {
      title: "SC Information Letter #26-20, Individual Income Tax Reform (Act 110 of 2026)",
      publisher: "South Carolina Department of Revenue",
      url: "https://dor.sc.gov/sites/dor/files/policies/IL26-20.pdf",
      revision: "August 31, 2026",
      retrievedOn: "2026-11-29",
      pages: "background: 1.99% / 5.21% rates, SCIAD, withholding tables to be adjusted",
    },
  ],
  params: {
    // Step II, personal allowance: "$2,250 per allowance" ($0 with zero allowances).
    allowanceAmount: 2250,
    // Step II, SCIAD: 10% of annual gross wages, at most $3,750, only when one
    // or more allowances are claimed.
    percentageDeduction: { name: "SCIAD", rate: 0.1, maximum: 3750 },
    // Step III, annual rate schedule (Addition Method):
    //   under $19,000        1.99%
    //   $19,000 and over     $378.10 + 5.21% of the excess over $19,000
    // (Subtraction Method equivalent: 5.21% less $611.80.)
    taxTable: [
      { over: 0, base: 0, rate: 0.0199 },
      { over: 19000, base: 378.1, rate: 0.0521 },
    ],
  },
};
