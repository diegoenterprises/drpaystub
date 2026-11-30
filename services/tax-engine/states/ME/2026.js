"use strict";

// MAINE — state income tax withholding, wages paid in 2026.
//
// Maine Revenue Services (MRS) issued the 2026 "Withholding Tables for
// Individual Income Tax" booklet twice:
//   * Revised: October 2025 — in force from January 1, 2026;
//   * Revised: August 2026 — "REVISED - to reflect the increased Maine standard
//     deduction amounts and the new income tax surcharge". The MRS Maine Tax
//     Alert of August 2026 (Vol. 36, Issue 10) announced the revised tables and
//     told employers to discard previous copies. Neither document prints a day
//     of the month, so the second pack starts on the first day of the month of
//     publication (see docs/certification/states/ME.md, "Mid-year change").
// Every number was read on 2026-11-29 from the documents listed in `sources`.

const PUBLISHER = "Maine Revenue Services";

// Form W-4ME (Revised December 2025), Personal Allowances Worksheet lines A-D.
const certificateDefaults = Object.freeze({
  selfAllowances: 1, // line A
  spouseAllowances: 1, // line B (married filing jointly)
  headOfHouseholdAllowances: 1, // line C
  perDependentAllowances: 1, // line D
});

// Percentage method Step 5 rate schedules ("less than" / "but less than" /
// "or more" rows, so a boundary amount belongs to the higher row). Identical in
// both 2026 editions of the booklet.
const rateSchedules = Object.freeze({
  S: [
    { over: 0, base: 0, rate: 0.058 },
    { over: 27400, base: 1589, rate: 0.0675 },
    { over: 64850, base: 4117, rate: 0.0715 },
  ],
  M: [
    { over: 0, base: 0, rate: 0.058 },
    { over: 54850, base: 3181, rate: 0.0675 },
    { over: 129750, base: 8237, rate: 0.0715 },
  ],
});

const w4me = {
  title: "Form W-4ME, Employee's Maine Withholding Allowance Certificate (2026)",
  publisher: PUBLISHER,
  url: "https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_form_w-4me_fillable.pdf",
  revision: "Revised: December 2025",
  retrievedOn: "2026-11-29",
  pages: "line 3 status boxes, Personal Allowances Worksheet lines A-E, employer instructions",
};

module.exports = [
  {
    stateCode: "ME",
    stateName: "MAINE",
    taxYear: 2026,
    effectiveFrom: "2026-01-01",
    status: "official",
    hasWageIncomeTax: true,
    sources: [
      {
        title: "Withholding Tables for Individual Income Tax, 2026",
        publisher: PUBLISHER,
        url: "https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_wh_tab_instr.pdf",
        revision: "Revised: October 2025",
        retrievedOn: "2026-11-29",
        pages:
          "Percentage Method Steps 1-6, rate schedules, Examples 1-3; wage bracket table SINGLE - WEEKLY",
      },
      w4me,
      {
        title: "Maine State Income Tax Withholding, bulletin NFC-26-1771620053 (cross-check only)",
        publisher: "USDA National Finance Center",
        url: "https://help.nfc.usda.gov/bulletins/2026/1771620053.htm",
        revision: "Published March 13, 2026",
        retrievedOn: "2026-11-29",
        pages: "entire bulletin",
      },
    ],
    params: {
      // Step 2: value of one withholding allowance.
      allowanceValue: 5300,
      // Step 3: Maine standard deduction for withholding purposes. Full amount
      // at or below phaseOutStart, zero at or above phaseOutEnd, otherwise
      // amount x (phaseOutEnd - annualized wages) / (phaseOutEnd - phaseOutStart).
      standardDeduction: {
        S: { amount: 12450, phaseOutStart: 102250, phaseOutEnd: 177250 },
        M: { amount: 27750, phaseOutStart: 204550, phaseOutEnd: 354550 },
      },
      rateSchedules,
      // No income tax surcharge in the October 2025 edition.
      surcharge: null,
      certificateDefaults,
    },
  },
  {
    stateCode: "ME",
    stateName: "MAINE",
    taxYear: 2026,
    effectiveFrom: "2026-08-01",
    status: "official",
    hasWageIncomeTax: true,
    sources: [
      {
        title: "Withholding Tables for Individual Income Tax, 2026 (revised edition)",
        publisher: PUBLISHER,
        url: "https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_wh_tab_instr_August2026.pdf",
        revision: "Revised: August 2026",
        retrievedOn: "2026-11-29",
        pages:
          "Percentage Method Steps 1-6, rate schedules with Note (1) income tax surcharge, Examples 1-3. The maine.gov file would not load on 2026-11-29; the text was read from the copy listed next.",
      },
      {
        title:
          "Copy of the MRS booklet \"Withholding Tables for Individual Income Tax, 2026\" (Revised: August 2026) as redistributed by Wolters Kluwer CCH",
        publisher: "Maine Revenue Services (copy hosted by Wolters Kluwer CCH)",
        url: "https://prod.resource.cch.com/docmedia/attach/WKUS-TAL-DOCS-PHC/12/Maine%202026%20(updated)%20Withholding%20Tables.pdf",
        revision: "Revised: August 2026",
        retrievedOn: "2026-11-29",
        pages: "Percentage Method Steps 1-6, rate schedules with Note (1), Examples 1-3",
      },
      {
        title: "Maine Tax Alert, August 2026, Volume 36, Issue 10 (revised 2026 withholding tables published)",
        publisher: PUBLISHER,
        url: "https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/ta_august2026_vol36_iss10.pdf",
        revision: "August 2026",
        retrievedOn: "2026-11-29",
        pages: "p. 1",
      },
      {
        title: "State of Maine 2026 Individual Income Tax Rates (surcharge thresholds, basic standard deduction, personal exemption)",
        publisher: PUBLISHER,
        url: "https://www.maine.gov/revenue/sites/maine.gov.revenue/files/2026-05/ind_tax_rate_sched_2026_rev.pdf",
        revision: "Revised May 20, 2026",
        retrievedOn: "2026-11-29",
        pages: "p. 1",
      },
      w4me,
      {
        title: "Maine State Income Tax Withholding, bulletin NFC-26-1787745725 (cross-check only)",
        publisher: "USDA National Finance Center",
        url: "https://help.nfc.usda.gov/bulletins/2026/1787745725.htm",
        revision: "Published September 23, 2026",
        retrievedOn: "2026-11-29",
        pages: "entire bulletin",
      },
    ],
    params: {
      // Step 2: value of one withholding allowance (unchanged).
      allowanceValue: 5300,
      // Step 3: increased standard deduction amounts; thresholds unchanged.
      standardDeduction: {
        S: { amount: 12850, phaseOutStart: 102250, phaseOutEnd: 177250 },
        M: { amount: 28550, phaseOutStart: 204550, phaseOutEnd: 354550 },
      },
      rateSchedules,
      // Note (1): the Step 5 tax "is increased by a surcharge of 2% on the
      // portion of the taxpayer's annualized income greater than $1,000,000 for
      // single taxpayers, or $1,500,000 for married taxpayers".
      surcharge: { rate: 0.02, threshold: { S: 1000000, M: 1500000 } },
      certificateDefaults,
    },
  },
];
