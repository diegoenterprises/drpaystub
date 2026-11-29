"use strict";

// Wisconsin withholding rule pack for wages paid in 2026.
//
// In force: Publication W-166, Withholding Tax Guide, "Effective for Withholding
// Periods Beginning on or After January 1, 2022" (current edition 1/26). Wisconsin
// has not revised its withholding tables or alternate method since January 1, 2022:
// the Withholding Tax Updates of October 2025 (2025-1) and October 2026 (2026-1)
// both state that there are "no plans to change the withholding tax rates", even
// though the statutory income tax brackets changed in 2025. One pack covers 2026.
//
// PROVISIONAL - NOT YET CERTIFIED AGAINST THE PRIMARY PAGE
// W-166 is a long PDF and the fetch tool returned its text only through p. 23; the
// "Alternate Method of Withholding Wisconsin Income Tax" is on p. 26 and the
// wage-bracket tables follow it. The numbers below were therefore read (three times,
// from two NFC URLs, with identical results) from the USDA National Finance Center's
// reproduction of that method, bulletin TAXES 22-10 (published March 8, 2022, for the
// tables effective January 1, 2022; still the Wisconsin entry on NFC's tax map).
// They are internally consistent (each deduction reaches zero exactly at the printed
// upper limit; each base amount equals the tax accumulated through the lower
// brackets), but no Wisconsin Department of Revenue page carrying these numbers
// could be read, and no official worked example or table cell was available to test
// against. `unverifiedParams` lists what a person must compare with W-166 p. 26
// before this pack is treated as certified.

const VERIFICATION_NOTICE =
  "Wisconsin: formula numbers were read from the USDA National Finance Center reproduction (TAXES 22-10) of the " +
  "Publication W-166 alternate method; the W-166 formula page (p. 26) and its rounding rule were not machine-readable " +
  "and still need to be confirmed. Amounts are rounded to the nearest cent.";

module.exports = {
  stateCode: "WI",
  stateName: "WISCONSIN",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title:
        "Publication W-166, Withholding Tax Guide, Effective for Withholding Periods Beginning on or After January 1, 2022",
      publisher: "Wisconsin Department of Revenue",
      url: "https://www.revenue.wi.gov/DOR%20Publications/pb166.pdf",
      revision: "Publication W-166 (1/26)",
      retrievedOn: "2026-11-29",
      pages:
        "Cover, table of contents and pp. 5-23 read. NOT read: p. 24 (supplemental wages), p. 25 Wisconsin Income Tax Withholding Methods, p. 26 Alternate Method of Withholding Wisconsin Income Tax, and the wage-bracket tables.",
    },
    {
      title: "TAXES 22-10, Wisconsin State Income Tax Withholding (reproduction of the W-166 alternate method effective January 1, 2022)",
      publisher: "USDA National Finance Center",
      url: "https://www.nfc.usda.gov/Publications/HR_Payroll/Taxes/Bulletins/2022/TAXES-22-10.htm",
      revision: "Published March 8, 2022 (effective Pay Period 04, 2022)",
      retrievedOn: "2026-11-29",
      pages: "Withholding formula steps 1-8; standard deduction tables; exemption allowance; tax rate table",
    },
    {
      title: "Wisconsin State Income Tax Withholding (the same bulletin as linked from NFC's current tax map)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2022/1646766842.htm?taxmap=true",
      revision: "NFC-22-1646766842, published March 8, 2022 (effective Pay Period 04, 2022)",
      retrievedOn: "2026-11-29",
      pages: "Steps 5-7 (third reading, identical figures)",
    },
    {
      title: "Wisconsin Withholding Tax Update 2026-1 (\"no plans to change the withholding tax rates\")",
      publisher: "Wisconsin Department of Revenue",
      url: "https://www.revenue.wi.gov/WithholdingTaxUpdate/26-1.pdf",
      revision: "October 2026 (laws enacted as of October 30, 2026)",
      retrievedOn: "2026-11-29",
      pages: "Withholding tax rates section",
    },
    {
      title: "Wisconsin Withholding Tax Update 2025-1 (\"no plans to change the withholding tax rates\")",
      publisher: "Wisconsin Department of Revenue",
      url: "https://www.revenue.wi.gov/WithholdingTaxUpdate/25-1.pdf",
      revision: "October 2025 (laws enacted as of October 30, 2025)",
      retrievedOn: "2026-11-29",
      pages: "Withholding tax rates section",
    },
    {
      title: "Wisconsin Withholding Tax Update 2021-1, \"Withholding Tax Tables Revised Starting January 1, 2022\" (Method B discontinued)",
      publisher: "Wisconsin Department of Revenue",
      url: "https://www.revenue.wi.gov/WithholdingTaxUpdate/21-1.pdf",
      revision: "November 2021",
      retrievedOn: "2026-11-29",
      pages: "p. 2",
    },
    {
      title: "Form WT-4, Employee's Wisconsin Withholding Exemption Certificate/New Hire Reporting",
      publisher: "Wisconsin Department of Revenue",
      url: "https://www.revenue.wi.gov/TaxForms2017through2019/w-204f.pdf",
      revision: "W-204 (R. 8-23)",
      retrievedOn: "2026-11-29",
      pages: "Marital status boxes; lines 1(a)-(d), 2, 3; instructions",
    },
    {
      title: "Withholding Calculator (states that it is based on the alternate method in Publication W-166, periods beginning on or after January 1, 2022)",
      publisher: "Wisconsin Department of Revenue",
      url: "https://revenue.wi.gov/Pages/Apps/Withholding-Calculator.aspx",
      revision: "Page as of 2026-11-29",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
  ],

  // What still has to be compared with Publication W-166 (1/26) p. 26 by a person.
  unverifiedParams: {
    "deductions.single": "maximum $6,702; reduced by 12% of annual gross earnings over $17,780; zero over $73,630 (NFC TAXES 22-10 only)",
    "deductions.married":
      "maximum $9,461; reduced by 20% of annual gross earnings over $25,727; zero over $73,032 (NFC TAXES 22-10 only; NFC prints the heading \"Single\" above both tables, so the married assignment is inferred from the bulletin's summary)",
    exemptionAmount: "$400 per Form WT-4 exemption, subtracted from annual net earnings (NFC TAXES 22-10 only)",
    rateSchedule:
      "3.54% to $12,760; $451.70 + 4.65% to $25,520; $1,045.04 + 5.30% to $280,950; $14,582.83 + 7.65% above (NFC TAXES 22-10 only)",
    rounding: "W-166's rounding sentence was not read; nearest cent is applied",
    dailyPayPeriods: "W-166's payroll-period count for daily pay was not read; 260 is applied",
  },

  params: {
    verificationNotice: VERIFICATION_NOTICE,

    // Step 2: deduction = maximum - phaseOutRate x (annual gross earnings - phaseOutStart),
    // never above the maximum and never below zero.
    deductions: {
      single: { maximum: 6702, phaseOutStart: 17780, phaseOutRate: 0.12, zeroAbove: 73630 },
      married: { maximum: 9461, phaseOutStart: 25727, phaseOutRate: 0.2, zeroAbove: 73032 },
    },

    // Step 4: dollars per exemption claimed on Form WT-4.
    exemptionAmount: 400,

    // Step 5: annual tax = base + rate x (annual net taxable earnings - over).
    rateSchedule: [
      { over: 0, base: 0, rate: 0.0354 },
      { over: 12760, base: 451.7, rate: 0.0465 },
      { over: 25520, base: 1045.04, rate: 0.053 },
      { over: 280950, base: 14582.83, rate: 0.0765 },
    ],
  },
};
