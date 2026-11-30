"use strict";

// New York State, New York City and Yonkers withholding, wages paid in 2026.
//
// PROVENANCE (read docs/certification/states/NY.md before relying on this pack)
//   [DTF]  read from the NYS Department of Taxation and Finance publication itself.
//   [NFC]  the Department's PDF could only be read through page 18 in this
//          session, so these values were transcribed from the USDA National
//          Finance Center tax formula bulletin and then checked against every
//          Department figure that could be read (worked examples, wage bracket
//          tables, Method III thresholds). They are marked where they occur.
//   [DERIVED] the married payroll-period tables (NYS-50-T-NYS p. 19, not
//          readable); computed by formula.js from the annual schedule with the
//          printing convention the Department demonstrably uses on the pages
//          that could be read (see NY.md, "Per-period convention").

// ---------------------------------------------------------------------------
// New York State - Method II, Exact Calculation Method (NYS-50-T-NYS (1/26))
// ---------------------------------------------------------------------------

// Annual tax rate schedule, Single (NYS-50-T-NYS p. 17) [DTF].
// Net annual wages at or above 1,077,550 use Method III.
const STATE_ANNUAL_SINGLE = [
  { over: 0, base: 0, rate: 0.039 },
  { over: 8500, base: 332, rate: 0.044 },
  { over: 11700, base: 472, rate: 0.0515 },
  { over: 13900, base: 586, rate: 0.054 },
  { over: 80650, base: 4190, rate: 0.059 },
  { over: 96800, base: 5143, rate: 0.0703 },
  { over: 107650, base: 5906, rate: 0.0753 },
  { over: 157650, base: 9673, rate: 0.064 },
  { over: 215400, base: 13369, rate: 0.1144 },
  { over: 265400, base: 19091, rate: 0.0735 },
];

// Annual tax rate schedule, Married (NYS-50-T-NYS p. 19 could not be read).
// Rows 1-5 equal the Single rows [DTF p. 17; NFC]. Rows 7, 8 and 11 are
// confirmed by the Department's own married worked examples (NYS-50-T-NYS
// p. 18 and NYS-50-T-Y p. 18). Row 6 rate, rows 9, 10 and 12 are [NFC] only.
// Net annual wages at or above 2,155,350 use Method III [DTF p. 18].
const STATE_ANNUAL_MARRIED = [
  { over: 0, base: 0, rate: 0.039 },
  { over: 8500, base: 332, rate: 0.044 },
  { over: 11700, base: 472, rate: 0.0515 },
  { over: 13900, base: 586, rate: 0.054 },
  { over: 80650, base: 4190, rate: 0.059 },
  { over: 96800, base: 5143, rate: 0.0657 }, // rate [NFC]
  { over: 107650, base: 5855, rate: 0.0707 }, // [DTF example: semimonthly line 7 = 4,485 / 0.0707 / 243.96]
  { over: 157650, base: 9388, rate: 0.0801 }, // [DTF example: daily line 8 = 606-814 / 36.11; 105.70 -> 8.47]
  { over: 211550, base: 13708, rate: 0.064 }, // base, rate [NFC]
  { over: 323200, base: 20854, rate: 0.1349 }, // threshold, base, rate [NFC]
  { over: 373200, base: 27600, rate: 0.0735 }, // [DTF example: monthly line 11 = 31,100-89,796 / 0.0735 / 2,300.00]
  { over: 1077550, base: 79369, rate: 0.0765 }, // base, rate [NFC]
];

// Printed per-period tables, Single (NYS-50-T-NYS p. 17, Tables II-A to II-E) [DTF].
// `topIncomeFrom` is line 11 ("& over: use Method III").
function printed(topIncomeFrom, lines) {
  return {
    topIncomeFrom,
    rows: lines.map(([over, rate, base]) => ({ over, base, rate })),
  };
}

