"use strict";

// Iowa withholding rule pack for wages paid on or after January 1, 2027.
//
// Source: Iowa Department of Revenue, "Iowa Individual Income Tax Withholding
// Formula", effective January 1, 2027 (released November 2026; press release of
// November 17, 2026), read on 2026-11-29.
//
// READ THIS BEFORE RELYING ON THE HEAD-OF-HOUSEHOLD NUMBER
// The Step 1A / 1B deduction tables of the 2027 PDF are not present in the PDF's
// text layer, so they could not be machine-read. What WAS read from the 2027 text:
//   * rate 3.80% (0.038), Steps 1-4 and the $40-per-allowance rule for old IA W-4s;
//   * Example 9  (monthly $5,000, Single, 1 allowance):  D = $1,116.67, T1 = $3,883.33,
//     T2 = $147.57, T3 = $144.23   -> annual "Other" / Single deduction $13,400;
//   * Example 10 (monthly $5,000, Married, 2 allowances): D = $2,233.33, T1 = $2,766.67,
//     T2 = $105.13, T3 = $98.47    -> annual married (spouse no earned income) $26,800.
// The head-of-household deduction (Step 1A column B) is NOT readable. It is entered
// below as 1.5 x the "Other" amount, the exact relationship in the 2026 table
// (19,500 = 1.5 x 13,000; 26,000 = 2 x 13,000, and 26,800 = 2 x 13,400 holds for
// 2027). It is listed in `unverifiedParams`, and formula.js repeats the warning in
// `assumptions` on every head-of-household computation, until a person confirms the
// printed value and removes the entry.

module.exports = {
  stateCode: "IA",
  stateName: "IOWA",
  taxYear: 2027,
  effectiveFrom: "2027-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title:
        "Iowa Individual Income Tax Withholding Formula, effective January 1, 2027 (Withholding Formula and Instructions)",
      publisher: "Iowa Department of Revenue",
      url: "https://revenue.iowa.gov/media/61/download?inline",
      revision: "Released November 2026; effective January 1, 2027",
      retrievedOn: "2026-11-29",
      pages:
        "Steps 1-4 and Examples 9-10 (text layer). Step 1A / 1B deduction tables and the arithmetic of Examples 1-8 are not in the text layer.",
    },
    {
      title: "Iowa Withholding Tables for Wages Paid Beginning January 1, 2027 (Instruction for Iowa Withholding Tables)",
      publisher: "Iowa Department of Revenue",
      url: "https://revenue.iowa.gov/media/60/download?inline",
      revision: "Released November 2026",
      retrievedOn: "2026-11-29",
      pages: "Steps 1-6; \"Pay Period Not Provided\"; rounding to the nearest cent",
    },
    {
      title: "Iowa Withholding Tax Information (2027 formula, instructions and tables, \"Effective January 1, 2027\")",
      publisher: "Iowa Department of Revenue",
      url: "https://revenue.iowa.gov/taxes/tax-guidance/withholding-tax/iowa-withholding-tax-information",
      revision: "Page as of 2026-11-29",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "IDR Releases 2027 Individual Income Tax Withholding Formulas & Tables (press release)",
      publisher: "Iowa Department of Revenue",
      url: "https://revenue.iowa.gov/press-release/2026-11-17/idr-releases-2027-individual-income-tax-withholding-formulas-tables",
      revision: "November 17, 2026",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "2026 IA W-4, Employee Withholding Allowance Certificate (most recent IA W-4 posted; the 2027 form was not yet on the forms page)",
      publisher: "Iowa Department of Revenue",
      url: "https://revenue.iowa.gov/media/4324/download?inline",
      revision: "44-019a (11/13/2025)",
      retrievedOn: "2026-11-29",
      pages: "Step 1 filing status; lines 1-8",
    },
  ],

  // Parameters entered without being read from the official text (see header).
  unverifiedParams: {
    "annualDeductions.headOfHousehold":
      "2027 head-of-household deduction $20,100 was not machine-readable in the official PDF (table not in the text layer); " +
      "entered as 1.5 x the $13,400 \"Other\" deduction, the ratio printed in the 2026 table. Confirm against Step 1A column (B) of the 2027 formula.",
  },

  params: {
    // Step 2: R ("3.80% (or 0.038)").
    rate: 0.038,

    // Step 1A deduction, annual column, in dollars.
    annualDeductions: {
      other: 13400, // from Example 9: monthly D $1,116.67 = 13,400 / 12
      headOfHousehold: 20100, // NOT READ: 1.5 x other, see unverifiedParams
      marriedJointOneEarner: 26800, // from Example 10: monthly D $2,233.33 = 26,800 / 12
    },

    // Repeated in `assumptions` whenever the named deduction column is used.
    unverifiedDeductionColumns: {
      headOfHousehold:
        "The 2027 Iowa head-of-household deduction ($20,100) could not be machine-read from the official 2027 formula and is entered as 1.5 x the \"Other\" deduction (the 2026 ratio); verify against Step 1A column (B).",
    },

    // Step 3: pay periods per year listed by the formula (same list as 2026; the
    // 2027 table instructions name daily, weekly, biweekly, semimonthly, monthly and
    // annually).
    payPeriodNames: {
      260: "daily",
      52: "weekly",
      26: "biweekly",
      24: "semimonthly",
      12: "monthly",
      1: "annually",
    },

    // Step 3: W for an IA W-4 from 2023 or earlier = number of allowances x $40.
    legacyAllowanceAmount: 40,

    // IA W-4 standard dollar amounts. The 2027 formula's Examples 1-6 use the same
    // $40 / $80 / $160 totals as 2026, and the proposed 2027 rule chapter 701-307
    // (Regulatory Analysis RA 26-367) restates $40 / $80 / $20 / $40 per dependent.
    certificateAllowances: {
      personal: 40,
      headOfHousehold: 80,
      spouse: 40,
      age65OrBlind: 20,
      dependent: 40,
    },
  },
};
