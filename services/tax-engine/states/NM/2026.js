"use strict";

// New Mexico wage withholding for wages paid in 2026.
// Every number below was read from publication FYI-104, "New Mexico Withholding Tax",
// Rev. 11/2025, "Effective January 1, 2026": the "New Mexico State Wage Withholding Tax
// Tables for Percentage Method of Withholding (For wages paid on or after January 1, 2026)",
// Tables 1-8 on pp. 5-8. The Department publishes one table per payroll period, so the
// pack keys the tables by pay periods per year and the formula applies the table for the
// employee's payroll period directly (no annualizing).
//
// Each row reads "Over `over` but not over `notOver`: `base` plus `rate` of excess over
// `over`". Wages not over the first row's `over` have zero withholding.
//
// Transcription checks made on 2026-11-29: (1) every per-period threshold equals the
// Table 7 annual threshold divided by the pay periods and rounded to the nearest dollar
// (nearest 10 cents in Table 8), and every base equals the annual base divided by the pay
// periods and rounded to the cent (357 of 357 figures); (2) Table 7 equals the annual
// tables in USDA National Finance Center bulletin NFC-26-1776874663.
//
// Known misprint in the publication: Table 3 (semi-monthly) prints its zero rows as
// "Not Over $304", "$608" and "$456" (the 2024 figures) while its first taxed rows start
// "Over $335", "$671" and "$503". The taxed rows agree with Table 7 (8,050 / 24 = 335.42,
// 16,100 / 24 = 670.83, 12,075 / 24 = 503.13), so wages up to $335 / $671 / $503 have zero
// withholding here.