const STATE_PERIOD_TABLES_SINGLE = {
  // Table II-A, weekly
  52: printed(20722, [
    [0, 0.039, 0],
    [163, 0.044, 6.38],
    [225, 0.0515, 9.08],
    [267, 0.054, 11.27],
    [1551, 0.059, 80.58],
    [1862, 0.0703, 98.9],
    [2070, 0.0753, 113.58],
    [3032, 0.064, 186.02],
    [4142, 0.1144, 257.1],
    [5104, 0.0735, 367.13],
  ]),
  // Table II-B, biweekly
  26: printed(41444, [
    [0, 0.039, 0],
    [327, 0.044, 12.77],
    [450, 0.0515, 18.15],
    [535, 0.054, 22.54],
    [3102, 0.059, 161.15],
    [3723, 0.0703, 197.81],
    [4140, 0.0753, 227.15],
    [6063, 0.064, 372.04],
    [8285, 0.1144, 514.19],
    [10208, 0.0735, 734.27],
  ]),
  // Table II-C, semimonthly
  24: printed(44898, [
    [0, 0.039, 0],
    [354, 0.044, 13.83],
    [488, 0.0515, 19.67],
    [579, 0.054, 24.42],
    [3360, 0.059, 174.58],
    [4033, 0.0703, 214.29],
    [4485, 0.0753, 246.08],
    [6569, 0.064, 403.04],
    [8975, 0.1144, 557.04],
    [11058, 0.0735, 795.46],
  ]),
  // Table II-D, monthly
  12: printed(89796, [
    [0, 0.039, 0],
    [708, 0.044, 27.67],
    [975, 0.0515, 39.33],
    [1158, 0.054, 48.83],
    [6721, 0.059, 349.17],
    [8067, 0.0703, 428.58],
    [8971, 0.0753, 492.17],
    [13138, 0.064, 806.08],
    [17950, 0.1144, 1114.08],
    [22117, 0.0735, 1590.92],
  ]),
  // Table II-E, daily
  260: printed(4144, [
    [0, 0.039, 0],
    [33, 0.044, 1.28],
    [45, 0.0515, 1.82],
    [53, 0.054, 2.25],
    [310, 0.059, 16.12],
    [372, 0.0703, 19.78],
    [414, 0.0753, 22.72],
    [606, 0.064, 37.2],
    [828, 0.1144, 51.42],
    [1021, 0.0735, 73.43],
  ]),
};

// ---------------------------------------------------------------------------
// New York City resident tax (NYS-50-T-NYC (1/26); Method II pages not readable)
// ---------------------------------------------------------------------------

// Annual schedule, same rows for Single and Married [NFC bulletin NFC-18-1516137348,
// checked against the Department's Method I wage bracket tables, NYS-50-T-NYC pp. 4-11].
const NYC_ANNUAL = [
  { over: 0, base: 0, rate: 0.0205 },
  { over: 8000, base: 164, rate: 0.028 },
  { over: 8700, base: 184, rate: 0.0325 },
  { over: 15000, base: 388, rate: 0.0395 },
  { over: 25000, base: 783, rate: 0.0415 },
  { over: 60000, base: 2236, rate: 0.0425 },
];

// New York City Method II payroll-period tables, NYS-50-T-NYC (1/26) pp. 25-26
// (Table II-A weekly, II-B biweekly, II-C semimonthly, II-D monthly, II-E daily).
const NYC_PERIOD_TABLES = Object.freeze({
  12: { topIncomeFrom: null, rows: [{ over: 0, base: 0, rate: 0.0205 }, { over: 667, base: 13.67, rate: 0.028 }, { over: 725, base: 15.33, rate: 0.0325 }, { over: 1250, base: 32.33, rate: 0.0395 }, { over: 2083, base: 65.25, rate: 0.0415 }, { over: 5000, base: 186.33, rate: 0.0425 }] },
  24: { topIncomeFrom: null, rows: [{ over: 0, base: 0, rate: 0.0205 }, { over: 333, base: 6.83, rate: 0.028 }, { over: 362, base: 7.67, rate: 0.0325 }, { over: 625, base: 16.17, rate: 0.0395 }, { over: 1042, base: 32.63, rate: 0.0415 }, { over: 2500, base: 93.17, rate: 0.0425 }] },
  26: { topIncomeFrom: null, rows: [{ over: 0, base: 0, rate: 0.0205 }, { over: 308, base: 6.31, rate: 0.028 }, { over: 334, base: 7.08, rate: 0.0325 }, { over: 577, base: 14.92, rate: 0.0395 }, { over: 962, base: 30.12, rate: 0.0415 }, { over: 2308, base: 86, rate: 0.0425 }] },
  52: { topIncomeFrom: null, rows: [{ over: 0, base: 0, rate: 0.0205 }, { over: 154, base: 3.15, rate: 0.028 }, { over: 167, base: 3.54, rate: 0.0325 }, { over: 288, base: 7.46, rate: 0.0395 }, { over: 481, base: 15.06, rate: 0.0415 }, { over: 1154, base: 43, rate: 0.0425 }] },
  260: { topIncomeFrom: null, rows: [{ over: 0, base: 0, rate: 0.0205 }, { over: 31, base: 0.63, rate: 0.028 }, { over: 33.5, base: 0.71, rate: 0.0325 }, { over: 57.5, base: 1.49, rate: 0.0395 }, { over: 96, base: 3.01, rate: 0.0415 }, { over: 231, base: 8.6, rate: 0.0425 }] },
});

