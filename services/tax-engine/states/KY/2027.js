"use strict";

// Kentucky - state income tax withholding for wages paid in 2027.
//
// Basis (read on 2026-11-29):
//   * Rate: KRS 141.020 fixes the individual rate at 3.5% "for taxable years
//     beginning on or after January 1, 2026". A further reduction needs an act
//     of the General Assembly; the statute as published through the 2026
//     Regular Session contains none for 2027.
//   * Standard deduction: the Department of Revenue announced the 2027 amount,
//     $3,470, on September 11, 2026 (annual adjustment under KRS 141.081).
//   * Method: the 42A003(TCF) formula sheet states that employers using the
//     formula "may use the standard deduction for the current year".
//
// The Department's own 2027 edition of Form 42A003(TCF) / 42A003(T) could not
// be located on 2026-11-29. When it is published, confirm it prints $3,470
// and 3.5% and add it to `sources`.

module.exports = {
  stateCode: "KY",
  stateName: "KENTUCKY",
  taxYear: 2027,
  effectiveFrom: "2027-01-01",
  status: "official",
  hasWageIncomeTax: true,
  caveats: [
    "Built from KRS 141.020 (rate) and the Department's 2027 standard deduction announcement; the Department's " +
      "2027 edition of Form 42A003(TCF) / 42A003(T) was not located on 2026-11-29 and should be checked when published.",
  ],
  sources: [
    {
      title: "Kentucky DOR Announces 2027 Standard Deduction",
      publisher: "Kentucky Department of Revenue",
      url: "https://revenue.ky.gov/News/Pages/Kentucky-DOR-Announces-2027-Standard-Deduction.aspx",
      revision: "News release, September 11, 2026",
      retrievedOn: "2026-11-29",
      pages: "2027 standard deduction $3,470.00, an increase of $110.00",
    },
    {
      title: "KRS 141.020 - Levy of income tax on individuals - Rate of normal tax - Reduction",
      publisher: "Kentucky Legislative Research Commission",
      url: "https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=56339",
      revision: "Effective June 27, 2025; KRS database last updated 11/29/2026 (through the 2026 Regular Session)",
      retrievedOn: "2026-11-29",
      pages: "3.5% of net income for taxable years beginning on or after January 1, 2026; no 2027 reduction enacted",
    },
    {
      title: "2026 Kentucky Withholding Tax Formula, Form 42A003(TCF) (method; current-year standard deduction rule)",
      publisher: "Kentucky Department of Revenue",
      url: "https://revenue.ky.gov/Forms/2026%20Withholding%20Formula.pdf",
      revision: "42A003 (TCF)(10-2025)",
      retrievedOn: "2026-11-29",
      pages: "p. 1: formula steps; employers using the formula may use the standard deduction for the current year",
    },
  ],
  params: {
    // "the 2027 standard deduction is $3,470.00, an increase of $110.00"
    standardDeduction: 3470,
    // KRS 141.020: 3.5% for taxable years beginning on or after January 1, 2026.
    rate: 0.035,
  },
};
