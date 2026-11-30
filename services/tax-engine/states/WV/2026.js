"use strict";

// West Virginia income tax withholding: wages paid in 2026.
//
// West Virginia revised its withholding tables during 2026. Senate Bill 392 (signed
// March 31, 2026) enacted W. Va. Code 11-21-4j, a 5% cut of every personal income tax
// rate retroactive to January 1, 2026, and the Tax Division announced updated withholding
// tables on April 1, 2026 (Form WV IT-100.2A dated "March 2026"). Two packs follow:
//
//   1. 2026-01-01: the tables in force until the update (2025 rates, W. Va. Code 11-21-4i).
//   2. 2026-04-01: Form WV IT-100.2A "March 2026" (2026 rates, W. Va. Code 11-21-4j).
//
// All numbers were read on 2026-11-29 from the documents listed in `sources`.

const EXEMPTION_ANNUAL = 2000; // "$2,000.00 for Each Exemption Claimed" (annual table)

// ---------------------------------------------------------------------------
// Pack 1: January 1 - March 31, 2026 (carried forward from 2025)
// ---------------------------------------------------------------------------
// The January 2025 edition of IT-100.2A was replaced at its URL by the March 2026 edition
// and could not be retrieved, so this pack carries the two ANNUAL tables only:
//   * One Earner/One Job: identical to the statutory schedule of W. Va. Code 11-21-4i(a).
//   * Two Earner/Two or More Jobs: same rates on brackets at 75% of the statutory ones, as
//     transcribed in USDA NFC bulletin NFC-25-1739898749 (which also restates the
//     one-earner table). The bases are the cumulative tax at each bracket.
// The formula annualizes wages for every payroll period when a pack has no printed
// per-period tables.

const carriedForward2025 = {
  stateCode: "WV",
  stateName: "WEST VIRGINIA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "carried-forward",
  hasWageIncomeTax: true,
  sources: [
    {
      title:
        "W. Va. Code 11-21-4i, Rate of tax - Taxable years beginning on and after January 1, 2025",
      publisher: "West Virginia Legislature",
      url: "https://code.wvlegislature.gov/11-21-4I/",
      revision: "Rates for taxable years beginning on and after January 1, 2025",
      retrievedOn: "2026-11-29",
      pages: "subsection (a)",
    },
    {
      title: "West Virginia State Income Tax Withholding (bulletin NFC-25-1739898749)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2025/1739898749.htm",
      revision: "Published April 1, 2025; formula effective January 1, 2025",
      retrievedOn: "2026-11-29",
      pages: "Withholding formula steps 5-7; both annual tables",
    },
    {
      title: "2026 Income Tax Rate Cut (SB 392; updated withholding tables)",
      publisher: "West Virginia Tax Division",
      url: "https://tax.wv.gov/Individuals/Pages/PersonalIncomeTaxReductionBill.aspx",
      revision: "SB 392 signed March 31, 2026",
      retrievedOn: "2026-11-29",
      pages: "Statement that the withholding tables were updated for the 2026 rate cut",
    },
  ],
  params: {
    exemptionAnnual: EXEMPTION_ANNUAL,
    annualTables: {
      twoEarner: [
        { over: 0, base: 0, rate: 0.0222 },
        { over: 7500, base: 166.5, rate: 0.0296 },
        { over: 18750, base: 499.5, rate: 0.0333 },
        { over: 30000, base: 874.13, rate: 0.0444 },
        { over: 45000, base: 1540.13, rate: 0.0482 },
      ],
      oneEarnerOneJob: [
        { over: 0, base: 0, rate: 0.0222 },
        { over: 10000, base: 222, rate: 0.0296 },
        { over: 25000, base: 666, rate: 0.0333 },
        { over: 40000, base: 1165.5, rate: 0.0444 },
        { over: 60000, base: 2053.5, rate: 0.0482 },
      ],
    },
    // No printed per-period tables available for this edition (see note above).
    periodTables: null,
  },
};

