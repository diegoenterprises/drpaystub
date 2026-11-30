"use strict";

// Indiana withholding rule packs for wages paid in 2026.
//
// Source of every number: Indiana Department of Revenue, Departmental Notice #1,
// "How to Compute Withholding for State and County Income Tax", read on 2026-11-29.
//
// Indiana county rates can change on January 1 and October 1. In 2026 they did:
//   * the notice issued January 1, 2026 (state rate 2.95%; six county changes), and
//   * revision R47 / 10-26, "Effective Oct. 1, 2026", in which one county (Boone) is
//     marked with an asterisk: "A county with an asterisk (*) has changed its rate since
//     Departmental Notice #1 was issued on Jan. 1, 2026."
// So this file exports two complete packs.
//
// How the January 1 table was established: the Department's site now serves only the
// October revision. The January table is the October table with the single asterisked
// county (Boone) at its earlier rate, 0.017. That earlier rate is printed in the
// Department's "2025 Indiana County Income Tax Rates and County Codes" chart (R24 / 9-25),
// Boone was not among the six counties that changed on January 1, 2026, and the trade
// press reported the October change as "0.017 to 0.0171". The other 91 rates are, by the
// notice's own footnote, unchanged since January 1, 2026.

const DN1_URL = "https://www.in.gov/dor/files/reference/dn01.pdf";

const SOURCES_COMMON = [
  {
    title: "Departmental Notices (index: Departmental Notice #1, publication 09/26, effective 10/26)",
    publisher: "Indiana Department of Revenue",
    url: "https://www.in.gov/dor/legal-resources/tax-library/departmental-notices/",
    revision: "page as of 2026-11-29",
    retrievedOn: "2026-11-29",
    pages: "n/a",
  },
  {
    title: "Income tax rates (individual adjusted gross income tax rate: 2.95% for 2026, 2.90% in 2027)",
    publisher: "Indiana Department of Revenue",
    url: "https://www.in.gov/dor/resources/tax-rates-and-reports/rates-fees-and-penalties/",
    revision: "page as of 2026-11-29",
    retrievedOn: "2026-11-29",
    pages: "n/a",
  },
  {
    title: "Form WH-4 (State Form 48845), Employee's Withholding Exemption and County Status Certificate",
    publisher: "Indiana Department of Revenue",
    url: "https://forms.in.gov/Download.aspx?id=2702",
    revision: "R10 / 8-23",
    retrievedOn: "2026-11-29",
    pages: "lines 1-10 and instructions",
  },
  {
    title: "Indiana State Income Tax Withholding (cross-check only)",
    publisher: "USDA National Finance Center",
    url: "https://help.nfc.usda.gov/bulletins/2026/1774379018.htm",
    revision: "NFC-26-1774379018, published April 6, 2026",
    retrievedOn: "2026-11-29",
    pages: "n/a",
  },
  {
    title: "Indiana Counties (Local) Income Tax Withholding (cross-check only)",
    publisher: "USDA National Finance Center",
    url: "https://help.nfc.usda.gov/bulletins/2026/1775234392.htm",
    revision: "NFC-26-1775234392, published April 8, 2026",
    retrievedOn: "2026-11-29",
    pages: "n/a",
  },
];

