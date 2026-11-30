"use strict";

// Michigan withholding rule pack for wages paid in 2026.
// Every number below was read on 2026-11-29 from the 2026 Michigan Income Tax
// Withholding Guide, Form 446 (Rev. 02-26): "Withholding Rate: 4.25%  Personal
// Exemption Amount: $5,900". Treasury's "Calendar Year Tax Information" page lists the
// same two values for 2026 and no other 2026 value, so one pack covers the whole year.
// Michigan city income taxes are handled by the local-tax rules, not here.

module.exports = {
  stateCode: "MI",
  stateName: "MICHIGAN",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "2026 Michigan Income Tax Withholding Guide (Form 446)",
      publisher: "Michigan Department of Treasury",
      url: "https://www.michigan.gov/taxes/-/media/Project/Websites/taxes/Forms/SUW/TY2026/446_Withholding-Guide_2026.pdf?rev=8aefbd04ab6c42f08095252120a08820&hash=98717BB81CE805B6DFC61007B1AB6F06",
      revision: "446 (Rev. 02-26)",
      retrievedOn: "2026-11-29",
      pages:
        "p. 1 (header: rate and personal exemption amount), p. 2 (How Much to Withhold; Bonuses and Other Payments), p. 4 (Employee Exemptions, MI-W4)",
    },
    {
      title: "2026 Withholding Tax Forms (lists Form 446 as the 2026 guide)",
      publisher: "Michigan Department of Treasury",
      url: "https://www.michigan.gov/taxes/biz-forms/withholding/2026-withholding-tax-forms",
      revision: "page as of 2026-11-29",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "Calendar Year Tax Information (withholding rate and personal exemption by year; 2026: 4.25%, $5,900)",
      publisher: "Michigan Department of Treasury",
      url: "https://www.michigan.gov/taxes/business-taxes/withholding/calendar-year-tax-information",
      revision: "page as of 2026-11-29",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "Form MI-W4, Employee's Michigan Withholding Exemption Certificate",
      publisher: "Michigan Department of Treasury",
      url: "https://www.michigan.gov/taxes/-/media/Project/Websites/taxes/Forms/All-Years/MIW4.pdf?rev=6194075e161d41d3a61af744c47be66a&hash=3FE4BFE66FADB1AC6407012B24F07044",
      revision: "Rev. 12-20",
      retrievedOn: "2026-11-29",
      pages: "lines 6-8 and instructions",
    },
    {
      title: "Michigan Income Tax Withholding Tables, effective January 1, 2021 (Form 446-T; last published tables: rounding to the cent and the 365-day per diem basis)",
      publisher: "Michigan Department of Treasury",
      url: "https://www.michigan.gov/documents/taxes/446T_2021_708711_7.pdf",
      revision: "effective January 1, 2021",
      retrievedOn: "2026-11-29",
      pages: "weekly, bi-weekly, semi-monthly, monthly and per diem tables",
    },
    {
      title: "Michigan State Income Tax Withholding (cross-check only)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1781704387.htm",
      revision: "NFC-26-1781704387, published July 15, 2026",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
  ],
  params: {
    // Form 446 (Rev. 02-26), header and "How Much to Withhold": 4.25 percent.
    rate: 0.0425,
    // Form 446 (Rev. 02-26), header: "Personal Exemption Amount: $5,900" per exemption on MI-W4 line 6.
    personalExemption: 5900,
    // The 2026 guide has no per diem figure. Treasury's withholding tables (Form 446-T, last
    // published for 2021) state "This table is based on 365 days per year" on the per diem pages.
    dailyPayPeriodsPerYear: 365,
  },
};
