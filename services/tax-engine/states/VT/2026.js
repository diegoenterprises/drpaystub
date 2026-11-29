"use strict";

// VERMONT — state income tax withholding, wages paid in 2026.
//
// PROVISIONAL - NOT CERTIFIED AGAINST THE PRIMARY SOURCE. STATE REPORTED BLOCKED.
//
// The official source is Vermont Department of Taxes publication GB-1210,
// "2026 Income Tax Withholding Instructions, Tables, and Charts" (dated
// 12/01/25, effective January 1 through December 31, 2026). The Department's
// site returned an error for every file in its documents folder on 2026-11-29,
// so that booklet was not read. The numbers below were read from the USDA
// National Finance Center's reproduction of the Vermont formula, bulletin
// NFC-26-1780320782 (published June 9, 2026). They are internally consistent
// (each base amount equals the tax accumulated through the lower rows), but no
// Vermont page carrying them could be read. `unverifiedParams` lists what a
// person must compare with GB-1210-2026 before this pack is treated as
// certified. See docs/certification/states/VT.md.

const VERIFICATION_NOTICE =
  "Vermont: the 2026 allowance value and tax tables were read from the USDA National Finance Center bulletin " +
  "NFC-26-1780320782, not from Vermont publication GB-1210 (2026), which could not be opened. " +
  "They still need to be confirmed against GB-1210. Amounts are rounded to the nearest cent.";

module.exports = {
  stateCode: "VT",
  stateName: "VERMONT",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Vermont State Income Tax Withholding, bulletin NFC-26-1780320782 (source of every number in this pack)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1780320782.htm",
      revision: "Published June 9, 2026 (NFC applied it from Pay Period 09, 2026)",
      retrievedOn: "2026-11-29",
      pages: "Withholding formula steps 1-8; Single or Head of Household table; Married table",
    },
    {
      title: "GB-1210, 2026 Income Tax Withholding Instructions, Tables, and Charts (primary source, NOT read: the file returned an error on every attempt)",
      publisher: "Vermont Department of Taxes",
      url: "https://tax.vermont.gov/sites/tax/files/documents/GB-1210-2026.pdf",
      revision: "Dated 12/01/25, effective 01/01/2026 through 12/31/2026 (dates as reported by Bloomberg Tax, December 23, 2025)",
      retrievedOn: "2026-11-29",
      pages: "Not read",
    },
    {
      title: "Vermont Department of Taxes document listing (shows GB-1210-2026.pdf, 968.79 KB, and 2026 VT Tax Tables)",
      publisher: "Vermont Department of Taxes",
      url: "https://tax.vermont.gov/documents?page=435&tid=All",
      revision: "Page as of 2026-11-29",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "GB-1210, 2021 Income Tax Withholding Instructions, Tables, and Charts (method and worked example only, no 2021 number is used)",
      publisher: "Vermont Department of Taxes",
      url: "https://tax.vermont.gov/tax/sites/tax/files/documents/GB-1210.pdf",
      revision: "Effective 01/01/2021, expires 12/31/2021",
      retrievedOn: "2026-11-29",
      pages: "Vermont Percentage Method Withholding Tables, allowance values, worked example",
    },
    {
      title: "Withholding instructions (web page)",
      publisher: "Vermont Department of Taxes",
      url: "https://tax.vermont.gov/business-and-corp/withholding-tax/instructions",
      revision: "Page as of 2026-11-29",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
  ],

  // What a person still has to compare with GB-1210-2026.
  unverifiedParams: {
    allowanceValue: "$5,400 a year per withholding allowance (NFC-26-1780320782 only)",
    "rateSchedules.S":
      "0% to $3,925; 3.35% to $54,675; $1,700.13 + 6.60% to $126,775; $6,458.73 + 7.60% to $260,225; $16,600.93 + 8.75% above (NFC-26-1780320782 only)",
    "rateSchedules.M":
      "0% to $11,775; 3.35% to $96,475; $2,837.45 + 6.60% to $216,525; $10,760.75 + 7.60% to $323,825; $18,915.55 + 8.75% above (NFC-26-1780320782 only)",
    perPeriodTables:
      "GB-1210 prints one table per payroll period with whole-dollar thresholds. The 2026 per-period tables were not read. The module annualizes and can differ from them by a few cents.",
    rounding: "GB-1210-2026's rounding sentence, if any, was not read (the 2021 edition has none). Nearest cent is applied.",
    certificateDefaults:
      "Form W-4VT was not read. The status boxes, the table a married-filing-separately employee uses and the allowance worksheet lines follow CONTRACT.md's default policy, not the form.",
  },

  params: {
    verificationNotice: VERIFICATION_NOTICE,

    // Annual value of one withholding allowance.
    allowanceValue: 5400,

    // Annual percentage method tables: "over / but not over / base + rate of excess over".
    // S: single or head of household. M: married.
    rateSchedules: {
      S: [
        { over: 0, base: 0, rate: 0 },
        { over: 3925, base: 0, rate: 0.0335 },
        { over: 54675, base: 1700.13, rate: 0.066 },
        { over: 126775, base: 6458.73, rate: 0.076 },
        { over: 260225, base: 16600.93, rate: 0.0875 },
      ],
      M: [
        { over: 0, base: 0, rate: 0 },
        { over: 11775, base: 0, rate: 0.0335 },
        { over: 96475, base: 2837.45, rate: 0.066 },
        { over: 216525, base: 10760.75, rate: 0.076 },
        { over: 323825, base: 18915.55, rate: 0.0875 },
      ],
    },

    // Form W-4VT was not read: these follow CONTRACT.md's default policy.
    certificateDefaults: {
      selfAllowances: 1,
      spouseAllowances: 1,
      perDependentAllowances: 1,
    },
  },
};