// Indiana County Tax Rates: Effective Oct. 1, 2026 (Departmental Notice #1, R47 / 10-26).
// code = Indiana county code; rate = decimal fraction exactly as printed.
const COUNTIES_EFFECTIVE_2026_10_01 = [
  { code: "01", name: "Adams", rate: 0.016 },
  { code: "02", name: "Allen", rate: 0.0159 },
  { code: "03", name: "Bartholomew", rate: 0.0175 },
  { code: "04", name: "Benton", rate: 0.0179 },
  { code: "05", name: "Blackford", rate: 0.025 },
  { code: "06", name: "Boone", rate: 0.0171 },
  { code: "07", name: "Brown", rate: 0.025234 },
  { code: "08", name: "Carroll", rate: 0.024733 },
  { code: "09", name: "Cass", rate: 0.0295 },
  { code: "10", name: "Clark", rate: 0.02 },
  { code: "11", name: "Clay", rate: 0.0235 },
  { code: "12", name: "Clinton", rate: 0.0265 },
  { code: "13", name: "Crawford", rate: 0.0165 },
  { code: "14", name: "Daviess", rate: 0.015 },
  { code: "15", name: "Dearborn", rate: 0.014 },
  { code: "16", name: "Decatur", rate: 0.0245 },
  { code: "17", name: "DeKalb", rate: 0.0213 },
  { code: "18", name: "Delaware", rate: 0.015 },
  { code: "19", name: "Dubois", rate: 0.012 },
  { code: "20", name: "Elkhart", rate: 0.02 },
  { code: "21", name: "Fayette", rate: 0.0282 },
  { code: "22", name: "Floyd", rate: 0.0189 },
  { code: "23", name: "Fountain", rate: 0.021 },
  { code: "24", name: "Franklin", rate: 0.017 },
  { code: "25", name: "Fulton", rate: 0.0288 },
  { code: "26", name: "Gibson", rate: 0.013 },
  { code: "27", name: "Grant", rate: 0.0275 },
  { code: "28", name: "Greene", rate: 0.0235 },
  { code: "29", name: "Hamilton", rate: 0.011 },
  { code: "30", name: "Hancock", rate: 0.0194 },
  { code: "31", name: "Harrison", rate: 0.01 },
  { code: "32", name: "Hendricks", rate: 0.017 },
  { code: "33", name: "Henry", rate: 0.0202 },
  { code: "34", name: "Howard", rate: 0.0235 },
  { code: "35", name: "Huntington", rate: 0.0195 },
  { code: "36", name: "Jackson", rate: 0.021 },
  { code: "37", name: "Jasper", rate: 0.02864 },
  { code: "38", name: "Jay", rate: 0.025 },
  { code: "39", name: "Jefferson", rate: 0.0103 },
  { code: "40", name: "Jennings", rate: 0.025 },
  { code: "41", name: "Johnson", rate: 0.014 },
  { code: "42", name: "Knox", rate: 0.017 },
  { code: "43", name: "Kosciusko", rate: 0.01 },
  { code: "44", name: "LaGrange", rate: 0.0165 },
  { code: "45", name: "Lake", rate: 0.015 },
  { code: "46", name: "LaPorte", rate: 0.0145 },
  { code: "47", name: "Lawrence", rate: 0.0175 },
  { code: "48", name: "Madison", rate: 0.0225 },
  { code: "49", name: "Marion", rate: 0.0202 },
  { code: "50", name: "Marshall", rate: 0.0125 },
  { code: "51", name: "Martin", rate: 0.025 },
  { code: "52", name: "Miami", rate: 0.0254 },
  { code: "53", name: "Monroe", rate: 0.0214 },
  { code: "54", name: "Montgomery", rate: 0.0265 },
  { code: "55", name: "Morgan", rate: 0.0272 },
  { code: "56", name: "Newton", rate: 0.01 },
  { code: "57", name: "Noble", rate: 0.0175 },
  { code: "58", name: "Ohio", rate: 0.02 },
  { code: "59", name: "Orange", rate: 0.0175 },
  { code: "60", name: "Owen", rate: 0.025 },
  { code: "61", name: "Parke", rate: 0.0265 },
  { code: "62", name: "Perry", rate: 0.014 },
  { code: "63", name: "Pike", rate: 0.012 },
  { code: "64", name: "Porter", rate: 0.005 },
  { code: "65", name: "Posey", rate: 0.0145 },
  { code: "66", name: "Pulaski", rate: 0.0285 },
  { code: "67", name: "Putnam", rate: 0.023 },
  { code: "68", name: "Randolph", rate: 0.03 },
  { code: "69", name: "Ripley", rate: 0.0238 },
  { code: "70", name: "Rush", rate: 0.0215 },
  { code: "71", name: "St. Joseph", rate: 0.0175 },
  { code: "72", name: "Scott", rate: 0.0216 },
  { code: "73", name: "Shelby", rate: 0.017 },
  { code: "74", name: "Spencer", rate: 0.008 },
  { code: "75", name: "Starke", rate: 0.0171 },
  { code: "76", name: "Steuben", rate: 0.0199 },
  { code: "77", name: "Sullivan", rate: 0.017 },
  { code: "78", name: "Switzerland", rate: 0.0145 },
  { code: "79", name: "Tippecanoe", rate: 0.0128 },
  { code: "80", name: "Tipton", rate: 0.026 },
  { code: "81", name: "Union", rate: 0.0275 },
  { code: "82", name: "Vanderburgh", rate: 0.0125 },
  { code: "83", name: "Vermillion", rate: 0.015 },
  { code: "84", name: "Vigo", rate: 0.02 },
  { code: "85", name: "Wabash", rate: 0.029 },
  { code: "86", name: "Warren", rate: 0.0212 },
  { code: "87", name: "Warrick", rate: 0.01 },
  { code: "88", name: "Washington", rate: 0.02 },
  { code: "89", name: "Wayne", rate: 0.0125 },
  { code: "90", name: "Wells", rate: 0.021 },
  { code: "91", name: "White", rate: 0.0232 },
  { code: "92", name: "Whitley", rate: 0.016829 },
];

