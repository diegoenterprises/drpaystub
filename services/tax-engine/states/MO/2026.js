"use strict";

// Missouri withholding rule pack for wages PAID in 2026.
//
// Every number below was read on 2026-11-29 from the Missouri Department of
// Revenue "2026 Missouri Withholding Tax Formula" (revision date 11/21/2025 on
// the Department's forms index) and re-read in the Employer's Tax Guide,
// Form 4282 (Revised 03-2026), which reprints the same formula. The USDA
// National Finance Center bulletin for Missouri (published 2026-05-14) was used
// as a second source for the cumulative "plus" amounts of the rate table.
//
// The Department did not change the formula during 2026 (the March 2026
// revision of Form 4282 carries the same standard deductions, brackets and
// 4.7% top rate as the November 2025 formula), so there is one pack.

module.exports = {
  stateCode: "MO",
  stateName: "MISSOURI",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "2026 Missouri Withholding Tax Formula",
      publisher: "Missouri Department of Revenue",
      url: "https://dor.mo.gov/forms/Withholding%20Formula_2026.pdf",
      revision: "11/21/2025",
      retrievedOn: "2026-11-29",
      pages: "2 pages (printed as pp. 12-13 of Form 4282): steps, standard deductions, rate table, rounding rule, worked example",
    },
    {
      title: "Employer's Tax Guide (Form 4282), including Form MO W-4 (Revised 12-2025)",
      publisher: "Missouri Department of Revenue",
      url: "https://dor.mo.gov/forms/4282_2026.pdf",
      revision: "Revised 03-2026 (forms index date 3/20/2026)",
      retrievedOn: "2026-11-29",
      pages: "pp. 12-13 (2026 Missouri Withholding Tax Formula); Form MO W-4 line 1 filing statuses; rounding rule",
    },
    {
      title: "2026 Missouri Income Tax Withholding Table - Monthly",
      publisher: "Missouri Department of Revenue",
      url: "https://dor.mo.gov/forms/Withholding%20Table%20-%20Monthly_2026.pdf",
      revision: "Updated 11/01/2025 (forms index date 11/21/2025)",
      retrievedOn: "2026-11-29",
      pages: "wage-bracket rows used as test vectors",
    },
    {
      title: "Missouri State Income Tax Withholding (NFC-26-1773783048), cross-check only",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1773783048.htm",
      revision: "Published 2026-05-14, effective pay period 08, 2026",
      retrievedOn: "2026-11-29",
      pages: "Withholding formula steps 5-8 and tax withholding table",
    },
  ],
  params: {
    // Annual standard deduction by Form MO W-4 line 1 filing status.
    // "Married and Spouse Does Not Work" is the MO W-4 box
    // "Married (Spouse does not work)"; it is not a separate filing status.
    standardDeduction: {
      single: 16100,
      marriedSpouseWorks: 16100,
      marriedFilingSeparate: 16100,
      marriedSpouseDoesNotWork: 32200,
      headOfHousehold: 24150,
    },
    // Annual payroll column of the 2026 rate table, in "of excess over" form.
    // Brackets are $1,348 wide. The base amounts are the Department's own
    // whole-dollar bracket amounts from its worked example
    // (27 + 34 + 40 + 47 + 54 + 61 = 263), which the NFC table shows cumulatively.
    annualTaxTable: [
      { over: 0, base: 0, rate: 0 },
      { over: 1348, base: 0, rate: 0.02 },
      { over: 2696, base: 27, rate: 0.025 },
      { over: 4044, base: 61, rate: 0.03 },
      { over: 5392, base: 101, rate: 0.035 },
      { over: 6740, base: 148, rate: 0.04 },
      { over: 8088, base: 202, rate: 0.045 },
      { over: 9436, base: 263, rate: 0.047 },
    ],
    // "You must round the amounts that you withhold from your employees to the
    // nearest whole dollar."
    rounding: "nearest-dollar",
    // Informational (not used by the aggregate method): optional flat rate the
    // guide allows on supplemental wages paid separately from regular wages.
    supplementalFlatRate: 0.047,
  },
};
