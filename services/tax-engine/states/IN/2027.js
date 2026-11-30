"use strict";

// Indiana withholding rule pack for wages paid on or after January 1, 2027.
//
// STATUS: "carried-forward". Read this before relying on the pack.
//
// What is official for 2027 (read 2026-11-29):
//   * State rate 2.90%. Indiana Code 6-3-2-1(b), as amended by P.L.80-2025, SEC.1, sets the
//     individual adjusted gross income tax rate at 2.95% for taxable years beginning in 2026
//     and 2.9% for taxable years beginning in 2027 through 2029. The Department of Revenue's
//     "Income tax rates" page says the same: the 2026 rate "is 2.95%" and "will adjust in
//     2027 to 2.90%". The Department's 2026 Legislative Synopsis lists no 2026 act changing
//     the rate or the exemption amounts.
//   * Exemption amounts ($1,000 / $1,500 / $1,500 / $3,000): unchanged; no enacted change.
//
// What is NOT yet official for 2027:
//   * County rates. The Department republishes Departmental Notice #1 for each January 1
//     (the 2026 edition appeared in mid-December 2025). On 2026-11-29 the latest edition was
//     still R47 / 10-26, effective Oct. 1, 2026. The county table below is that table carried
//     forward unchanged. Counties may adopt new rates effective January 1, 2027 (local press
//     reports Monroe County adopting 2.205%, up from 2.14%); none is applied here because the
//     Department has not published it.
//
// ACTION WHEN Departmental Notice #1 "Effective Jan. 1, 2027" IS PUBLISHED: replace the county
// table with the published one, confirm the 2.90% state rate printed in it, set status to
// "official" and remove `countyRatesNote`.

const packs2026 = require("./2026");

const latest2026 = packs2026[packs2026.length - 1]; // Departmental Notice #1, R47 / 10-26 (Oct. 1, 2026)

module.exports = {
  stateCode: "IN",
  stateName: "INDIANA",
  taxYear: 2027,
  effectiveFrom: "2027-01-01",
  status: "carried-forward",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Income tax rates (\"The Indiana Individual adjusted gross income tax rate for 2026 is 2.95%\" and \"will adjust in 2027 to 2.90%\")",
      publisher: "Indiana Department of Revenue",
      url: "https://www.in.gov/dor/resources/tax-rates-and-reports/rates-fees-and-penalties/",
      revision: "page as of 2026-11-29",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "Indiana Code 6-3-2-1(b)(7)-(8), as amended by P.L.80-2025, SEC.1 (2026: 2.95%; 2027 through 2029: 2.9%) - reproduction of the statute, current as of January 1, 2026",
      publisher: "FindLaw (Thomson Reuters) reproduction of the Indiana Code",
      url: "https://codes.findlaw.com/in/title-6-taxation/in-code-sect-6-3-2-1/",
      revision: "current as of January 01, 2026",
      retrievedOn: "2026-11-29",
      pages: "subsection (b)(7)-(8)",
    },
    {
      title: "2026 Legislative Synopsis (no 2026 act changes the individual rate or the exemption amounts)",
      publisher: "Indiana Department of Revenue",
      url: "https://www.in.gov/dor/files/legislative-synopsis-2026.pdf",
      revision: "last revised April 2026",
      retrievedOn: "2026-11-29",
      pages: "whole document",
    },
    {
      title: "Departmental Notice #1, How to Compute Withholding for State and County Income Tax (Effective Oct. 1, 2026) - exemption tables and county rates carried forward",
      publisher: "Indiana Department of Revenue",
      url: "https://www.in.gov/dor/files/reference/dn01.pdf",
      revision: "R47 / 10-26",
      retrievedOn: "2026-11-29",
      pages: "pp. 1-5",
    },
  ],
  params: {
    ...latest2026.params,
    // IC 6-3-2-1(b)(8): taxable years beginning after December 31, 2026 -> 2.9%.
    stateRate: 0.029,
    counties: latest2026.params.counties.map((county) => ({ ...county })),
    countyRatesAsOf: "2026-10-01",
    countyRatesNote:
      "County rate is the one in force on Oct. 1, 2026 (Departmental Notice #1, R47 / 10-26). The Department of " +
      "Revenue had not published the county table effective Jan. 1, 2027 when this rule pack was built (2026-11-29), " +
      "so a county that changed its rate on Jan. 1, 2027 is not yet reflected.",
  },
};
