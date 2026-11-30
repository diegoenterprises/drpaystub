"use strict";

// Delaware withholding rule pack for wages paid in 2027.
//
// Basis (read on 2026-11-29): the Division of Revenue has not issued a table or formula
// labelled 2027. Every number in the Section 17 withholding formula is fixed by the
// Delaware Code with no end date, and the Code as published today contains no later
// schedule:
//   * 30 Del. C. 1102(a)(14): rate schedule for taxable years beginning after
//     December 31, 2013 (latest paragraph; last amended by 79 Del. Laws, c. 10).
//   * 30 Del. C. 1108: standard deduction $3,250 (individual, and each spouse filing
//     separately) and $6,500 (joint return), taxable periods beginning after
//     December 31, 1999.
//   * 30 Del. C. 1110: personal credit $110 per personal exemption, tax years beginning
//     after December 31, 1995.
// House Bill 13 of the 153rd General Assembly and its two substitutes, which would have
// changed the brackets for taxable years beginning after December 31, 2025, were not
// enacted (HS 2 for HB 13 stayed in the House Revenue & Finance Committee).
//
// The method (annualization factors, order of steps) is Section 17 of the Division's
// withholding regulations, which carries no year. Re-check the Division's Employer's
// Guide page in January 2027: it is where a new "Effective January 1, 2027" label or a
// revised table would appear.

module.exports = {
  stateCode: "DE",
  stateName: "DELAWARE",
  taxYear: 2027,
  effectiveFrom: "2027-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Delaware Code Title 30, Chapter 11, Subchapter I, section 1102 (imposition and rate of tax)",
      publisher: "State of Delaware (Delaware Code Online)",
      url: "https://delcode.delaware.gov/title30/c011/sc01/index.html",
      revision:
        "Section 1102(a)(14), taxable years beginning after December 31, 2013 (79 Del. Laws, c. 10); no later schedule. Online Code includes all acts enacted as of October 01, 2026, up to and including 85 Del. Laws, c. 550",
      retrievedOn: "2026-11-29",
      pages: "Section 1102(a)(14)",
    },
    {
      title:
        "Delaware Code Title 30, Chapter 11, Subchapter II, sections 1108 (standard deduction) and 1110 (personal credits)",
      publisher: "State of Delaware (Delaware Code Online)",
      url: "https://delcode.delaware.gov/title30/c011/sc02/index.html",
      revision:
        "Sections 1108 and 1110 as last amended by 72 Del. Laws. Online Code includes all acts enacted as of October 01, 2026, up to and including 85 Del. Laws, c. 550",
      retrievedOn: "2026-11-29",
      pages: "Sections 1108, 1110",
    },
    {
      title:
        "Withholding of Delaware Income Tax, Regulations, Employer's Duties, and Withholding Tables (Employer's Guide) - method",
      publisher: "Delaware Division of Revenue",
      url: "https://revenue.delaware.gov/employers-guide-withholding-regulations-employers-duties/",
      revision:
        "Web edition published 2026-01-09; Tax Computation Table \"Effective January 1, 2025\" (no changes from January 1, 2014)",
      retrievedOn: "2026-11-29",
      pages: "Section 17 (Computing Withholding Taxes)",
    },
    {
      title: "House Substitute 2 for House Bill 13, 153rd General Assembly (personal income tax brackets; not enacted)",
      publisher: "Delaware General Assembly",
      url: "https://legis.delaware.gov/BillDetail/142529",
      revision: "Status: House Revenue & Finance, 6/17/25",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
  ],
  // Same statutory numbers and the same Section 17 method as the 2026 pack.
  params: {
    // Section 17 step 1: "Multiply the daily gross by 300, weekly gross by 52, monthly
    // gross by 12, semi-monthly gross by 24 and bi-weekly by 26." Only the daily factor
    // differs from the number of pay periods supplied (260).
    annualizationFactors: { 260: 300 },
    // Pay periods (per year) that Section 17 names.
    listedPayPeriods: [260, 52, 26, 24, 12],
    // Standard deduction (30 Del. C. 1108).
    standardDeduction: {
      single: 3250,
      marriedJoint: 6500,
      marriedSeparate: 3250,
    },
    // Form DE-W4 has Single and Married boxes only; an unmarried head of household
    // is withheld as Single.
    withholdingStatusByFilingStatus: {
      single: "single",
      marriedJoint: "marriedJoint",
      marriedSeparate: "marriedSeparate",
      headOfHousehold: "single",
    },
    // Personal credit per exemption / allowance (30 Del. C. 1110).
    personalCredit: 110,
    // 30 Del. C. 1102(a)(14) as a cumulative table. Rows read
    // "over `over`: `base` + `rate` of the excess over `over`".
    taxTable: [
      { over: 0, base: 0, rate: 0 },
      { over: 2000, base: 0, rate: 0.022 },
      { over: 5000, base: 66, rate: 0.039 },
      { over: 10000, base: 261, rate: 0.048 },
      { over: 20000, base: 741, rate: 0.052 },
      { over: 25000, base: 1001, rate: 0.0555 },
      { over: 60000, base: 2943.5, rate: 0.066 },
    ],
  },
};
