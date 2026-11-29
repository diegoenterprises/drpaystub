"use strict";

// Kentucky - state income tax withholding for wages paid in 2026.
//
// Every number below was read on 2026-11-29 from the Kentucky Department of
// Revenue's "2026 Kentucky Withholding Tax Formula", Form 42A003(TCF)(10-2025),
// and cross-checked against the 2026 42A003(T) wage-bracket tables, the
// Department's standard-deduction news release and KRS 141.020.
// No mid-year change: one pack covers every 2026 payment date.

module.exports = {
  stateCode: "KY",
  stateName: "KENTUCKY",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "2026 Kentucky Withholding Tax Formula, Form 42A003(TCF)",
      publisher: "Kentucky Department of Revenue",
      url: "https://revenue.ky.gov/Forms/2026%20Withholding%20Formula.pdf",
      revision: "42A003 (TCF)(10-2025)",
      retrievedOn: "2026-11-29",
      pages: "p. 1 (standard deduction, rate, formula, two examples)",
    },
    {
      title: "Kentucky Withholding Tax Table 2026, Form 42A003(T)",
      publisher: "Kentucky Department of Revenue",
      url: "https://revenue.ky.gov/Forms/2026%20WH%20Tax%20Tables.pdf",
      revision: "2026 tables",
      retrievedOn: "2026-11-29",
      pages: "daily, weekly, bi-weekly, semi-monthly and monthly tables (spot values used in tests)",
    },
    {
      title: "Withholding on Salaries and Wages under the Kentucky Income Tax Law, Form 42A003",
      publisher: "Kentucky Department of Revenue",
      url: "https://revenue.ky.gov/Forms/42A003-March%202026.pdf",
      revision: "42A003 (3-26)",
      retrievedOn: "2026-11-29",
      pages: "flat 3.5% rate, no personal exemptions, tables or computer formula, Form K-4 exemptions",
    },
    {
      title: "Kentucky DOR Announces 2026 Standard Deduction",
      publisher: "Kentucky Department of Revenue",
      url: "https://revenue.ky.gov/News/Pages/Kentucky-DOR-Announces-2026-Standard-Deduction.aspx",
      revision: "News release, September 4, 2025",
      retrievedOn: "2026-11-29",
      pages: "2026 standard deduction $3,360",
    },
    {
      title: "KRS 141.020 - Levy of income tax on individuals - Rate of normal tax - Reduction",
      publisher: "Kentucky Legislative Research Commission",
      url: "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=56339",
      revision: "Effective June 27, 2025 (2025 Ky. Acts ch. 1 and ch. 98)",
      retrievedOn: "2026-11-29",
      pages: "3.5% of net income for taxable years beginning on or after January 1, 2026",
    },
  ],
  params: {
    // "2026 Kentucky Standard Deduction: $3,360"
    standardDeduction: 3360,
    // "2026 Kentucky Tax Rate: 3.5% of taxable income"
    rate: 0.035,
  },
};
