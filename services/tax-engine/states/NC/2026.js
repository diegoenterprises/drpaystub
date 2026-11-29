"use strict";

// North Carolina income tax withholding, wages paid in 2026.
// See docs/certification/states/NC.md for page references and open points.

// Form NC-4 EZ (Web 10-25) page 2: allowances for the N.C. child deduction
// amount. Columns are 1..10 children under age 17. Rows run from the lowest
// income range to the highest; each row equals floor(children x child
// deduction / $2,500) for the statutory child deduction of that income range
// (G.S. 105-153.5(a1): $3,000, $2,500, $2,000, $1,500, $1,000, $500, $0).
const CHILD_ALLOWANCE_ROWS = [
  [1, 2, 3, 4, 6, 7, 8, 9, 10, 12], // child deduction $3,000
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], //                  $2,500
  [0, 1, 2, 3, 4, 4, 5, 6, 7, 8], //                   $2,000
  [0, 1, 1, 2, 3, 3, 4, 4, 5, 6], //                   $1,500
  [0, 0, 1, 1, 2, 2, 2, 3, 3, 4], //                   $1,000
  [0, 0, 0, 0, 1, 1, 1, 1, 1, 2], //                   $500
  [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], //                   $0
];

function childRows(upperBounds) {
  return upperBounds.map((upTo, index) => ({ upTo, allowances: CHILD_ALLOWANCE_ROWS[index].slice() }));
}

module.exports = {
  stateCode: "NC",
  stateName: "NORTH CAROLINA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  // Reviewer flags (details in docs/certification/states/NC.md).
  notes: [
    "NC-30 pages 16-19 (printed Percentage Method tables, rounding sentence) and the wage bracket tables could not be read; the formula uses NC-30's Annualized Wages Method with parameters read from NC-30 pp. 3-12, Form NC-4 EZ and the General Statutes, cross-checked with the USDA NFC bulletin.",
    "Do not reuse this pack for wages paid in 2027: the statutory trigger for a 3.49% tax rate in 2027 is met on the State Controller's figures and NCDOR has not yet published the 2027 NC-30.",
  ],
  sources: [
    {
      title: "NC-30 2026 Income Tax Withholding Tables and Instructions for Employers",
      publisher: "North Carolina Department of Revenue",
      url: "https://www.ncdor.gov/income-tax-withholding-tables-and-instructions-employers/open",
      revision: "NC-30, 2026 edition (footer 11-25)",
      retrievedOn: "2026-11-29",
      pages:
        'cover "New for 2026" (tax rate 3.99%); sec. 1 p. 3 (methods); sec. 12 p. 10 (flat 4.09% supplemental); ' +
        "sec. 13 pp. 10-12 (NC-4 forms, single standard deduction $12,750, $12,750 x 4.09%, $2,500 per allowance). " +
        "Pages 16-19 (formula tables) and the wage bracket tables could not be read in this session.",
    },
    {
      title: "Form NC-4 EZ Employee's Withholding Allowance Certificate",
      publisher: "North Carolina Department of Revenue",
      url: "https://www.ncdor.gov/employees-withholding-allowance-certificate/open",
      revision: "NC-4 EZ Web 10-25",
      retrievedOn: "2026-11-29",
      pages: "p. 1 filing status boxes and line 1; p. 2 child deduction allowance tables",
    },
    {
      title: "G.S. 105-153.7 Individual income tax imposed (rates and rate reduction triggers)",
      publisher: "North Carolina General Assembly",
      url: "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_105/GS_105-153.7.html",
      revision: "as amended through S.L. 2023-134, s. 42.1(a)",
      retrievedOn: "2026-11-29",
      pages: "subsection (a): 3.99% for taxable years after 2025; subsection (a1): trigger table",
    },
    {
      title: "G.S. 105-153.5 Modifications to adjusted gross income (standard deduction, child deduction)",
      publisher: "North Carolina General Assembly",
      url: "https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_105/GS_105-153.5.html",
      revision: "as amended through S.L. 2026-31",
      retrievedOn: "2026-11-29",
      pages: "subsection (a)(1) standard deduction; subsection (a1) child deduction amounts",
    },
    {
      title: "North Carolina Income Tax Withholding (tax formula bulletin NFC-26-1767633224) - cross-check",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1767633224.htm",
      revision: "published 2026-06-02, effective pay period 09, 2026",
      retrievedOn: "2026-11-29",
      pages: "formula steps 4-8 (annualize, standard deduction, $2,500 allowances, 4.09%, round to nearest dollar)",
    },
    {
      title: "Tax Rate Schedules (individual income tax rates by year)",
      publisher: "North Carolina Department of Revenue",
      url: "https://www.ncdor.gov/taxes-forms/tax-rate-schedules",
      revision: "web page, undated",
      retrievedOn: "2026-11-29",
      pages: "taxable years after 2025: 3.99%",
    },
  ],
  params: {
    // Individual income tax rate for 2026 (NC-30 cover; G.S. 105-153.7(a)). Informational.
    individualIncomeTaxRate: 0.0399,
    // Rate used by the withholding methods (NC-30 sec. 12 and sec. 13: 4.09%).
    withholdingRate: 0.0409,
    // N.C. standard deduction built into the withholding methods. Married uses
    // the same amount as single (half of the $25,500 joint deduction).
    standardDeduction: {
      single: 12750,
      married: 12750,
      headOfHousehold: 19125,
    },
    // Value of one NC-4 withholding allowance.
    allowanceValue: 2500,
    // NC-4 EZ page 2. `upTo` is the top of the printed income range (inclusive);
    // null is the open-ended last range.
    childAllowanceTable: {
      maxChildren: 10,
      single: childRows([20000, 30000, 40000, 50000, 60000, 70000, null]),
      married: childRows([40000, 60000, 80000, 100000, 120000, 140000, null]),
      headOfHousehold: childRows([30000, 45000, 60000, 75000, 90000, 105000, null]),
    },
  },
};
