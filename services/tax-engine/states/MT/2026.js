"use strict";

// Montana wage withholding, wages paid on or after January 1, 2026.
//
// Source of every number: Montana Department of Revenue, "Montana Employer and
// Information Agent Guide with Montana Withholding Tax Tables" (V4 November 2025,
// "For use beginning January 1, 2026"), section "Montana Withholding Tax Formula",
// W = A + (B x (G - C)). Each row below is one printed table row:
//   { over: C, base: A, rate: B }
// The guide prints a table per payroll period with its own whole-dollar thresholds and
// base amounts. They are transcribed as printed, not derived from the annual table.
//
// Rates (House Bill 337, 2025 session): 4.7% and 5.65% for tax year 2026.

const LOWER = 0.047;
const UPPER = 0.0565;

/** Three printed rows: 0.0% up to C1, 4.7% over C1, A plus 5.65% over C2. */
function table(c1, c2, a) {
  return [
    { over: 0, base: 0, rate: 0 },
    { over: c1, base: 0, rate: LOWER },
    { over: c2, base: a, rate: UPPER },
  ];
}

module.exports = {
  stateCode: "MT",
  stateName: "MONTANA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title:
        "Montana Employer and Information Agent Guide with Montana Withholding Tax Tables - 2026",
      publisher: "Montana Department of Revenue",
      url: "https://revenuefiles.mt.gov/files/Forms/Montana_Employer_and_Information_Agent_Guide_with_Tax_Tables.pdf",
      revision: "V4 November 2025 (for use beginning January 1, 2026)",
      retrievedOn: "2026-11-29",
      pages:
        "p. 1 (What's new), pp. 17-19 (Montana Withholding Tax Formula tables and nine worked examples), wage-bracket tables before p. 17",
    },
    {
      title: "Montana Employer and Information Agent Guide (publication page)",
      publisher: "Montana Department of Revenue",
      url: "https://revenue.mt.gov/publications/montana-employer-and-information-agent-guide",
      revision: "For use beginning January 1, 2026",
      retrievedOn: "2026-11-29",
      pages: "web page",
    },
    {
      title: "Form MW-4, 2026 Montana Employee's Withholding and Exemption Certificate",
      publisher: "Montana Department of Revenue",
      url: "https://revenuefiles.mt.gov/files/Forms/Montana_Employee_Withholding_Allowance_and_Exemption_Certificate_Form_MW-4.pdf",
      revision: "MW-4 V1 7/2025",
      retrievedOn: "2026-11-29",
      pages: "lines 1a-1c, 2, 3, 5 and instructions",
    },
    {
      title: "Updated Wage Withholding Tables and Form MW-4 (news release)",
      publisher: "Montana Department of Revenue",
      url: "https://revenue.mt.gov/news/recent-news/2026-withholding-updates",
      revision: "December 8, 2025",
      retrievedOn: "2026-11-29",
      pages: "web page",
    },
    {
      title: "Montana State Income Tax Withholding, NFC-26-1767632355 (cross-check only)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1767632355.htm",
      revision: "Published March 27, 2026, effective pay period 05, 2026",
      retrievedOn: "2026-11-29",
      pages: "annual tables for the three filing groups",
    },
  ],
  params: {
    lowerRate: LOWER,
    upperRate: UPPER,
    // Keyed by payroll periods per year. Filing groups:
    //   single          = MW-4 box 1a or line 2 (Single, Married Filing Separately,
    //                     Married Filing Jointly with both spouses working)
    //   marriedJoint    = MW-4 box 1b (Married Filing Jointly or Qualifying Surviving Spouse)
    //   headOfHousehold = MW-4 box 1c
    periodTables: {
      // Annual
      1: {
        single: table(16100, 63600, 2233),
        marriedJoint: table(32200, 127200, 4465),
        headOfHousehold: table(24150, 95400, 3349),
      },
      // Monthly
      12: {
        single: table(1342, 5300, 187),
        marriedJoint: table(2683, 10600, 372),
        headOfHousehold: table(2013, 7950, 280),
      },
      // Semi-monthly
      24: {
        single: table(671, 2650, 94),
        marriedJoint: table(1342, 5300, 187),
        headOfHousehold: table(1006, 3975, 140),
      },
      // Bi-weekly
      26: {
        single: table(619, 2446, 86),
        marriedJoint: table(1238, 4892, 172),
        headOfHousehold: table(929, 3669, 129),
      },
      // Weekly
      52: {
        single: table(310, 1223, 43),
        marriedJoint: table(619, 2446, 86),
        headOfHousehold: table(464, 1835, 65),
      },
      // Daily
      260: {
        single: table(62, 245, 9),
        marriedJoint: table(124, 489, 18),
        headOfHousehold: table(93, 367, 13),
      },
      // Quarterly (4) and semiannual (2) are not printed: formula.js annualizes.
    },
    // Worked examples in the guide round to the nearest whole dollar.
    rounding: "nearest-dollar",
    // Separately paid supplemental wages may use a flat 5 percent (not used by formula.js,
    // which follows the aggregate method the contract prescribes).
    supplementalFlatRate: 0.05,
  },
};
