"use strict";

// Louisiana withholding rule pack for wages paid in 2026.
//
// One pack covers the whole year: the amounts took effect January 1, 2026 by Emergency Rule
// (Louisiana Register January 2026, 2601#014) and the permanent Rule published May 20, 2026
// (LR 52:749-758) carries the same formulas and tables. Nothing changed mid-year.
module.exports = {
  stateCode: "LA",
  stateName: "LOUISIANA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Form R-1306 (1/26), Louisiana Withholding Tables and Formulas - Effective on or after January 1, 2026",
      publisher: "Louisiana Department of Revenue",
      url: "https://dam.ldr.la.gov/taxforms/1306-1-26.pdf",
      revision: "Rev. 1/26",
      retrievedOn: "2026-11-29",
      pages: "p. 2 (Withholding Formulas, Examples 1-2); Daily, Weekly, Biweekly, Semi-Monthly, Monthly and Annual tables",
    },
    {
      title: "RULE - Income Tax Withholding Tables (LAC 61:I.1501)",
      publisher: "Louisiana Department of Revenue, Tax Policy and Planning Division (Louisiana Register Vol. 52, No. 5, May 20, 2026)",
      url: "https://dam.ldr.la.gov/lawspolicies/Witholding%20Tables.pdf",
      revision: "LR 52:749-758 (May 20, 2026)",
      retrievedOn: "2026-11-29",
      pages: "pp. 749-758",
    },
    {
      title: "Declaration of Emergency - Income Tax Withholding Tables (LAC 61:I.1501), effective January 1, 2026",
      publisher: "Louisiana Department of Revenue, Tax Policy and Planning Division (Louisiana Register, January 2026, 2601#014)",
      url: "https://www.doa.la.gov/media/0uafjmat/2601emr014.pdf",
      revision: "Emergency Rule 2601#014",
      retrievedOn: "2026-11-29",
      pages: "Section 1501.D.1 formulas and tables",
    },
    {
      title: "Revenue Information Bulletin No. 26-005, Withholding Tax: Notice Concerning Updated Withholding Tables, Effective January 2026",
      publisher: "Louisiana Department of Revenue",
      url: "https://dam.ldr.la.gov/lawspolicies/RIB%2026-005-Updated%20Withholding%20Tables.pdf",
      revision: "January 12, 2026",
      retrievedOn: "2026-11-29",
      pages: "p. 1",
    },
    {
      title: "Revenue Information Bulletin No. 26-019, Individual Income Tax: Inflation Adjustment to Standard Deduction and Retirement Income Exemption (tax year 2026 return amounts $12,838 / $25,676; the withholding formula was not revised)",
      publisher: "Louisiana Department of Revenue",
      url: "https://dam.ldr.la.gov/lawspolicies/RIB%2026-019.pdf",
      revision: "September 28, 2026",
      retrievedOn: "2026-11-29",
      pages: "p. 1",
    },
    {
      title: "Form R-1300 (1/26), Employee's Withholding Certificate (Form L-4)",
      publisher: "Louisiana Department of Revenue",
      url: "https://dam.ldr.la.gov/taxforms/1300-1-26-F.pdf",
      revision: "Rev. 1/26",
      retrievedOn: "2026-11-29",
      pages: "Block A and instructions",
    },
    {
      title: "Louisiana State Income Tax Withholding (NFC-26-1767639939) - cross-check only",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1767639939.htm",
      revision: "Published September 4, 2026 (effective Pay Period 15, 2026)",
      retrievedOn: "2026-11-29",
      pages: "Tax formula",
    },
  ],
  params: {
    // "Formulas - Based on a 3.09% Withholding Rate" (R-1306 p. 2; LAC 61:I.1501.D).
    withholdingRate: 0.0309,
    // Annual standard deduction divided by the number of pay periods in the formulas.
    // These are the withholding amounts of R-1306 (1/26) and LAC 61:I.1501. The return amounts
    // for tax year 2026 were later set at $12,838 / $25,676 (RIB 26-019); the withholding
    // formula was not revised, so the amounts below stay as published.
    standardDeduction: {
      singleOrMarriedSeparate: 12875, // L-4 Block A "1"
      jointSurvivingSpouseOrHeadOfHousehold: 25750, // L-4 Block A "2"
    },
    // N for a daily payroll. The formula page of R-1306 lists "Daily payroll 365", but the
    // official Daily wage-bracket table (R-1306 and LAC 61:I.1501) is computed with 260, for
    // example row 192.01 - 194.00, column 1: (193 - 12,875/260) * .0309 = 4.43 (365 would give
    // 4.87). The engine's daily frequency is 260 pay periods, so 260 is used.
    dailyPayPeriodsInFormula: 260,
    // Form L-4 Block A entry assumed for each wizard filing status.
    defaultClaimByFilingStatus: {
      single: 1,
      marriedSeparate: 1,
      marriedJoint: 2,
      headOfHousehold: 2,
    },
  },
};
