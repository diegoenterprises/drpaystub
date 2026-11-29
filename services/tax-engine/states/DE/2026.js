"use strict";

// Delaware withholding rule pack for wages paid in 2026.
//
// Every number below was read on 2026-11-29 from the Division of Revenue's
// "Withholding of Delaware Income Tax, Regulations, Employer's Duties, and Withholding
// Tables" (web edition published 2026-01-09), Section 17 "Computing Withholding Taxes".
// Its Tax Computation Table is labelled "Effective January 1, 2025" and its Section 24
// wage-bracket tables "Effective January 1, 2025 (No changes from January 1, 2014)".
// The same numbers are in the Delaware Code as it stands today: 30 Del. C. 1102(a)(14)
// (rates for taxable years beginning after December 31, 2013), 1108 (standard
// deduction) and 1110 (personal credits). The Division did not revise the formula or
// tables during 2026, so one pack covers the whole year.

module.exports = {
  stateCode: "DE",
  stateName: "DELAWARE",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title:
        "Withholding of Delaware Income Tax, Regulations, Employer's Duties, and Withholding Tables (Employer's Guide)",
      publisher: "Delaware Division of Revenue",
      url: "https://revenue.delaware.gov/employers-guide-withholding-regulations-employers-duties/",
      revision:
        "Web edition published 2026-01-09; Tax Computation Table \"Effective January 1, 2025\" (no changes from January 1, 2014)",
      retrievedOn: "2026-11-29",
      pages:
        "Section 17 (Computing Withholding Taxes: steps, table, three worked examples); Section 15 (certificates); Section 24 (withholding tables)",
    },
    {
      title: "Withholding table, daily payroll period (Section 24)",
      publisher: "Delaware Division of Revenue",
      url: "https://revenuefiles.delaware.gov/docs/daily16.pdf",
      revision: "Effective January 1, 2025 (no changes from January 1, 2014)",
      retrievedOn: "2026-11-29",
      pages: "All (withholding credits 0-8), used for test spot values",
    },
    {
      title: "Withholding table, weekly payroll period (Section 24)",
      publisher: "Delaware Division of Revenue",
      url: "https://revenuefiles.delaware.gov/docs/weekly16.pdf",
      revision: "Effective January 1, 2025 (no changes from January 1, 2014)",
      retrievedOn: "2026-11-29",
      pages: "All (withholding credits 0-8), used for test spot values",
    },
    {
      title:
        "Form DE-W4, Delaware Employee's Withholding Allowance Certificate, with Resident (DE-W4R) and Non-Resident (DE-W4NR) worksheets",
      publisher: "Delaware Division of Revenue",
      url: "https://revenuefiles.delaware.gov/2021/DE-W4.pdf",
      revision: "Revision 20220304",
      retrievedOn: "2026-11-29",
      pages: "Certificate lines 3-5; DE-W4R worksheet lines A-G",
    },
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
      title: "TAXES 20-29, Delaware State Income Tax Withholding (cross-check only)",
      publisher: "USDA National Finance Center",
      url: "https://nfc.usda.gov/Publications/HR_Payroll/Taxes/Bulletins/2020/TAXES-20-29.htm",
      revision: "Published November 17, 2020, effective Pay Period 21, 2020",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
  ],
  params: {
    // Section 17 step 1: "Multiply the daily gross by 300, weekly gross by 52, monthly
    // gross by 12, semi-monthly gross by 24 and bi-weekly by 26." Only the daily factor
    // differs from the number of pay periods supplied (260).
    annualizationFactors: { 260: 300 },
    // Pay periods (per year) that Section 17 names.
    listedPayPeriods: [260, 52, 26, 24, 12],
    // Standard deduction used in Section 17 step 2 (30 Del. C. 1108).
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
    // Personal credit per exemption / allowance (Section 17 step 5; 30 Del. C. 1110).
    personalCredit: 110,
    // Tax Computation Table (Section 17 step 4). Rows read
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
