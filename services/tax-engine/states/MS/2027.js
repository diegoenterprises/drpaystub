"use strict";

// Mississippi withholding rule pack for wages paid in 2027.
//
// Basis: STATUTE, not a Department table. Miss. Code Ann. Section 27-7-5(1)(b)(ii), as amended by
// House Bill 1 of the 2025 Regular Session (Laws 2025, ch. 435), sets the rate on taxable income
// in excess of $10,000 at 3.75% for calendar year 2027 (4% for 2026, 3.5% for 2028, 3.25% for
// 2029, 3% for 2030 and after). The Department's own summary of HB 1 states the same 2027 rate,
// and its 2026 legislation summary lists no bill changing the rate, the exemptions or the
// standard deduction.
//
// On 2026-11-29 the Department had NOT yet posted "Computer Payroll Accounting - For Periods In
// 2027" or 2027 wage-bracket tables. Every other number below is the unchanged statutory
// exemption / standard deduction amount used by the 2026 computer formula. Re-verify against the
// Department's 2027 flowchart when it is posted.
module.exports = {
  stateCode: "MS",
  stateName: "MISSISSIPPI",
  taxYear: 2027,
  effectiveFrom: "2027-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "House Bill 1, 2025 Regular Session (Laws 2025, ch. 435), amending Miss. Code Ann. Section 27-7-5: 3.75% for calendar year 2027 on taxable income over $10,000",
      publisher: "Mississippi Legislature",
      url: "https://billstatus.ls.state.ms.us/documents/2025/html/HB/0001-0099/HB0001SG.htm",
      revision: "Approved by the Governor March 27, 2025",
      retrievedOn: "2026-11-29",
      pages: "Section 1 (Section 27-7-5(1)(b)(ii))",
    },
    {
      title: "2025 Legislation - HB 1 summary (income tax rate 3.75% for calendar year 2027)",
      publisher: "Mississippi Department of Revenue",
      url: "https://www.dor.ms.gov/forms-resources/laws-regulations/2025-legislation",
      revision: "2025 session summary",
      retrievedOn: "2026-11-29",
      pages: "HB 1",
    },
    {
      title: "2026 Legislation - income tax bills (no change to the rate, exemptions or standard deduction)",
      publisher: "Mississippi Department of Revenue",
      url: "https://www.dor.ms.gov/forms-resources/laws-regulations/2026-legislation",
      revision: "2026 session summary",
      retrievedOn: "2026-11-29",
      pages: "Income Tax",
    },
    {
      title: "Computer Payroll Accounting - For Periods In 2026 (formula structure carried into 2027; the 2027 edition was not yet posted)",
      publisher: "Mississippi Department of Revenue",
      url: "https://www.dor.ms.gov/sites/default/files/business/Computer%20Payroll%20Flowchart%20-%20updated%208-13-25.pdf",
      revision: "Revised 8/13/25",
      retrievedOn: "2026-11-29",
      pages: "pp. 1-2",
    },
    {
      title: "Form 89-350-25-8-1-000, Mississippi Employee's Withholding Exemption Certificate (exemption amounts)",
      publisher: "Mississippi Department of Revenue",
      url: "https://www.dor.ms.gov/sites/default/files/tax-forms/business/89350258.pdf",
      revision: "Rev. 10/25",
      retrievedOn: "2026-11-29",
      pages: "Lines 1-5",
    },
  ],
  params: {
    // Section 27-7-5(1)(b)(ii): "for calendar year 2027 ... three and three-quarters percent (3.75%)"
    // of taxable income in excess of $10,000.
    rate: 0.0375,
    taxFreeTaxableIncome: 10000,
    // Unchanged from the 2026 computer formula: M 4,600; H 3,400; S 2,300; B 2,300.
    standardDeductionByCode: { S: 2300, M: 4600, B: 2300, H: 3400 },
    // Unchanged Form 89-350 exemption amounts (Lines 1-5).
    exemptions: {
      single: 6000,
      married: 12000,
      marriedBothEmployedDefaultShare: 6000,
      headOfFamily: 9500,
      dependent: 1500,
      age65OrBlind: 1500,
    },
    defaultCodeByFilingStatus: {
      single: "S",
      marriedJoint: "M",
      marriedSeparate: "B",
      headOfHousehold: "H",
    },
  },
};
