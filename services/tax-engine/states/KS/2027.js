"use strict";

// Kansas withholding rule pack for wages PAID on or after January 1, 2027.
//
// STATUS: carried forward. The Kansas Department of Revenue has not issued new
// withholding tables for 2027 and none are due: the tables in the Kansas
// Withholding Tax Guide, KW-100 (Rev. 10-24), apply open-endedly "for wages
// paid on and after July 1, 2024", and every number in them is fixed by
// statute for tax year 2027:
//   * rates 5.2% / 5.58% and the $23,000 / $46,000 bracket: K.S.A. 79-32,110(a),
//     "tax year 2024, and all tax years thereafter". The only mechanism that
//     could lower them, K.S.A. 79-32,110c, did not trigger: Department of
//     Revenue Notice 26-11 (October 15, 2026) states "there will be no rate
//     reduction for tax year 2027".
//   * standard deduction $3,605 / $8,240 (the zero brackets of the tables):
//     K.S.A. 79-32,119(c)(2), no indexing.
//   * exemptions $9,160 / $18,320 / $2,320: K.S.A. 79-32,121, no indexing.
// The Department's summary of 2026 legislation lists no change to rates,
// brackets, standard deduction, personal exemptions or withholding.
// All of the above was read on 2026-11-29. The numbers are identical to the
// 2026 pack; if the Department reissues KW-100 before or during 2027, replace
// this pack.

const table = (zeroBracket, upperThreshold, upperBase) => [
  { over: 0, base: 0, rate: 0 },
  { over: zeroBracket, base: 0, rate: 0.052 },
  { over: upperThreshold, base: upperBase, rate: 0.0558 },
];

module.exports = {
  stateCode: "KS",
  stateName: "KANSAS",
  taxYear: 2027,
  effectiveFrom: "2027-01-01",
  status: "carried-forward",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Notice 26-11, Decreases of Income and Privilege Tax Rates - Contingent on Revenue (no rate reduction for tax year 2027)",
      publisher: "Kansas Department of Revenue",
      url: "https://www.ksrevenue.gov/taxnotices/notice26-11.pdf",
      revision: "October 15, 2026",
      retrievedOn: "2026-11-29",
      pages: "Certification of August 15, 2026: FY 2026 collections $214,339,364 below the inflation-adjusted base; no reduction",
    },
    {
      title: "Kansas Withholding Tax Guide (KW-100): Percentage Formula, Tables 1-8, wage-bracket tables",
      publisher: "Kansas Department of Revenue",
      url: "https://www.ksrevenue.gov/pdf/kw100.pdf",
      revision: "Rev. 10-24; rates for wages paid on or after July 1, 2024 (still in force, no end date)",
      retrievedOn: "2026-11-29",
      pages: "Withholding allowance amount and Percentage Formula sections; percentage tables pp. 18-19; wage-bracket tables from p. 21",
    },
    {
      title: "K.S.A. 79-32,110 (individual income tax rates for tax year 2024 and all tax years thereafter)",
      publisher: "Kansas Office of Revisor of Statutes",
      url: "https://www.ksrevisor.gov/statutes/chapters/ch79/079_032_0110.html",
      revision: "As amended through L. 2026, ch. 155, sec. 23",
      retrievedOn: "2026-11-29",
      pages: "subsection (a)",
    },
    {
      title: "K.S.A. 79-32,119 (standard deduction) and K.S.A. 79-32,121 (personal exemptions)",
      publisher: "Kansas Office of Revisor of Statutes",
      url: "https://www.ksrevisor.gov/statutes/chapters/ch79/079_032_0119.html",
      revision: "79-32,119 as amended by L. 2024, ch. 1, sec. 19 (Special Session); 79-32,121 as amended through L. 2026, ch. 155, sec. 24",
      retrievedOn: "2026-11-29",
      pages: "79-32,119(c)(2); 79-32,121(a)-(b) (https://www.ksrevisor.gov/statutes/chapters/ch79/079_032_0121.html)",
    },
    {
      title: "2026 Legislative Changes (summary of 2026 tax legislation)",
      publisher: "Kansas Department of Revenue",
      url: "https://www.ksrevenue.gov/pdf/2026LegChanges.pdf",
      revision: "2026 session",
      retrievedOn: "2026-11-29",
      pages: "No item changes individual rates, brackets, standard deduction, personal exemptions or withholding",
    },
  ],
  params: {
    personalAllowance: 9160,
    additionalAllowance: 2320,
    // KW-100 Tables 1-8, keyed by pay periods per year (unchanged from 2026).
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
    rounding: "nearest-dollar",
    supplementalFlatRate: 0.05,
  },
};
