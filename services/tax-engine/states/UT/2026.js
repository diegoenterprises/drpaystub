"use strict";

// Utah income tax withholding - wages paid in 2026.
//
// Utah revised its withholding schedules during 2026, so this file exports two rule packs:
//
//   1. effectiveFrom 2026-01-01: Publication 14 (Rev. 4/25), "effective for pay periods
//      beginning on or after June 1, 2025" - rate 4.5%. Still in force on January 1, 2026.
//   2. effectiveFrom 2026-06-01: Publication 14 (Rev. 4/26), "effective for pay periods
//      beginning on or after June 1, 2026" - rate 4.45% (S.B. 60, 2026 General Session).
//
// IMPORTANT: Utah keys the change to the date the PAY PERIOD BEGINS, not the payment date.
// A pay period that began before June 1, 2026 and is paid on or after June 1 still uses the
// first pack. `effectiveBasis` records that so the caller can select by period start date
// when it knows it.
//
// Every number was read on 2026-11-29 from the two publications (Utah Schedules 1-8,
// pages 9-10), each read twice, and checked against the annual figures in the USDA
// National Finance Center bulletins. Money is whole dollars as printed, rates are decimal
// fractions.

const PUBLISHER = "Utah State Tax Commission";

const NFC_CROSS_CHECK_2025 = {
  title: "Utah State Income Tax Withholding (bulletin NFC-25-1750089394, cross-check only)",
  publisher: "USDA National Finance Center",
  url: "https://help.nfc.usda.gov/bulletins/2025/1750089394.htm",
  revision: "Published 2025-06-25",
  retrievedOn: "2026-11-29",
  pages: "annual formula: 4.50%, base allowance $450 / $900, thresholds $9,107 / $18,213",
};

const NFC_CROSS_CHECK_2026 = {
  title: "Utah State Income Tax Withholding (bulletin NFC-26-1782763921, cross-check only)",
  publisher: "USDA National Finance Center",
  url: "https://help.nfc.usda.gov/bulletins/2026/1782763921.htm",
  revision: "Published 2026-07-06",
  retrievedOn: "2026-11-29",
  pages: "annual formula: 4.45%, base allowance $485 / $970, thresholds $9,348 / $18,696",
};

module.exports = [
  {
    stateCode: "UT",
    stateName: "UTAH",
    taxYear: 2026,
    effectiveFrom: "2026-01-01",
    effectiveTo: "2026-05-31",
    effectiveBasis: "pay periods beginning on or after 2025-06-01 and before 2026-06-01",
    status: "official",
    hasWageIncomeTax: true,
    sources: [
      {
        title: "Publication 14, Withholding Tax Guide (Utah Withholding Schedules)",
        publisher: PUBLISHER,
        url: "https://files.tax.utah.gov/tax/forms/2025/pub-14.pdf",
        revision: "Rev. 4/25 (tables effective for pay periods beginning on or after June 1, 2025)",
        retrievedOn: "2026-11-29",
        pages: "p. 8 (instructions), pp. 9-10 (Utah Schedules 1-8), p. 11 (examples), pp. 12-15 (tables)",
      },
      NFC_CROSS_CHECK_2025,
    ],
    params: {
      // Schedule line 2: "Multiply line 1 by .045 (4.5%)"
      rate: 0.045,
      // Schedule line 5: "Multiply line 4 by .013 (1.3%)"
      phaseOutRate: 0.013,
      // The publication's examples show every line in whole dollars.
      roundLinesToWholeDollars: true,
      // Schedule line 3 (base allowance) and line 4 (amount subtracted from wages).
      schedules: {
        52: { schedule: 1, name: "weekly", baseAllowance: { single: 9, married: 17 }, threshold: { single: 175, married: 350 } },
        26: { schedule: 2, name: "biweekly", baseAllowance: { single: 17, married: 35 }, threshold: { single: 350, married: 701 } },
        24: { schedule: 3, name: "semimonthly", baseAllowance: { single: 19, married: 38 }, threshold: { single: 379, married: 759 } },
        12: { schedule: 4, name: "monthly", baseAllowance: { single: 38, married: 75 }, threshold: { single: 759, married: 1518 } },
        4: { schedule: 5, name: "quarterly", baseAllowance: { single: 113, married: 225 }, threshold: { single: 2277, married: 4553 } },
        2: { schedule: 6, name: "semiannual", baseAllowance: { single: 225, married: 450 }, threshold: { single: 4554, married: 9107 } },
        1: { schedule: 7, name: "annual", baseAllowance: { single: 450, married: 900 }, threshold: { single: 9107, married: 18213 } },
        260: { schedule: 8, name: "daily or miscellaneous", baseAllowance: { single: 2, married: 3 }, threshold: { single: 35, married: 70 } },
      },
    },
  },
  {
    stateCode: "UT",
    stateName: "UTAH",
    taxYear: 2026,
    effectiveFrom: "2026-06-01",
    effectiveBasis: "pay periods beginning on or after 2026-06-01",
    status: "official",
    hasWageIncomeTax: true,
    sources: [
      {
        title: "Publication 14, Withholding Tax Guide (Utah Withholding Schedules)",
        publisher: PUBLISHER,
        url: "https://files.tax.utah.gov/tax/forms/pubs/pub-14.pdf",
        revision: "Rev. 4/26 (tables effective for pay periods beginning on or after June 1, 2026)",
        retrievedOn: "2026-11-29",
        pages: "p. 8 (instructions), pp. 9-10 (Utah Schedules 1-8), p. 11 (examples), pp. 12-15 (tables)",
      },
      NFC_CROSS_CHECK_2026,
    ],
    params: {
      // Schedule line 2: "Multiply line 1 by .0445 (4.45%)"
      rate: 0.0445,
      // Schedule line 5: "Multiply line 4 by .013 (1.3%)"
      phaseOutRate: 0.013,
      // The publication's examples show every line in whole dollars.
      roundLinesToWholeDollars: true,
      // Schedule line 3 (base allowance) and line 4 (amount subtracted from wages).
      schedules: {
        52: { schedule: 1, name: "weekly", baseAllowance: { single: 9, married: 19 }, threshold: { single: 180, married: 360 } },
        26: { schedule: 2, name: "biweekly", baseAllowance: { single: 19, married: 37 }, threshold: { single: 360, married: 719 } },
        24: { schedule: 3, name: "semimonthly", baseAllowance: { single: 20, married: 40 }, threshold: { single: 390, married: 779 } },
        12: { schedule: 4, name: "monthly", baseAllowance: { single: 40, married: 81 }, threshold: { single: 779, married: 1558 } },
        4: { schedule: 5, name: "quarterly", baseAllowance: { single: 121, married: 243 }, threshold: { single: 2337, married: 4674 } },
        2: { schedule: 6, name: "semiannual", baseAllowance: { single: 243, married: 485 }, threshold: { single: 4674, married: 9348 } },
        1: { schedule: 7, name: "annual", baseAllowance: { single: 485, married: 970 }, threshold: { single: 9348, married: 18696 } },
        260: { schedule: 8, name: "daily or miscellaneous", baseAllowance: { single: 2, married: 4 }, threshold: { single: 36, married: 72 } },
      },
    },
  },
];
