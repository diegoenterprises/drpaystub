"use strict";

// Oklahoma withholding rule pack for wages PAID in 2026.
// Source: Oklahoma Tax Commission Packet OW-2, "2026 Oklahoma Income Tax Withholding
// Tables", Revised 11-2025, "Effective Date: January 1, 2026".
//
// The 2026 tables carry the rate change of HB 2764 (2025), effective for tax year 2026:
// a zero bracket and three rates (2.5%, 3.5%, 4.5%).
//
// params.periods is keyed by pay periods per year. Each entry copies one percentage
// table of the packet (pp. 8-9) and the allowance amount for that payroll frequency
// (p. 6). Rows read "Over `over` but less than the next row": withhold
// `base` + `rate` x (wages after allowances - `over`).

const RETRIEVED_ON = "2026-11-29";

/** Three-rate table: nothing up to `a`, 2.5% to `b`, base1 + 3.5% to `c`, base2 + 4.5% above. */
function table(a, b, base1, c, base2) {
  return [
    { over: 0, base: 0, rate: 0 },
    { over: a, base: 0, rate: 0.025 },
    { over: b, base: base1, rate: 0.035 },
    { over: c, base: base2, rate: 0.045 },
  ];
}

module.exports = {
  stateCode: "OK",
  stateName: "OKLAHOMA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  notes:
    "Packet OW-2 Revised 11-2025. No mid-year revision in 2026. The 2027 packet was not published as of 2026-11-29.",
  sources: [
    {
      title: "Packet OW-2: 2026 Oklahoma Income Tax Withholding Tables",
      publisher: "Oklahoma Tax Commission",
      url: "https://oklahoma.gov/content/dam/ok/en/tax/documents/resources/publications/businesses/withholding-tables/WHTables-2026.pdf",
      revision: "Revised 11-2025",
      retrievedOn: RETRIEVED_ON,
      pages: "p. 6 (allowance amounts, rounding, table choice), p. 7 (percentage formula example), pp. 8-9 (percentage tables), pp. 10-19 (wage bracket tables)",
    },
    {
      title: "Form OK-W-4: Employee's State Withholding Allowance Certificate",
      publisher: "Oklahoma Tax Commission",
      url: "https://oklahoma.gov/content/dam/ok/en/tax/documents/forms/businesses/general/OK-W-4.pdf",
      revision: "Revised 3-2021",
      retrievedOn: RETRIEVED_ON,
      pages: "p. 1",
    },
    {
      title: "Oklahoma State Income Tax Withholding, bulletin NFC-26-1773324603 (cross-check of the annual tables)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1773324603.htm",
      revision: "Published March 13, 2026",
      retrievedOn: RETRIEVED_ON,
      pages: "bulletin",
    },
  ],
  params: {
    // Oklahoma personal exemption that each allowance stands for (packet p. 6).
    annualAllowance: 1000,
    periods: {
      52: {
        name: "Weekly",
        allowance: 19.23,
        single: table(194, 216, 0.55, 261, 2.1),
        married: table(388, 433, 1.11, 521, 4.2),
      },
      26: {
        name: "Bi-Weekly",
        allowance: 38.46,
        single: table(388, 433, 1.11, 521, 4.2),
        married: table(777, 865, 2.21, 1042, 8.4),
      },
      24: {
        name: "Semi-Monthly",
        allowance: 41.67,
        single: table(421, 469, 1.2, 565, 4.55),
        married: table(842, 938, 2.4, 1129, 9.1),
      },
      12: {
        name: "Monthly",
        allowance: 83.33,
        single: table(842, 938, 2.4, 1129, 9.1),
        married: table(1683, 1875, 4.79, 2258, 18.21),
      },
      4: {
        name: "Quarterly",
        allowance: 250,
        single: table(2525, 2813, 7.19, 3388, 27.31),
        married: table(5050, 5625, 14.38, 6775, 54.63),
      },
      2: {
        name: "Semi-Annual",
        allowance: 500,
        single: table(5050, 5625, 14.38, 6775, 54.63),
        married: table(10100, 11250, 28.75, 13550, 109.25),
      },
      1: {
        name: "Annual",
        allowance: 1000,
        single: table(10100, 11250, 28.75, 13550, 109.25),
        married: table(20200, 22500, 57.5, 27100, 218.5),
      },
      260: {
        name: "Daily or Miscellaneous",
        allowance: 3.85,
        single: table(39, 43, 0.11, 52, 0.42),
        married: table(78, 87, 0.22, 104, 0.84),
      },
    },
  },
};
