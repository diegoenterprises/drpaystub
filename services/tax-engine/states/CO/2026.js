"use strict";

// Colorado wage withholding for wages paid in 2026.
// Every number below was read from the Department of Revenue's
// "2026 Colorado Withholding Worksheet for Employers", form DR 1098 (10/21/25).
// The Department lists one 2026 worksheet; it was not revised during 2026.

module.exports = {
  stateCode: "CO",
  stateName: "COLORADO",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "2026 Colorado Withholding Worksheet for Employers (form DR 1098)",
      publisher: "Colorado Department of Revenue",
      url: "https://tax.colorado.gov/sites/default/files/documents/DR_1098_Colorado_Withholding_Worksheet_for_Employees.pdf",
      revision: "DR 1098 (10/21/25)",
      retrievedOn: "2026-11-29",
      pages: "p. 1 (rules 1-5, worksheet lines 1a-2f, Pay Period Table)",
    },
    {
      title: "DR 1098 - Colorado Withholding Worksheet for Employers (form landing page listing the 2026 and 2027 worksheets)",
      publisher: "Colorado Department of Revenue",
      url: "https://tax.colorado.gov/DR1098",
      revision: "page as published on 2026-11-29",
      retrievedOn: "2026-11-29",
      pages: "web page",
    },
    {
      title: "2026 Colorado Employee Withholding Certificate (form DR 0004)",
      publisher: "Colorado Department of Revenue",
      url: "https://tax.colorado.gov/sites/tax/files/documents/DR_0004_2026.pdf",
      revision: "DR 0004 (10/29/25)",
      retrievedOn: "2026-11-29",
      pages: "certificate Lines 2-3, Table 1 (standard allowance), Worksheets 1-2",
    },
    {
      title: "Colorado Wage Withholding Tax Guide",
      publisher: "Colorado Department of Revenue",
      url: "https://tax.colorado.gov/sites/tax/files/documents/Wage_Withholding_Tax_Guide_Jan_2026.pdf",
      revision: "Revised January 2026",
      retrievedOn: "2026-11-29",
      pages: "Parts 1-3 (DR 1098 prescribes the calculation method; no rounding rule)",
    },
  ],
  params: {
    worksheet: "DR 1098 (10/21/25), 2026 worksheet",
    // Line 2a when the employee did not submit form DR 0004 or left its Line 2
    // blank: "$11,000 if married filing jointly or qualifying surviving spouse;
    // or $5,500 otherwise" (federal Form W-4 Step 1(c) filing status).
    defaultAnnualAllowance: {
      single: 5500,
      marriedJoint: 11000,
      marriedSeparate: 5500,
      headOfHousehold: 5500,
    },
    // Line 2c: "Multiply line 2b by 4.40% (0.044)".
    withholdingTable: [{ over: 0, base: 0, rate: 0.044 }],
    // The 2026 worksheet has no Tax Credit Allowance line (added in 2027).
    taxCreditAllowanceLine: false,
  },
};