// Counties whose rate on Jan. 1, 2026 differs from the Oct. 1, 2026 table
// (the counties carrying an asterisk in revision R47 / 10-26): Boone only.
const RATES_BEFORE_2026_10_01 = { "06": 0.017 };

const COUNTIES_EFFECTIVE_2026_01_01 = COUNTIES_EFFECTIVE_2026_10_01.map((county) =>
  Object.prototype.hasOwnProperty.call(RATES_BEFORE_2026_10_01, county.code)
    ? { ...county, rate: RATES_BEFORE_2026_10_01[county.code] }
    : { ...county }
);

function params(counties) {
  return {
    // "For 2026, the state adjusted gross income tax rate for individuals is 2.95%."
    stateRate: 0.0295,
    // Annual exemption amounts behind the notice's deduction-constant tables.
    personalExemption: 1000, // Table A: Form WH-4 line 5 (lines 1-4)
    additionalDependentExemption: 1500, // Table B: Form WH-4 line 6
    firstTimeDependentExemption: 1500, // Table B: Form WH-4 line 7
    adoptedDependentExemption: 3000, // Table C: Form WH-4 line 8
    // The Daily column of Tables A-C is the annual amount / 365 (,000 -> .74).
    dailyPayPeriodsPerYear: 365,
    counties,
  };
}

module.exports = [
  {
    stateCode: "IN",
    stateName: "INDIANA",
    taxYear: 2026,
    effectiveFrom: "2026-01-01",
    status: "official",
    hasWageIncomeTax: true,
    sources: [
      {
        title:
          "Departmental Notice #1, How to Compute Withholding for State and County Income Tax (as issued Jan. 1, 2026; state rate, exemptions and 91 county rates read from revision R47 / 10-26, which marks the only county changed since)",
        publisher: "Indiana Department of Revenue",
        url: DN1_URL,
        revision: "issued Jan. 1, 2026 (read through R47 / 10-26)",
        retrievedOn: "2026-11-29",
        pages: "pp. 1-5",
      },
      {
        title: "2025 Indiana County Income Tax Rates and County Codes (Boone County .017, in force until Oct. 1, 2026)",
        publisher: "Indiana Department of Revenue",
        url: "https://www.in.gov/dor/files/2025-county-tax-rates-and-codes.pdf",
        revision: "R24 / 9-25",
        retrievedOn: "2026-11-29",
        pages: "p. 1",
      },
      {
        title: "Six Indiana Counties, State Have Tax Rate Changes in 2026 (secondary: Jan. 1, 2026 county changes)",
        publisher: "PayrollOrg",
        url: "https://payroll.org/news-resources/news/news-detail/2025/12/12/six-indiana-counties-state-have-tax-rate-changes-in-2026",
        revision: "December 12, 2025",
        retrievedOn: "2026-11-29",
        pages: "n/a",
      },
      {
        title: "One Indiana County Has Tax Rate Change Effective October 1 (secondary: Boone 0.017 to 0.0171)",
        publisher: "PayrollOrg",
        url: "https://payroll.org/news-resources/news/news-detail/2026/09/30/one-indiana-county-has-tax-rate-change-effective-october-1",
        revision: "September 30, 2026",
        retrievedOn: "2026-11-29",
        pages: "n/a",
      },
      ...SOURCES_COMMON,
    ],
    params: params(COUNTIES_EFFECTIVE_2026_01_01),
  },
  {
    stateCode: "IN",
    stateName: "INDIANA",
    taxYear: 2026,
    // "The rates in this notice are effective for withholding purposes for periods
    // beginning on or after Oct. 1, 2026."
    effectiveFrom: "2026-10-01",
    status: "official",
    hasWageIncomeTax: true,
    sources: [
      {
        title: "Departmental Notice #1, How to Compute Withholding for State and County Income Tax (Effective Oct. 1, 2026)",
        publisher: "Indiana Department of Revenue",
        url: DN1_URL,
        revision: "R47 / 10-26",
        retrievedOn: "2026-11-29",
        pages:
          "p. 1 (county of residence rule), p. 2 (state rate; deduction-constant Tables A-C), p. 3 (worked example), p. 5 (Indiana County Tax Rates: Effective Oct. 1, 2026)",
      },
      ...SOURCES_COMMON,
    ],
    params: params(COUNTIES_EFFECTIVE_2026_10_01),
  },
];