// ---------------------------------------------------------------------------
// Pack 2: April 1, 2026 onward: Form WV IT-100.2A, March 2026
// ---------------------------------------------------------------------------
// Printed tables, transcribed row by row. `exemption` is the amount in each table's line
// "Gross Wage Minus $x for Each Exemption Claimed Equals Taxable Wage". Keys are pay
// periods per year (260 = the form's Table 6, Daily).

const TWO_EARNER_ANNUAL = [
  { over: 0, base: 0, rate: 0.0211 },
  { over: 7500, base: 158.25, rate: 0.0281 },
  { over: 18750, base: 474.38, rate: 0.0316 },
  { over: 30000, base: 829.88, rate: 0.0422 },
  { over: 45000, base: 1462.88, rate: 0.0458 },
];

const ONE_EARNER_ANNUAL = [
  { over: 0, base: 0, rate: 0.0211 },
  { over: 10000, base: 211, rate: 0.0281 },
  { over: 25000, base: 632.5, rate: 0.0316 },
  { over: 40000, base: 1106.5, rate: 0.0422 },
  { over: 60000, base: 1950.5, rate: 0.0458 },
];

const march2026 = {
  stateCode: "WV",
  stateName: "WEST VIRGINIA",
  taxYear: 2026,
  effectiveFrom: "2026-04-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Form WV IT-100.2A, Tables for Percentage Method of Withholding",
      publisher: "West Virginia Tax Division",
      url: "https://tax.wv.gov/Documents/Withholding/it100.2a.pdf",
      revision: "March 2026",
      retrievedOn: "2026-11-29",
      pages:
        "Tables 1-6 (Weekly, Biweekly, Semimonthly, Monthly, Annual, Daily) for Two Earner/Two or More Jobs and Optional One Earner/One Job",
    },
    {
      title: "Form WV IT-100.2B, Employer's Withholding Tax Tables (table method)",
      publisher: "West Virginia Tax Division",
      url: "https://tax.wv.gov/Documents/Withholding/it100.2b.pdf",
      revision: "March 2026",
      retrievedOn: "2026-11-29",
      pages: "Weekly and Bi-Weekly wage-bracket tables (test anchors)",
    },
    {
      title: "Form WV IT-104, Employee's Withholding Exemption Certificate",
      publisher: "West Virginia Tax Division",
      url: "https://tax.wv.gov/Documents/Withholding/it104.pdf",
      revision: "Rev. 03/2023",
      retrievedOn: "2026-11-29",
      pages: "Lines 1-6 and instructions (line 5 selects the lower one earner/one job rate)",
    },
    {
      title:
        "W. Va. Code 11-21-4j, Rate of tax - Taxable years beginning on and after January 1, 2026",
      publisher: "West Virginia Legislature",
      url: "https://code.wvlegislature.gov/11-21-4J/",
      revision: "Enacted by 2026 SB 392 (signed March 31, 2026; in effect June 12, 2026; retroactive to January 1, 2026)",
      retrievedOn: "2026-11-29",
      pages: "subsections (a) and (e)",
    },
    {
      title: "2026 Income Tax Rate Cut (SB 392; updated withholding tables)",
      publisher: "West Virginia Tax Division",
      url: "https://tax.wv.gov/Individuals/Pages/PersonalIncomeTaxReductionBill.aspx",
      revision: "SB 392 signed March 31, 2026",
      retrievedOn: "2026-11-29",
      pages: "Adjusted rates; Employers section",
    },
    {
      title: "West Virginia State Income Tax Withholding (bulletin NFC-26-1786455448)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1786455448.htm",
      revision: "Published August 11, 2026 (cross-check of both annual tables)",
      retrievedOn: "2026-11-29",
      pages: "Withholding formula steps 5-7; both annual tables",
    },
  ],
  params: {
    exemptionAnnual: EXEMPTION_ANNUAL,
    annualTables: {
      twoEarner: TWO_EARNER_ANNUAL,
      oneEarnerOneJob: ONE_EARNER_ANNUAL,
    },
    periodTables: {
      52: {
        label: "Weekly",
        exemption: 38.46,
        twoEarner: [
          { over: 0, base: 0, rate: 0.0211 },
          { over: 144, base: 3.04, rate: 0.0281 },
          { over: 361, base: 9.13, rate: 0.0316 },
          { over: 577, base: 15.95, rate: 0.0422 },
          { over: 866, base: 28.14, rate: 0.0458 },
        ],
        oneEarnerOneJob: [
          { over: 0, base: 0, rate: 0.0211 },
          { over: 192, base: 4.05, rate: 0.0281 },
          { over: 481, base: 12.17, rate: 0.0316 },
          { over: 769, base: 21.27, rate: 0.0422 },
          { over: 1154, base: 37.52, rate: 0.0458 },
        ],
      },
      26: {
        label: "Biweekly",
        exemption: 76.92,
        twoEarner: [
          { over: 0, base: 0, rate: 0.0211 },
          { over: 289, base: 6.09, rate: 0.0281 },
          { over: 722, base: 18.25, rate: 0.0316 },
          { over: 1154, base: 31.9, rate: 0.0422 },
          { over: 1731, base: 56.27, rate: 0.0458 },
        ],
        oneEarnerOneJob: [
          { over: 0, base: 0, rate: 0.0211 },
          { over: 385, base: 8.12, rate: 0.0281 },
          { over: 962, base: 24.34, rate: 0.0316 },
          { over: 1538, base: 42.54, rate: 0.0422 },
          { over: 2308, base: 75.03, rate: 0.0458 },
        ],
      },
      24: {
        label: "Semimonthly",
        exemption: 83.33,
        twoEarner: [
          { over: 0, base: 0, rate: 0.0211 },
          { over: 313, base: 6.6, rate: 0.0281 },
          { over: 782, base: 19.77, rate: 0.0316 },
          { over: 1250, base: 34.58, rate: 0.0422 },
          { over: 1875, base: 60.95, rate: 0.0458 },
        ],
        oneEarnerOneJob: [
          { over: 0, base: 0, rate: 0.0211 },
          { over: 417, base: 8.8, rate: 0.0281 },
          { over: 1042, base: 26.36, rate: 0.0316 },
          { over: 1667, base: 46.11, rate: 0.0422 },
          { over: 2500, base: 81.26, rate: 0.0458 },
        ],
      },
      12: {
        label: "Monthly",
        exemption: 166.67,
        twoEarner: [
          { over: 0, base: 0, rate: 0.0211 },
          { over: 625, base: 13.18, rate: 0.0281 },
          { over: 1562, base: 39.53, rate: 0.0316 },
          { over: 2500, base: 69.15, rate: 0.0422 },
          { over: 3750, base: 121.91, rate: 0.0458 },
        ],
        oneEarnerOneJob: [
          { over: 0, base: 0, rate: 0.0211 },
          { over: 833, base: 17.58, rate: 0.0281 },
          { over: 2083, base: 52.7, rate: 0.0316 },
          { over: 3333, base: 92.2, rate: 0.0422 },
          { over: 5000, base: 162.55, rate: 0.0458 },
        ],
      },
      1: {
        label: "Annual",
        exemption: 2000,
        twoEarner: TWO_EARNER_ANNUAL,
        oneEarnerOneJob: ONE_EARNER_ANNUAL,
      },
      260: {
        label: "Daily",
        exemption: 7.66,
        twoEarner: [
          { over: 0, base: 0, rate: 0.0211 },
          { over: 29, base: 0.6, rate: 0.0281 },
          { over: 72, base: 1.82, rate: 0.0316 },
          { over: 115, base: 3.17, rate: 0.0422 },
          { over: 173, base: 5.61, rate: 0.0458 },
        ],
        oneEarnerOneJob: [
          { over: 0, base: 0, rate: 0.0211 },
          { over: 38, base: 0.8, rate: 0.0281 },
          { over: 96, base: 2.43, rate: 0.0316 },
          { over: 153, base: 4.23, rate: 0.0422 },
          { over: 230, base: 7.48, rate: 0.0458 },
        ],
      },
    },
  },
};

module.exports = [carriedForward2025, march2026];