module.exports = {
  stateCode: "NM",
  stateName: "NEW MEXICO",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "FYI-104 New Mexico Withholding Tax - Effective January 1, 2026",
      publisher: "New Mexico Taxation and Revenue Department",
      url: "https://klvg4oyd4j.execute-api.us-west-2.amazonaws.com/prod/PublicFiles/34821a9573ca43e7b06dfad20f5183fd/99f34f8c-568d-42ab-8569-659e31586239/FYI-104%202026.pdf",
      revision: "Rev. 11/2025",
      retrievedOn: "2026-11-29",
      pages: "pp. 2-4 (instructions and example), pp. 5-8 (Tables 1-8)",
    },
    {
      title: "Wage Withholding Tax (points employers to the New Mexico State Wage Withholding Tables in FYI-104)",
      publisher: "New Mexico Taxation and Revenue Department",
      url: "https://www.tax.newmexico.gov/businesses/wage-withholding-tax/",
      revision: "page as published on 2026-11-29",
      retrievedOn: "2026-11-29",
      pages: "web page",
    },
    {
      title: "New Mexico State Income Tax Withholding (bulletin NFC-26-1776874663) - cross-check only",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1776874663.htm",
      revision: "Published June 25, 2026, effective Pay Period 11, 2026",
      retrievedOn: "2026-11-29",
      pages: "web page (annual Single, Married and Head of Household tables)",
    },
  ],
  params: {
    publication: "FYI-104 Rev. 11/2025 (effective January 1, 2026)",
    // Which table each wizard filing status uses. New Mexico has no state certificate;
    // the employee completes a copy of the federal Form W-4 marked "For New Mexico State
    // Withholding Only". Married filing separately shares the W-4 "Single or Married filing
    // separately" box, and FYI-104 p. 4 requires the single rate whenever a married employee
    // elected the higher single rate for federal purposes.
    filingStatusTable: {
      single: "single",
      marriedSeparate: "single",
      marriedJoint: "married",
      headOfHousehold: "headOfHousehold",
    },
    // FYI-104 p. 4: flat rate for supplemental wages when federal withholding on them uses a
    // flat percent. Recorded for reference; this engine withholds on the aggregate method.
    supplementalFlatRate: 0.059,
    tables: {
      // Table 1 - WEEKLY payroll period (FYI-104 p. 5)
      52: {
        // (a) SINGLE person
        single: [
          { over: 155, notOver: 261, base: 0, rate: 0.015 },
          { over: 261, notOver: 395, base: 1.59, rate: 0.032 },
          { over: 395, notOver: 472, base: 5.89, rate: 0.032 },
          { over: 472, notOver: 645, base: 8.36, rate: 0.043 },
          { over: 645, notOver: 799, base: 15.8, rate: 0.043 },
          { over: 799, notOver: 1126, base: 22.41, rate: 0.047 },
          { over: 1126, notOver: 1434, base: 37.78, rate: 0.047 },
          { over: 1434, notOver: 4193, base: 52.24, rate: 0.049 },
          { over: 4193, notOver: null, base: 187.46, rate: 0.059 },
        ],
        // (b) MARRIED person
        married: [
          { over: 310, notOver: 463, base: 0, rate: 0.015 },
          { over: 463, notOver: 617, base: 2.31, rate: 0.032 },
          { over: 617, notOver: 790, base: 7.23, rate: 0.032 },
          { over: 790, notOver: 1098, base: 12.77, rate: 0.043 },
          { over: 1098, notOver: 1271, base: 26, rate: 0.043 },
          { over: 1271, notOver: 1963, base: 33.44, rate: 0.047 },
          { over: 1963, notOver: 2233, base: 65.98, rate: 0.047 },
          { over: 2233, notOver: 6367, base: 78.63, rate: 0.049 },
          { over: 6367, notOver: null, base: 281.23, rate: 0.059 },
        ],
        // (c) HEAD of HOUSEHOLD person
        headOfHousehold: [
          { over: 232, notOver: 386, base: 0, rate: 0.015 },
          { over: 386, notOver: 540, base: 2.31, rate: 0.032 },
          { over: 540, notOver: 713, base: 7.23, rate: 0.032 },
          { over: 713, notOver: 1021, base: 12.77, rate: 0.043 },
          { over: 1021, notOver: 1194, base: 26, rate: 0.043 },
          { over: 1194, notOver: 1886, base: 33.44, rate: 0.047 },
          { over: 1886, notOver: 2155, base: 65.98, rate: 0.047 },
          { over: 2155, notOver: 6290, base: 78.63, rate: 0.049 },
          { over: 6290, notOver: null, base: 281.23, rate: 0.059 },
        ],
      },
      // Table 2 - BI-WEEKLY payroll period (FYI-104 p. 5)
      26: {
        // (a) SINGLE person
        single: [
          { over: 310, notOver: 521, base: 0, rate: 0.015 },
          { over: 521, notOver: 790, base: 3.17, rate: 0.032 },
          { over: 790, notOver: 944, base: 11.79, rate: 0.032 },
          { over: 944, notOver: 1290, base: 16.71, rate: 0.043 },
          { over: 1290, notOver: 1598, base: 31.6, rate: 0.043 },
          { over: 1598, notOver: 2252, base: 44.83, rate: 0.047 },
          { over: 2252, notOver: 2867, base: 75.56, rate: 0.047 },
          { over: 2867, notOver: 8387, base: 104.48, rate: 0.049 },
          { over: 8387, notOver: null, base: 374.92, rate: 0.059 },
        ],
        // (b) MARRIED person
        married: [
          { over: 619, notOver: 927, base: 0, rate: 0.015 },
          { over: 927, notOver: 1235, base: 4.62, rate: 0.032 },
          { over: 1235, notOver: 1581, base: 14.46, rate: 0.032 },
          { over: 1581, notOver: 2196, base: 25.54, rate: 0.043 },
          { over: 2196, notOver: 2542, base: 52, rate: 0.043 },
          { over: 2542, notOver: 3927, base: 66.88, rate: 0.047 },
          { over: 3927, notOver: 4465, base: 131.96, rate: 0.047 },
          { over: 4465, notOver: 12735, base: 157.27, rate: 0.049 },
          { over: 12735, notOver: null, base: 562.46, rate: 0.059 },
        ],
        // (c) HEAD of HOUSEHOLD person
        headOfHousehold: [
          { over: 464, notOver: 772, base: 0, rate: 0.015 },
          { over: 772, notOver: 1080, base: 4.62, rate: 0.032 },
          { over: 1080, notOver: 1426, base: 14.46, rate: 0.032 },
          { over: 1426, notOver: 2041, base: 25.54, rate: 0.043 },
          { over: 2041, notOver: 2388, base: 52, rate: 0.043 },
          { over: 2388, notOver: 3772, base: 66.88, rate: 0.047 },
          { over: 3772, notOver: 4311, base: 131.96, rate: 0.047 },
          { over: 4311, notOver: 12580, base: 157.27, rate: 0.049 },
          { over: 12580, notOver: null, base: 562.46, rate: 0.059 },
        ],
      },
      // Table 3 - SEMI-MONTHLY payroll period (FYI-104 p. 6)
      24: {
        // (a) SINGLE person
        single: [
          { over: 335, notOver: 565, base: 0, rate: 0.015 },
          { over: 565, notOver: 856, base: 3.44, rate: 0.032 },
          { over: 856, notOver: 1023, base: 12.77, rate: 0.032 },
          { over: 1023, notOver: 1398, base: 18.1, rate: 0.043 },
          { over: 1398, notOver: 1731, base: 34.23, rate: 0.043 },
          { over: 1731, notOver: 2440, base: 48.56, rate: 0.047 },
          { over: 2440, notOver: 3106, base: 81.85, rate: 0.047 },
          { over: 3106, notOver: 9085, base: 113.19, rate: 0.049 },
          { over: 9085, notOver: null, base: 406.17, rate: 0.059 },
        ],
        // (b) MARRIED person
        married: [
          { over: 671, notOver: 1004, base: 0, rate: 0.015 },
          { over: 1004, notOver: 1338, base: 5, rate: 0.032 },
          { over: 1338, notOver: 1713, base: 15.67, rate: 0.032 },
          { over: 1713, notOver: 2379, base: 27.67, rate: 0.043 },
          { over: 2379, notOver: 2754, base: 56.33, rate: 0.043 },
          { over: 2754, notOver: 4254, base: 72.46, rate: 0.047 },
          { over: 4254, notOver: 4838, base: 142.96, rate: 0.047 },
          { over: 4838, notOver: 13796, base: 170.38, rate: 0.049 },
          { over: 13796, notOver: null, base: 609.33, rate: 0.059 },
        ],
        // (c) HEAD of HOUSEHOLD person
        headOfHousehold: [
          { over: 503, notOver: 836, base: 0, rate: 0.015 },
          { over: 836, notOver: 1170, base: 5, rate: 0.032 },
          { over: 1170, notOver: 1545, base: 15.67, rate: 0.032 },
          { over: 1545, notOver: 2211, base: 27.67, rate: 0.043 },
          { over: 2211, notOver: 2586, base: 56.33, rate: 0.043 },
          { over: 2586, notOver: 4086, base: 72.46, rate: 0.047 },
          { over: 4086, notOver: 4670, base: 142.96, rate: 0.047 },
          { over: 4670, notOver: 13628, base: 170.38, rate: 0.049 },
          { over: 13628, notOver: null, base: 609.33, rate: 0.059 },
        ],
      },
      // Table 4 - MONTHLY payroll period (FYI-104 p. 6)
      12: {
        // (a) SINGLE person
        single: [
          { over: 671, notOver: 1129, base: 0, rate: 0.015 },
          { over: 1129, notOver: 1713, base: 6.88, rate: 0.032 },
          { over: 1713, notOver: 2046, base: 25.54, rate: 0.032 },
          { over: 2046, notOver: 2796, base: 36.21, rate: 0.043 },
          { over: 2796, notOver: 3463, base: 68.46, rate: 0.043 },
          { over: 3463, notOver: 4879, base: 97.13, rate: 0.047 },
          { over: 4879, notOver: 6213, base: 163.71, rate: 0.047 },
          { over: 6213, notOver: 18171, base: 226.38, rate: 0.049 },
          { over: 18171, notOver: null, base: 812.33, rate: 0.059 },
        ],
        // (b) MARRIED person
        married: [
          { over: 1342, notOver: 2008, base: 0, rate: 0.015 },
          { over: 2008, notOver: 2675, base: 10, rate: 0.032 },
          { over: 2675, notOver: 3425, base: 31.33, rate: 0.032 },
          { over: 3425, notOver: 4758, base: 55.33, rate: 0.043 },
          { over: 4758, notOver: 5508, base: 112.67, rate: 0.043 },
          { over: 5508, notOver: 8508, base: 144.92, rate: 0.047 },
          { over: 8508, notOver: 9675, base: 285.92, rate: 0.047 },
          { over: 9675, notOver: 27592, base: 340.75, rate: 0.049 },
          { over: 27592, notOver: null, base: 1218.67, rate: 0.059 },
        ],
        // (c) HEAD of HOUSEHOLD person
        headOfHousehold: [
          { over: 1006, notOver: 1673, base: 0, rate: 0.015 },
          { over: 1673, notOver: 2340, base: 10, rate: 0.032 },
          { over: 2340, notOver: 3090, base: 31.33, rate: 0.032 },
          { over: 3090, notOver: 4423, base: 55.33, rate: 0.043 },
          { over: 4423, notOver: 5173, base: 112.67, rate: 0.043 },
          { over: 5173, notOver: 8173, base: 144.92, rate: 0.047 },
          { over: 8173, notOver: 9340, base: 285.92, rate: 0.047 },
          { over: 9340, notOver: 27256, base: 340.75, rate: 0.049 },
          { over: 27256, notOver: null, base: 1218.67, rate: 0.059 },
        ],
      },
      // Table 5 - QUARTERLY payroll period (FYI-104 p. 7)
      4: {
        // (a) SINGLE person
        single: [
          { over: 2013, notOver: 3388, base: 0, rate: 0.015 },
          { over: 3388, notOver: 5138, base: 20.63, rate: 0.032 },
          { over: 5138, notOver: 6138, base: 76.63, rate: 0.032 },
          { over: 6138, notOver: 8388, base: 108.63, rate: 0.043 },
          { over: 8388, notOver: 10388, base: 205.38, rate: 0.043 },
          { over: 10388, notOver: 14638, base: 291.38, rate: 0.047 },
          { over: 14638, notOver: 18638, base: 491.13, rate: 0.047 },
          { over: 18638, notOver: 54513, base: 679.13, rate: 0.049 },
          { over: 54513, notOver: null, base: 2437, rate: 0.059 },
        ],
        // (b) MARRIED person
        married: [
          { over: 4025, notOver: 6025, base: 0, rate: 0.015 },
          { over: 6025, notOver: 8025, base: 30, rate: 0.032 },
          { over: 8025, notOver: 10275, base: 94, rate: 0.032 },
          { over: 10275, notOver: 14275, base: 166, rate: 0.043 },
          { over: 14275, notOver: 16525, base: 338, rate: 0.043 },
          { over: 16525, notOver: 25525, base: 434.75, rate: 0.047 },
          { over: 25525, notOver: 29025, base: 857.75, rate: 0.047 },
          { over: 29025, notOver: 82775, base: 1022.25, rate: 0.049 },
          { over: 82775, notOver: null, base: 3656, rate: 0.059 },
        ],
        // (c) HEAD of HOUSEHOLD person
        headOfHousehold: [
          { over: 3019, notOver: 5019, base: 0, rate: 0.015 },
          { over: 5019, notOver: 7019, base: 30, rate: 0.032 },
          { over: 7019, notOver: 9269, base: 94, rate: 0.032 },
          { over: 9269, notOver: 13269, base: 166, rate: 0.043 },
          { over: 13269, notOver: 15519, base: 338, rate: 0.043 },
          { over: 15519, notOver: 24519, base: 434.75, rate: 0.047 },
          { over: 24519, notOver: 28019, base: 857.75, rate: 0.047 },
          { over: 28019, notOver: 81769, base: 1022.25, rate: 0.049 },
          { over: 81769, notOver: null, base: 3656, rate: 0.059 },
        ],
      },
      // Table 6 - SEMI-ANNUAL payroll period (FYI-104 p. 7)
      2: {
        // (a) SINGLE person
        single: [
          { over: 4025, notOver: 6775, base: 0, rate: 0.015 },
          { over: 6775, notOver: 10275, base: 41.25, rate: 0.032 },
          { over: 10275, notOver: 12275, base: 153.25, rate: 0.032 },
          { over: 12275, notOver: 16775, base: 217.25, rate: 0.043 },
          { over: 16775, notOver: 20775, base: 410.75, rate: 0.043 },
          { over: 20775, notOver: 29275, base: 582.75, rate: 0.047 },
          { over: 29275, notOver: 37275, base: 982.25, rate: 0.047 },
          { over: 37275, notOver: 109025, base: 1358.25, rate: 0.049 },
          { over: 109025, notOver: null, base: 4874, rate: 0.059 },
        ],
        // (b) MARRIED person
        married: [
          { over: 8050, notOver: 12050, base: 0, rate: 0.015 },
          { over: 12050, notOver: 16050, base: 60, rate: 0.032 },
          { over: 16050, notOver: 20550, base: 188, rate: 0.032 },
          { over: 20550, notOver: 28550, base: 332, rate: 0.043 },
          { over: 28550, notOver: 33050, base: 676, rate: 0.043 },
          { over: 33050, notOver: 51050, base: 869.5, rate: 0.047 },
          { over: 51050, notOver: 58050, base: 1715.5, rate: 0.047 },
          { over: 58050, notOver: 165550, base: 2044.5, rate: 0.049 },
          { over: 165550, notOver: null, base: 7312, rate: 0.059 },
        ],
        // (c) HEAD of HOUSEHOLD person
        headOfHousehold: [
          { over: 6038, notOver: 10038, base: 0, rate: 0.015 },
          { over: 10038, notOver: 14038, base: 60, rate: 0.032 },
          { over: 14038, notOver: 18538, base: 188, rate: 0.032 },
          { over: 18538, notOver: 26538, base: 332, rate: 0.043 },
          { over: 26538, notOver: 31038, base: 676, rate: 0.043 },
          { over: 31038, notOver: 49038, base: 869.5, rate: 0.047 },
          { over: 49038, notOver: 56038, base: 1715.5, rate: 0.047 },
          { over: 56038, notOver: 163538, base: 2044.5, rate: 0.049 },
          { over: 163538, notOver: null, base: 7312, rate: 0.059 },
        ],
      },
      // Table 7 - ANNUAL payroll period (FYI-104 p. 8)
      1: {
        // (a) SINGLE person
        single: [
          { over: 8050, notOver: 13550, base: 0, rate: 0.015 },
          { over: 13550, notOver: 20550, base: 82.5, rate: 0.032 },
          { over: 20550, notOver: 24550, base: 306.5, rate: 0.032 },
          { over: 24550, notOver: 33550, base: 434.5, rate: 0.043 },
          { over: 33550, notOver: 41550, base: 821.5, rate: 0.043 },
          { over: 41550, notOver: 58550, base: 1165.5, rate: 0.047 },
          { over: 58550, notOver: 74550, base: 1964.5, rate: 0.047 },
          { over: 74550, notOver: 218050, base: 2716.5, rate: 0.049 },
          { over: 218050, notOver: null, base: 9748, rate: 0.059 },
        ],
        // (b) MARRIED person
        married: [
          { over: 16100, notOver: 24100, base: 0, rate: 0.015 },
          { over: 24100, notOver: 32100, base: 120, rate: 0.032 },
          { over: 32100, notOver: 41100, base: 376, rate: 0.032 },
          { over: 41100, notOver: 57100, base: 664, rate: 0.043 },
          { over: 57100, notOver: 66100, base: 1352, rate: 0.043 },
          { over: 66100, notOver: 102100, base: 1739, rate: 0.047 },
          { over: 102100, notOver: 116100, base: 3431, rate: 0.047 },
          { over: 116100, notOver: 331100, base: 4089, rate: 0.049 },
          { over: 331100, notOver: null, base: 14624, rate: 0.059 },
        ],
        // (c) HEAD of HOUSEHOLD person
        headOfHousehold: [
          { over: 12075, notOver: 20075, base: 0, rate: 0.015 },
          { over: 20075, notOver: 28075, base: 120, rate: 0.032 },
          { over: 28075, notOver: 37075, base: 376, rate: 0.032 },
          { over: 37075, notOver: 53075, base: 664, rate: 0.043 },
          { over: 53075, notOver: 62075, base: 1352, rate: 0.043 },
          { over: 62075, notOver: 98075, base: 1739, rate: 0.047 },
          { over: 98075, notOver: 112075, base: 3431, rate: 0.047 },
          { over: 112075, notOver: 327075, base: 4089, rate: 0.049 },
          { over: 327075, notOver: null, base: 14624, rate: 0.059 },
        ],
      },
      // Table 8 - DAILY or MISCELLANEOUS payroll period (FYI-104 p. 8)
      260: {
        // (a) SINGLE person
        single: [
          { over: 31, notOver: 52.1, base: 0, rate: 0.015 },
          { over: 52.1, notOver: 79, base: 0.32, rate: 0.032 },
          { over: 79, notOver: 94.4, base: 1.18, rate: 0.032 },
          { over: 94.4, notOver: 129, base: 1.67, rate: 0.043 },
          { over: 129, notOver: 159.8, base: 3.16, rate: 0.043 },
          { over: 159.8, notOver: 225.2, base: 4.48, rate: 0.047 },
          { over: 225.2, notOver: 286.7, base: 7.56, rate: 0.047 },
          { over: 286.7, notOver: 838.7, base: 10.45, rate: 0.049 },
          { over: 838.7, notOver: null, base: 37.49, rate: 0.059 },
        ],
        // (b) MARRIED person
        married: [
          { over: 61.9, notOver: 92.7, base: 0, rate: 0.015 },
          { over: 92.7, notOver: 123.5, base: 0.46, rate: 0.032 },
          { over: 123.5, notOver: 158.1, base: 1.45, rate: 0.032 },
          { over: 158.1, notOver: 219.6, base: 2.55, rate: 0.043 },
          { over: 219.6, notOver: 254.2, base: 5.2, rate: 0.043 },
          { over: 254.2, notOver: 392.7, base: 6.69, rate: 0.047 },
          { over: 392.7, notOver: 446.5, base: 13.2, rate: 0.047 },
          { over: 446.5, notOver: 1273.5, base: 15.73, rate: 0.049 },
          { over: 1273.5, notOver: null, base: 56.25, rate: 0.059 },
        ],
        // (c) HEAD of HOUSEHOLD person
        headOfHousehold: [
          { over: 46.4, notOver: 77.2, base: 0, rate: 0.015 },
          { over: 77.2, notOver: 108, base: 0.46, rate: 0.032 },
          { over: 108, notOver: 142.6, base: 1.45, rate: 0.032 },
          { over: 142.6, notOver: 204.1, base: 2.55, rate: 0.043 },
          { over: 204.1, notOver: 238.8, base: 5.2, rate: 0.043 },
          { over: 238.8, notOver: 377.2, base: 6.69, rate: 0.047 },
          { over: 377.2, notOver: 431.1, base: 13.2, rate: 0.047 },
          { over: 431.1, notOver: 1258, base: 15.73, rate: 0.049 },
          { over: 1258, notOver: null, base: 56.25, rate: 0.059 },
        ],
      },
    },
  },
};
