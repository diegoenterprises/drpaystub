"use strict";

// Mississippi withholding rule pack for wages paid in 2026.
// One pack covers the whole year: the 4.0% rate and the January 1, 2026 tables were not revised
// during 2026.
module.exports = {
  stateCode: "MS",
  stateName: "MISSISSIPPI",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Computer Payroll Accounting - For Periods In 2026 (withholding computer formula and flowchart)",
      publisher: "Mississippi Department of Revenue",
      url: "https://www.dor.ms.gov/sites/default/files/business/Computer%20Payroll%20Flowchart%20-%20updated%208-13-25.pdf",
      revision: "Revised 8/13/25",
      retrievedOn: "2026-11-29",
      pages: "p. 1 (definitions, steps 1-5), p. 2 (flowchart)",
    },
    {
      title: "Pub 89-700-25-1, Withholding Income Tax Tables and Employer Instructions",
      publisher: "Mississippi Department of Revenue, Income Tax Bureau",
      url: "https://www.dor.ms.gov/sites/default/files/tax-forms/business/89700251revised1.13.2026.pdf",
      revision: "Rev. 07/25 (file revised 1/13/2026); tables effective January 1, 2026",
      retrievedOn: "2026-11-29",
      pages: "Exemptions and Deductions Schedule; tax rate schedule (Tax Year 2026); sections 12, 13 and 17",
    },
    {
      title: "Withholding tax tables effective January 1, 2026 - Weekly (Tables A-D)",
      publisher: "Mississippi Department of Revenue",
      url: "https://www.dor.ms.gov/sites/default/files/business/Weekly2026.pdf",
      revision: "Effective January 1, 2026",
      retrievedOn: "2026-11-29",
      pages: "Tables A, B, C",
    },
    {
      title: "Withholding tax tables effective January 1, 2026 - Bi-weekly (Tables A-D)",
      publisher: "Mississippi Department of Revenue",
      url: "https://www.dor.ms.gov/sites/default/files/business/Bi-weekly2026.pdf",
      revision: "Effective January 1, 2026",
      retrievedOn: "2026-11-29",
      pages: "Tables A, B, C",
    },
    {
      title: "Withholding tax tables effective January 1, 2026 - Monthly (Tables A-D)",
      publisher: "Mississippi Department of Revenue",
      url: "https://www.dor.ms.gov/sites/default/files/business/Monthly2026.pdf",
      revision: "Effective January 1, 2026",
      retrievedOn: "2026-11-29",
      pages: "Tables A, B, C (last rows)",
    },
    {
      title: "Form 89-350-25-8-1-000, Mississippi Employee's Withholding Exemption Certificate",
      publisher: "Mississippi Department of Revenue",
      url: "https://www.dor.ms.gov/sites/default/files/tax-forms/business/89350258.pdf",
      revision: "Rev. 10/25",
      retrievedOn: "2026-11-29",
      pages: "Lines 1-8 and instructions",
    },
    {
      title: "House Bill 1, 2025 Regular Session (Laws 2025, ch. 435), amending Miss. Code Ann. Section 27-7-5: 4% for calendar year 2026 on taxable income over $10,000",
      publisher: "Mississippi Legislature",
      url: "https://billstatus.ls.state.ms.us/documents/2025/html/HB/0001-0099/HB0001SG.htm",
      revision: "Approved by the Governor March 27, 2025",
      retrievedOn: "2026-11-29",
      pages: "Section 1 (Section 27-7-5(1)(b))",
    },
    {
      title: "Mississippi State Income Tax Withholding (NFC-26-1768327516) - cross-check only",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1768327516.htm",
      revision: "Published June 9, 2026 (effective Pay Period 09, 2026)",
      retrievedOn: "2026-11-29",
      pages: "Tax formula steps 5-8",
    },
  ],
  params: {
    // "If TI is greater than $10,000, then TAX is 4.0% of TI in excess of $10,000".
    rate: 0.04,
    taxFreeTaxableIncome: 10000,
    // STDED by marital status code (flowchart): M 4,600; H 3,400; S 2,300; B 2,300
    // (Pub 89-700 section 17: "$2,300.00 for married individuals (both spouses employed)").
    standardDeductionByCode: { S: 2300, M: 4600, B: 2300, H: 3400 },
    // Form 89-350 exemption amounts (Lines 1-5).
    exemptions: {
      single: 6000,
      married: 12000,
      // Line 2(b): the $12,000 may be divided between the spouses in multiples of $500;
      // one-half is assumed when the wizard says married filing separately.
      marriedBothEmployedDefaultShare: 6000,
      headOfFamily: 9500, // $8,000 + $1,500 for the dependent required for the status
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
