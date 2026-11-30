"use strict";

// HAWAII — state income tax withholding, wages paid in 2026.
//
// Every number below was read on 2026-11-29 from "Appendix 2: Income Tax
// Withholding Tables for Taxable Years Beginning After December 31, 2025
// (June 30, 2025)", the appendix that Hawaii Administrative Rules
// §18-235-61-06 incorporates and that Booklet A (Rev. 2025) reprints as its
// Appendix ("Effective as of December 5, 2025 for withholding January 1, 2026
// and thereafter"). Hawaii did not reissue its tables during 2026.
// See docs/certification/states/HI.md for page references and cross-checks.

module.exports = {
  stateCode: "HI",
  stateName: "HAWAII",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title:
        "Appendix 2: Income Tax Withholding Tables for Taxable Years Beginning After December 31, 2025 (June 30, 2025) — Hawaii Administrative Rules §18-235-61-06",
      publisher: "State of Hawaii Department of Taxation",
      url: "https://files.hawaii.gov/tax/legal/har_temp/Appendix2_Income_Tax_WH_Tables_TY_after_12-31-25.pdf",
      revision: "Dated June 30, 2025; rule amendment effective December 5, 2025",
      retrievedOn: "2026-11-29",
      pages:
        "pp. B-1 and B-2: Part 1 Annualized Income Tax Withholding (allowance values, worked example, annual payroll period rate schedules); Part 2 Alternative Method; weekly wage-bracket tables",
    },
    {
      title: "Booklet A, Employer's Tax Guide (Rev. 2025)",
      publisher: "State of Hawaii Department of Taxation",
      url: "https://files.hawaii.gov/tax/news/pubs/25BkltA.pdf",
      revision:
        "Rev. 2025; Appendix effective as of December 5, 2025 for withholding January 1, 2026 and thereafter",
      retrievedOn: "2026-11-29",
      pages:
        "Sections 11, 12, 14 and 15; Appendix Part 1 p. 20, Part 2 p. 21, Part 3 p. 26 per the table of contents",
    },
    {
      title:
        "Department of Taxation Announcement No. 2025-07: amended Hawaii Administrative Rules section 18-235-61-06, income tax withholding tables for taxable years beginning after December 31, 2025",
      publisher: "State of Hawaii Department of Taxation",
      url: "https://files.hawaii.gov/tax/news/announce/ann25-07.pdf",
      revision: "December 1, 2025",
      retrievedOn: "2026-11-29",
      pages: "p. 1",
    },
    {
      title: "Form HW-4, Employee's Withholding Allowance and Status Certificate",
      publisher: "State of Hawaii Department of Taxation",
      url: "https://files.hawaii.gov/tax/forms/current/hw4_i.pdf",
      revision: "Rev. 2022",
      retrievedOn: "2026-11-29",
      pages: "p. 1 (Section A line 3, instructions), p. 2 (HW-4 Worksheet lines A-I)",
    },
    {
      title: "Hawaii State Income Tax Withholding, bulletin NFC-26-1768321238 (cross-check only)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1768321238.htm",
      revision: "Published August 17, 2026",
      retrievedOn: "2026-11-29",
      pages: "entire bulletin",
    },
  ],
  params: {
    // Appendix 2, Part 1: "Value of each regular withholding allowance".
    allowanceValue: 1144,
    // Appendix 2, Part 1: "Extra lump sum withholding allowance amount".
    extraLumpSumAllowance: 4350,
    // Appendix 2, Part 2 daily or miscellaneous payroll period: one allowance is
    // $3.13 and the lump sum $11.92, i.e. the annual amounts divided by 365, and
    // the daily rate brackets are the annual brackets divided by 365. A daily
    // payroll period is therefore prorated on a 365-day year.
    dailyPeriodsPerYear: 365,
    // Appendix 2, Part 1, annual payroll period rate schedules. Rows read
    // "over / but not over / base tax + rate of excess over".
    // S: single persons, including unmarried heads of household. M: married persons.
    rateSchedules: {
      S: [
        { over: 0, base: 0, rate: 0.014 },
        { over: 9600, base: 134, rate: 0.032 },
        { over: 14400, base: 288, rate: 0.055 },
        { over: 19200, base: 552, rate: 0.064 },
        { over: 24000, base: 859, rate: 0.068 },
        { over: 36000, base: 1675, rate: 0.072 },
        { over: 48000, base: 2539, rate: 0.076 },
        { over: 125000, base: 8391, rate: 0.079 },
      ],
      M: [
        { over: 0, base: 0, rate: 0.014 },
        { over: 19200, base: 269, rate: 0.032 },
        { over: 28800, base: 576, rate: 0.055 },
        { over: 38400, base: 1104, rate: 0.064 },
        { over: 48000, base: 1718, rate: 0.068 },
        { over: 72000, base: 3350, rate: 0.072 },
        { over: 96000, base: 5078, rate: 0.076 },
        { over: 250000, base: 16782, rate: 0.079 },
      ],
    },
    // Form HW-4 (Rev. 2022) worksheet values used when only the wizard facts are known.
    certificateDefaults: {
      selfAllowances: 1, // line A
      spouseAllowances: 1, // line C (married, spouse not claiming on another HW-4)
      perDependentAllowances: 1, // line E
      headOfHouseholdAllowances: 1, // line F
      perAge65Allowances: 1, // line D: 1 if you or your spouse is 65 or older, 2 if both
      maxAge65Allowances: { single: 1, marriedJoint: 2, marriedSeparate: 1, headOfHousehold: 1 },
    },
  },
};
