"use strict";

// Colorado wage withholding for wages paid in 2027.
// Every number below was read from the Department of Revenue's
// "2027 Colorado Withholding Worksheet for Employers", form DR 1098 (11/17/26),
// the worksheet linked as "Form DR 1098 for 2027" on tax.colorado.gov/DR1098.
// It replaces the single 4.40% rate with a six-row Withholding Table, adds an
// $8,500 head-of-household allowance and a Tax Credit Allowance line.

module.exports = {
  stateCode: "CO",
  stateName: "COLORADO",
  taxYear: 2027,
  effectiveFrom: "2027-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "2027 Colorado Withholding Worksheet for Employers (form DR 1098)",
      publisher: "Colorado Department of Revenue",
      url: "https://tax.colorado.gov/sites/default/files/2026-11/DR_1098_2027.pdf",
      revision: "DR 1098 (11/17/26)",
      retrievedOn: "2026-11-29",
      pages: "p. 1 (rules 1-5, worksheet lines 1a-3e, Withholding Table Columns A-E, lines 2a-2d, Pay Period Table)",
    },
    {
      title: "DR 1098 - Colorado Withholding Worksheet for Employers (form landing page listing the 2026 and 2027 worksheets)",
      publisher: "Colorado Department of Revenue",
      url: "https://tax.colorado.gov/DR1098",
      revision: "page as published on 2026-11-29",
      retrievedOn: "2026-11-29",
      pages: "web page",
    },
  ],
  params: {
    worksheet: "DR 1098 (11/17/26), 2027 worksheet",
    // Line 1d when the employee did not submit form DR 0004 or left its Line 2
    // blank: "$11,000 if married filing jointly or qualifying surviving spouse;
    // $5,500 if single or married filing separately; or $8,500 if head of household".
    defaultAnnualAllowance: {
      single: 5500,
      marriedJoint: 11000,
      marriedSeparate: 5500,
      headOfHousehold: 8500,
    },
    // Withholding Table. `over` is Column B ("Taxable Wages are at least"),
    // `notMoreThan` is Column C, `base` is Column D ("Lower Bracket Withholding")
    // and `rate` is Column E ("Marginal Rate"). Line 2b subtracts Column B from
    // line 1e, so the excess is measured from $25,001, $100,001 and so on,
    // exactly as the worksheet prints it.
    withholdingTable: [
      { bracket: 1, over: 0, notMoreThan: 25000, base: 0, rate: 0.037 },
      { bracket: 2, over: 25001, notMoreThan: 100000, base: 925, rate: 0.042 },
      { bracket: 3, over: 100001, notMoreThan: 500000, base: 4075, rate: 0.044 },
      { bracket: 4, over: 500001, notMoreThan: 750000, base: 21675, rate: 0.074 },
      { bracket: 5, over: 750001, notMoreThan: 1000000, base: 40175, rate: 0.079 },
      { bracket: 6, over: 1000001, notMoreThan: null, base: 59925, rate: 0.084 },
    ],
    // Line 3a: "Tax Credit Allowance, only from 2027 DR 0004 Line 3".
    taxCreditAllowanceLine: true,
  },
};
