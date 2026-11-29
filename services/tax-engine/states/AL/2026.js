"use strict";

// Alabama withholding rule pack for wages paid in 2026.
//
// One pack covers the whole year. The Department's booklet in force is the edition "REVISED
// January 2026"; it is the only withholding-tables booklet on the Department's forms page and
// its formula carries the same numbers as the USDA NFC Alabama formula in force since 2022.
//
// Overtime: the exemption of overtime pay from Alabama income tax and withholding ended
// June 30, 2025. The overtime premium deduction of Act 2026-604 (tax years 2026-2028) is claimed
// on the employee's return and does not change wages or withholding.
module.exports = {
  stateCode: "AL",
  stateName: "ALABAMA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Withholding Tax Tables and Instructions for Employers and Withholding Agents",
      publisher: "Alabama Department of Revenue",
      url: "https://www.revenue.alabama.gov/wp-content/uploads/2026/01/whbooklet_0126.pdf",
      revision: "Revised January 2026",
      retrievedOn: "2026-11-29",
      pages: "Formula For Computing Alabama Withholding Tax and worked example (pp. 7-8); Schedule of Standard Deduction Amounts and weekly table (p. 9 onward)",
    },
    {
      title: "Form A4, Employee's Withholding Tax Exemption Certificate",
      publisher: "Alabama Department of Revenue",
      url: "https://revenue.alabama.gov/wp-content/uploads/2025/04/A4_0425.pdf",
      revision: "Rev. 4/2025",
      retrievedOn: "2026-11-29",
      pages: "Lines 1-6",
    },
    {
      title: "Income Tax Withholding (rates: 2%, 4%, 5%; married 2% on first $1,000, 4% on next $5,000, 5% over $6,000)",
      publisher: "Alabama Department of Revenue",
      url: "https://www.revenue.alabama.gov/tax-types/income-tax-withholding/",
      revision: "Page updated August 10, 2023",
      retrievedOn: "2026-11-29",
      pages: "Rate",
    },
    {
      title: "NOTICE Overtime Exemption Ends June 30, 2025",
      publisher: "Alabama Department of Revenue",
      url: "https://www.revenue.alabama.gov/notice-overtime-exemption-ends-june-30-2025/",
      revision: "Posted June 4, 2025",
      retrievedOn: "2026-11-29",
      pages: "Notice",
    },
    {
      title: "Overtime Premium Deduction (Act 2026-604)",
      publisher: "Alabama Department of Revenue",
      url: "https://www.revenue.alabama.gov/individual-corporate/overtime-premium-deduction-act-2026-604/",
      revision: "Page updated May 13, 2026",
      retrievedOn: "2026-11-29",
      pages: "Deduction overview; W-2 reporting",
    },
    {
      title: "Alabama State Income Tax Withholding (NFC-22-1666037747) - cross-check only",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2022/1666037747.htm",
      revision: "Published October 17, 2022 (effective Pay Period 20, 2022); the current NFC Alabama formula",
      retrievedOn: "2026-11-29",
      pages: "Steps 4-8",
    },
  ],
  params: {
    // Line 2A. "GI of $X or less deduct $maximum"; "deduct $maximum less $reduction for each
    // $increment increment or part thereof of GI above $X"; "GI of $Y or more deduct $minimum".
    standardDeduction: {
      0: { maximum: 3000, maximumUpTo: 25999, reductionPerIncrement: 25, increment: 500, minimum: 2500, minimumFrom: 35500 },
      S: { maximum: 3000, maximumUpTo: 25999, reductionPerIncrement: 25, increment: 500, minimum: 2500, minimumFrom: 35500 },
      MS: { maximum: 4250, maximumUpTo: 12999, reductionPerIncrement: 88, increment: 250, minimum: 2500, minimumFrom: 17750 },
      M: { maximum: 8500, maximumUpTo: 25999, reductionPerIncrement: 175, increment: 500, minimum: 5000, minimumFrom: 35500 },
      H: { maximum: 5200, maximumUpTo: 25999, reductionPerIncrement: 135, increment: 500, minimum: 2500, minimumFrom: 35500 },
    },
    // Line 2C. 'None if employee claims "0"'; '$1,500 if employee claims "S" or "MS"';
    // '$3,000 if employee claims "M" or "H"'.
    personalExemption: { 0: 0, S: 1500, MS: 1500, M: 3000, H: 3000 },
    // Line 2D. "$1,000 if gross income less than or equal to $50,000"; "$500 if gross income
    // greater than $50,000 but less than or equal to $100,000"; "$300 if gross income greater
    // than $100,000".
    dependentExemption: [
      { upTo: 50000, amount: 1000 },
      { upTo: 100000, amount: 500 },
      { upTo: null, amount: 300 },
    ],
    // Line 5.
    rateSchedules: {
      // Status 0, S, H or MS: 2% on first $500, 4% on next $2,500, 5% over $3,000.
      singleHeadOfFamilyOrSeparate: [
        { upTo: 500, rate: 0.02 },
        { upTo: 3000, rate: 0.04 },
        { upTo: null, rate: 0.05 },
      ],
      // Status M: 2% on first $1,000, 4% on next $5,000, 5% over $6,000.
      married: [
        { upTo: 1000, rate: 0.02 },
        { upTo: 6000, rate: 0.04 },
        { upTo: null, rate: 0.05 },
      ],
    },
    rateScheduleByStatus: {
      0: "singleHeadOfFamilyOrSeparate",
      S: "singleHeadOfFamilyOrSeparate",
      MS: "singleHeadOfFamilyOrSeparate",
      H: "singleHeadOfFamilyOrSeparate",
      M: "married",
    },
    // "When computing withholding tax using the formula, the tax amount may be rounded to the
    // nearest dollar." Rounding to the dollar is optional; the booklet's own example keeps cents
    // ($29.59), so the per-period amount is kept to the cent.
    roundPerPeriodTaxToWholeDollars: false,
    defaultStatusByFilingStatus: {
      single: "S",
      marriedJoint: "M",
      marriedSeparate: "MS",
      headOfHousehold: "H",
    },
  },
};