module.exports = {
  stateCode: "NY",
  stateName: "NEW YORK",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  // Reviewer flags (details and checklist in docs/certification/states/NY.md).
  notes: [
    "Married schedule lines 6, 9, 10 and 12, the Method III rates (10.45% / 11.10% / 11.70%) and their 5,000,000 / 25,000,000 steps, and the New York City schedule and allowances were transcribed from USDA NFC bulletins because pages 19-23 of NYS-50-T-NYS and pages 12-32 of NYS-50-T-NYC could not be read; they agree with every Department figure that could be read.",
    "Married payroll-period tables are derived from the annual schedule with the Department's printing convention; New York City tax is computed on annualized wages.",
    "Do not reuse this pack for wages paid in 2027: the Department has published (1/27) editions with lower rates.",
  ],
  sources: [
    {
      title: "NYS-50-T-NYS New York State Withholding Tax Tables and Methods",
      publisher: "New York State Department of Taxation and Finance",
      url: "https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf",
      revision: "(1/26), effective January 1, 2026 - December 31, 2026",
      retrievedOn: "2026-11-29",
      pages:
        "p. 3 important information and supplemental rate; pp. 4-7 Method I wage bracket tables; p. 14 Tables A-D; " +
        "p. 16 single instructions and examples; p. 17 single Tables II-A to II-E and annual schedule; " +
        "p. 18 married instructions and examples. Pages 19-23 (married tables, Method III, conversion table) could not be read.",
    },
    {
      title: "NYS-50-T-NYC New York City Withholding Tax Tables and Methods",
      publisher: "New York State Department of Taxation and Finance",
      url: "https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nyc.pdf",
      revision: "(1/26), effective January 1, 2026 - December 31, 2026",
      retrievedOn: "2026-11-29",
      pages:
        "p. 3 supplemental rate 4.25%; pp. 4-11 Method I wage bracket tables (weekly, biweekly). " +
        "Pages 12-32 (including Method II tables on pp. 25-26) could not be read.",
    },
    {
      title: "NYS-50-T-Y Yonkers Withholding Tax Tables and Methods",
      publisher: "New York State Department of Taxation and Finance",
      url: "https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_y.pdf",
      revision: "(1/26), effective January 1, 2026 - December 31, 2026",
      retrievedOn: "2026-11-29",
      pages:
        "p. 3 supplemental rates; p. 14 Tables A-D; pp. 16 and 18 Method II steps (x 16.75%) and eight worked examples. " +
        "Pages 19-27 (including the nonresident earnings tax tables) could not be read.",
    },
    {
      title: "Withholding tax rate changes",
      publisher: "New York State Department of Taxation and Finance",
      url: "https://www.tax.ny.gov/bus/wt/rate.htm",
      revision: "web page updated December 2, 2025",
      retrievedOn: "2026-11-29",
      pages: "2026 publications and effective date; New York City tables unchanged",
    },
    {
      title: "IT-2104-I Instructions for Form IT-2104 Employee's Withholding Allowance Certificate (2026)",
      publisher: "New York State Department of Taxation and Finance",
      url: "https://www.tax.ny.gov/forms/current-forms/it/it2104i.htm",
      revision: "2026, web page updated December 16, 2025",
      retrievedOn: "2026-11-29",
      pages: "worksheet lines 6-19 (NYS and Yonkers allowances) and 29-31 (New York City allowances)",
    },
    {
      title: "Form Y-203 Yonkers Nonresident Earnings Tax Return",
      publisher: "New York State Department of Taxation and Finance",
      url: "https://www.tax.ny.gov/pdf/current_forms/it/y203_fill_in.pdf",
      revision: "Y-203 (2025), current form on 2026-11-29",
      retrievedOn: "2026-11-29",
      pages: "lines 3b-6 and exclusion table (rate 0.5%; exclusion $3,000 / $2,000 / $1,000)",
    },
    {
      title: "Tax Law section 601 (Imposition of tax): statutory rate tables for 2026 and 2027-2032",
      publisher: "New York State Senate",
      url: "https://www.nysenate.gov/legislation/laws/TAX/601",
      revision: "as in force on 2026-11-29 (rates enacted by Chapter 59 of the Laws of 2025, Part A)",
      retrievedOn: "2026-11-29",
      pages: "subsections (a)(1)(vii)-(viii) and (c)(1)(vii)-(viii); context only, the withholding schedule is the Department's",
    },
    {
      title: "New York State Income Tax Withholding (tax formula bulletin NFC-26-1772477134) - source of [NFC] values and cross-check",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1772477134.htm",
      revision: "published 2026-03-05, effective pay period 02, 2026",
      retrievedOn: "2026-11-29",
      pages: "standard deduction, exemption allowance, Single and Married tables including flat-rate top brackets",
    },
    {
      title: "New York City, New York Income Tax Withholding (tax formula bulletin NFC-18-1516137348) - source of [NFC] values and cross-check",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2018/1516137348.htm",
      revision: "published 2018-01-16, effective pay period 01, 2018 (current formula on the NFC tax map)",
      retrievedOn: "2026-11-29",
      pages: "standard deduction $5,000 / $5,500, exemption $1,000, tax table",
    },
  ],
  params: {
    // Form IT-2104 (2026) worksheet values used to build a default certificate.
    certificateDefaults: {
      // Line 15: head of household status and only one job.
      headOfHouseholdAllowances: 2,
    },

    state: {
      // Method II with the payroll-period tables (see formula.js).
      calculation: "payroll-period-tables",
      // Table B, deduction allowance by payroll periods per year (NYS-50-T-NYS p. 14) [DTF].
      deductionAllowance: {
        single: { 260: 28.45, 52: 142.3, 26: 284.6, 24: 308.35, 12: 616.7, 1: 7400 },
        married: { 260: 30.6, 52: 152.9, 26: 305.8, 24: 331.25, 12: 662.5, 1: 7950 },
      },
      // Table C, value of one exemption (NYS-50-T-NYS p. 14) [DTF].
      exemptionAllowance: { 260: 3.85, 52: 19.25, 26: 38.5, 24: 41.65, 12: 83.3, 1: 1000 },
      annualSchedule: { single: STATE_ANNUAL_SINGLE, married: STATE_ANNUAL_MARRIED },
      // Printed per-period tables. Married tables (p. 19) could not be read and
      // are derived from the annual schedule by formula.js [DERIVED].
      periodTables: { single: STATE_PERIOD_TABLES_SINGLE },
      // Method III, top income tax rates method. Thresholds: p. 16 (single) and
      // p. 18 (married) [DTF]. Flat rates and the 5,000,000 / 25,000,000 steps
      // (p. 22 could not be read) [NFC]; the top rate equals the Department's
      // supplemental wage rate on p. 3 [DTF].
      topIncome: {
        single: {
          fromAnnual: 1077550,
          rates: [
            { over: 1077550, rate: 0.1045 },
            { over: 5000000, rate: 0.111 },
            { over: 25000000, rate: 0.117 },
          ],
        },
        married: {
          fromAnnual: 2155350,
          rates: [
            { over: 2155350, rate: 0.1045 },
            { over: 5000000, rate: 0.111 },
            { over: 25000000, rate: 0.117 },
          ],
        },
      },
      // Supplemental wage rate (NYS-50-T-NYS p. 3) [DTF]. Informational: this
      // module uses the aggregate method.
      supplementalRate: 0.117,
    },

    nyc: {
      // Tax on annualized wages with the annual figures. NYS-50-T-NYC (1/26) was
      // read in full on 2026-11-30: the annual schedule (pp. 25-26), Tables B and
      // C (p. 24) and the Method II payroll-period rows below all agree with
      // these figures. The annualized computation is kept because it reproduces
      // the Department's Method I wage bracket tables (pp. 4-11) in every cell
      // tested; Method II's printed rows round some bounds differently and can
      // differ from Method I by a few cents. Both are official methods.
      calculation: "annualized",
      deductionAllowance: {
        single: { 1: 5000, 12: 416.7, 24: 208.35, 26: 192.3, 52: 96.15, 260: 19.25 },
        married: { 1: 5500, 12: 458.3, 24: 229.15, 26: 211.5, 52: 105.75, 260: 21.15 },
      },
      exemptionAllowance: { 1: 1000, 12: 83.3, 24: 41.65, 26: 38.5, 52: 19.25, 260: 3.85 },
      annualSchedule: { single: NYC_ANNUAL, married: NYC_ANNUAL },
      // Printed Method II rows, kept for reference and tests (not used by `annualized`).
      printedPeriodTables: { single: NYC_PERIOD_TABLES, married: NYC_PERIOD_TABLES },
      topIncome: null,
      // NYS-50-T-NYC p. 3 [DTF]. Informational.
      supplementalRate: 0.0425,
    },

    yonkers: {
      // Resident income tax surcharge: New York State withholding x 16.75%
      // (NYS-50-T-Y pp. 16 and 18, step 5) [DTF].
      residentSurchargeRate: 0.1675,
      // Nonresident earnings tax: Form Y-203 lines 4-6 and exclusion table [DTF];
      // nonresident supplemental rate 0.50% on NYS-50-T-Y p. 3 [DTF].
      nonresidentEarningsTax: {
        rate: 0.005,
        // Exclusion by annual wages: over 0 up to `upTo` (inclusive). None above 30,000.
        exclusions: [
          { upTo: 10000, exclusion: 3000 },
          { upTo: 20000, exclusion: 2000 },
          { upTo: 30000, exclusion: 1000 },
        ],
      },
      // NYS-50-T-Y p. 3 [DTF]. Informational.
      supplementalRates: { resident: 0.0195975, nonresident: 0.005 },
    },
  },
};
