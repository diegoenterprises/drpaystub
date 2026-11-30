"use strict";

// District of Columbia withholding rule pack for wages paid in 2026.
//
// Read on 2026-11-29. The Office of Tax and Revenue (OTR) has not issued an FR-230
// since the 2018 edition; its "Income Tax Withholding Instructions and Tables" page
// lists 2018 as the latest booklet and points to OTR Tax Notice 2022-08, which encourages
// taxpayers to use the 2022 tax rate schedule and the federal allowance amount.
// No later withholding notice appears in OTR's notice list (checked through 2026),
// so this guidance is in force for all of 2026 and one pack covers the year.
//
//   * Method (allowances x allowance amount, one table for all filing statuses, no
//     standard deduction): 2018 FR-230, "Percentage of Wages Paid Method".
//   * Rate schedule: the tax year 2022 schedule published by OTR, which is the
//     schedule of D.C. Official Code 47-1806.03(a)(11) for taxable years beginning
//     after December 31, 2021 (no later schedule enacted). OTR's 2026 D-40ES booklet
//     (REV. 03/2026) prints the same schedule.
//   * Allowance amount: the federal withholding allowance amount, $4,300 a year
//     (IRS Publication 15-T: $4,300 in the 2022 edition the notice refers to and still
//     $4,300 in the 2026 edition; the National Finance Center applied $4,300 when it
//     implemented Notice 2022-08).

module.exports = {
  stateCode: "DC",
  stateName: "WASHINGTON DC",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "OTR Tax Notice 2022-08, District of Columbia Withholding for Tax Year 2022",
      publisher: "District of Columbia Office of Tax and Revenue",
      url: "https://otr.cfo.dc.gov/release/otr-tax-notice-2022-08-district-columbia-withholding-tax-year-2022",
      revision: "October 17, 2022",
      retrievedOn: "2026-11-29",
      pages: "Whole notice: use the 2022 tax rate schedule and the federal allowance amount for tax year 2022",
    },
    {
      title: "OTR Tax Notice 2022-08 (PDF attachment)",
      publisher: "District of Columbia Office of Tax and Revenue",
      url: "https://otr.cfo.dc.gov/sites/default/files/dc/sites/otr/release_content/attachments/Important_Information_Regarding_the_District_of_Columbia_Withholding_for_Tax_Year_2022_updated_10_17_2022.pdf",
      revision: "Updated October 17, 2022",
      retrievedOn: "2026-11-29",
      pages: "p. 1",
    },
    {
      title: "District of Columbia Tax Changes Take Effect October 1 (individual income tax rate schedule for tax year 2022)",
      publisher: "District of Columbia Office of Tax and Revenue",
      url: "https://otr.cfo.dc.gov/release/district-columbia-tax-changes-take-effect-october-1-real-property-individual-income-and",
      revision: "2022 release (rate schedule \"for tax year 2022\")",
      retrievedOn: "2026-11-29",
      pages: "Individual income tax rate schedule",
    },
    {
      title: "D.C. Official Code 47-1806.03, Tax on residents and nonresidents - Rates of tax",
      publisher: "Council of the District of Columbia",
      url: "https://code.dccouncil.gov/us/dc/council/code/sections/47-1806.03",
      revision: "Subsection (a)(11), taxable years beginning after December 31, 2021 (D.C. Law 24-45)",
      retrievedOn: "2026-11-29",
      pages: "Subsection (a)(11)",
    },
    {
      title: "2026 D-40ES Book, Estimated Payment for Individual Income Tax (prints the same rate schedule)",
      publisher: "District of Columbia Office of Tax and Revenue",
      url: "https://otr.cfo.dc.gov/sites/default/files/dc/sites/otr/publication/attachments/2026_D40ES_Book_wLinks04012026.pdf",
      revision: "REV. 03/2026 (posted April 1, 2026)",
      retrievedOn: "2026-11-29",
      pages: "Tax rate table of the estimated tax worksheet",
    },
    {
      title: "2018 FR-230, Income Tax Withholding Instructions and Tables",
      publisher: "District of Columbia Office of Tax and Revenue",
      url: "https://otr.cfo.dc.gov/sites/default/files/dc/sites/otr/publication/attachments/2018%20FR-230_12.13.17.pdf",
      revision: "Rev. 11/17 (latest FR-230 issued)",
      retrievedOn: "2026-11-29",
      pages:
        "pp. 3-5 (Form D-4, standard deduction not used, methods); pp. 9-11 (Percentage of Wages Paid Method, Table 1 and percentage tables)",
    },
    {
      title: "Income Tax Withholding Instructions and Tables (list of FR-230 editions; note on Tax Notice 2022-08)",
      publisher: "District of Columbia Office of Tax and Revenue",
      url: "https://otr.cfo.dc.gov/node/499222",
      revision: "Latest edition listed: 2018",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "Publication 15-T, Federal Income Tax Withholding Methods, for use in 2022 (federal allowance amount named by the notice)",
      publisher: "Internal Revenue Service",
      url: "https://www.irs.gov/pub/irs-prior/p15t--2022.pdf",
      revision: "December 13, 2021",
      retrievedOn: "2026-11-29",
      pages: "Worksheet 1A line 1k ($4,300 per allowance)",
    },
    {
      title: "Publication 15-T, Federal Income Tax Withholding Methods, for use in 2026 (federal allowance amount)",
      publisher: "Internal Revenue Service",
      url: "https://www.irs.gov/pub/irs-pdf/p15t.pdf",
      revision: "December 3, 2025",
      retrievedOn: "2026-11-29",
      pages: "Worksheet 1A line 1k; section on 2019 and earlier Forms W-4 ($4,300 per allowance)",
    },
    {
      title: "TAXES 22-28, District of Columbia Income Tax Withholding (cross-check only)",
      publisher: "USDA National Finance Center",
      url: "https://nfc.usda.gov/Publications/HR_Payroll/Taxes/Bulletins/2022/TAXES-22-28.htm",
      revision: "Published November 14, 2022, effective Pay Period 22, 2022",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
  ],
  params: {
    // Annual value of one Form D-4 withholding allowance: the federal allowance
    // amount named by OTR Tax Notice 2022-08.
    allowanceAmount: 4300,
    // Tax year 2022 rate schedule (D.C. Official Code 47-1806.03(a)(11)), applied to
    // annual wages less allowances. Rows read "over `over`: `base` + `rate` of the excess".
    taxTable: [
      { over: 0, base: 0, rate: 0.04 },
      { over: 10000, base: 400, rate: 0.06 },
      { over: 40000, base: 2200, rate: 0.065 },
      { over: 60000, base: 3500, rate: 0.085 },
      { over: 250000, base: 19650, rate: 0.0925 },
      { over: 500000, base: 42775, rate: 0.0975 },
      { over: 1000000, base: 91525, rate: 0.1075 },
    ],
  },
};
