"use strict";

// Kansas withholding rule pack for wages PAID in 2026.
//
// Kansas has not reissued its withholding tables since the 2024 special
// session (Senate Bill 1). The tables in force for 2026 are the ones the
// Department of Revenue published "for wages paid on and after July 1, 2024"
// in the Kansas Withholding Tax Guide, KW-100 (Rev. 10-24). Every number below
// was read on 2026-11-29 from that guide (HTML and PDF editions) and from the
// Department's stand-alone "Tables for Percentage Method of Kansas
// Withholding"; the annual table and the allowance amounts were cross-checked
// against the USDA National Finance Center bulletin (2024-08-30) and Kansas
// Department of Administration Informational Circular 25-P-004.

// Percentage rate tables, in "of excess over" form. The wage amounts are the
// net amounts after the withholding allowance has been subtracted.
const table = (zeroBracket, upperThreshold, upperBase) => [
  { over: 0, base: 0, rate: 0 },
  { over: zeroBracket, base: 0, rate: 0.052 },
  { over: upperThreshold, base: upperBase, rate: 0.0558 },
];

module.exports = {
  stateCode: "KS",
  stateName: "KANSAS",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Kansas Withholding Tax Guide (KW-100): Percentage Formula, Tables 1-8, wage-bracket tables",
      publisher: "Kansas Department of Revenue",
      url: "https://www.ksrevenue.gov/pdf/kw100.pdf",
      revision: "Rev. 10-24; rates for wages paid on or after July 1, 2024 (still in force)",
      retrievedOn: "2026-11-29",
      pages: "Withholding allowance amount and Percentage Formula sections; percentage tables pp. 18-19; wage-bracket tables from p. 21",
    },
    {
      title: "KW-100 Kansas Withholding Tax Guide (HTML edition)",
      publisher: "Kansas Department of Revenue",
      url: "https://ksrevenue.gov/kw100.html",
      revision: "Withholding Tax Rates for wages paid on and after July 1, 2024",
      retrievedOn: "2026-11-29",
      pages: "Sections: Withholding Allowance Amount, Percentage Formula (example), rounding, Tables 1-8",
    },
    {
      title: "Tables for Percentage Method of Kansas Withholding (For wages paid on and after July 1, 2024)",
      publisher: "Kansas Department of Revenue",
      url: "https://ksrevenue.gov/pdf/whrates.pdf",
      revision: "For wages paid on and after July 1, 2024",
      retrievedOn: "2026-11-29",
      pages: "Tables 1-8, Single and Married",
    },
    {
      title: "Form K-4, Kansas Employee's Withholding Allowance Certificate",
      publisher: "Kansas Department of Revenue",
      url: "https://ksrevenue.gov/pdf/k-4.pdf",
      revision: "Rev. 7-24",
      retrievedOn: "2026-11-29",
      pages: "Personal Allowance Worksheet lines A-F; certificate lines 3-6",
    },
    {
      title: "Kansas State Income Tax Withholding (NFC-24-1722617728), cross-check only",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2024/1722617728.htm",
      revision: "Published 2024-08-30, effective pay period 15, 2024",
      retrievedOn: "2026-11-29",
      pages: "Withholding formula steps 5-7 and annual tax tables",
    },
    {
      title: "Informational Circular 25-P-004, New Kansas State Withholding Tables, cross-check only",
      publisher: "Kansas Department of Administration",
      url: "https://admin.ks.gov/offices/accounts-reports/informational-messages-and-circulars/payroll-circulars/25-p-004-new-kansas-state-withholding-tables",
      revision: "2024-09-23",
      retrievedOn: "2026-11-29",
      pages: "Allowance amounts: $9,160 personal exemption, $2,320 additional allowances",
    },
  ],
  params: {
    // KW-100 "Withholding Allowance Amount": $9,160 personal exemption for single,
    // head of household or married filing separate; $18,320 (two exemptions of
    // $9,160) for married filing joint; $2,320 for each dependent and for the
    // additional head-of-household allowance.
    personalAllowance: 9160,
    additionalAllowance: 2320,
    // Tables 1-8, keyed by pay periods per year.
    percentageTables: {
      52: { single: table(69, 512, 23.0), married: table(158, 1043, 46.0) }, // Table 1 Weekly
      26: { single: table(139, 1023, 46.0), married: table(317, 2086, 92.0) }, // Table 2 Bi-weekly
      24: { single: table(150, 1109, 49.83), married: table(343, 2260, 99.67) }, // Table 3 Semi-monthly
      12: { single: table(300, 2217, 99.67), married: table(687, 4520, 199.33) }, // Table 4 Monthly
      4: { single: table(901, 6651, 299.0), married: table(2060, 13560, 598.0) }, // Table 5 Quarterly
      2: { single: table(1803, 13303, 598.0), married: table(4120, 27120, 1196.0) }, // Table 6 Semi-annual
      1: { single: table(3605, 26605, 1196.0), married: table(8240, 54240, 2392.0) }, // Table 7 Annual
      260: { single: table(14, 102, 4.6), married: table(32, 209, 9.2) }, // Table 8 Daily/Miscellaneous
    },
    // "Kansas withholding computed using the percentage method may be rounded.
    // Round to the nearest whole dollar ..."
    rounding: "nearest-dollar",
    // Informational (not used by the aggregate method): flat rate on supplemental
    // wages stated separately when federal tax is withheld at a flat percentage.
    supplementalFlatRate: 0.05,
  },
};
