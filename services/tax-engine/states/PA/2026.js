"use strict";

// Pennsylvania personal income tax withholding, wages paid in 2026.
// Flat rate on compensation; no allowances. See docs/certification/states/PA.md.

module.exports = {
  stateCode: "PA",
  stateName: "PENNSYLVANIA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Employer Withholding (Tax Types and Information)",
      publisher: "Pennsylvania Department of Revenue",
      url: "https://www.pa.gov/agencies/revenue/resources/tax-types-and-information/employer-withholding",
      revision: "web page, undated (Copyright 2026)",
      retrievedOn: "2026-11-29",
      pages: 'paragraph "flat rate of 3.07 percent of compensation"',
    },
    {
      title: "REV-415 Employer Withholding Information Guide (General Information for Withholding Pennsylvania Personal Income Tax)",
      publisher: "Pennsylvania Department of Revenue",
      url: "https://www.pa.gov/content/dam/copapwp-pagov/en/revenue/documents/formsandpublications/formsforbusinesses/employerwithholding/documents/rev-415.pdf",
      revision: "REV-415 (SU) 01-23 (in force; not reissued for 2026)",
      retrievedOn: "2026-11-29",
      pages: 'p. 11 "Calculation of Withholding"; pp. 9-11 residents, nonresidents, reciprocal agreements',
    },
    {
      title: "Personal Income Tax Rates",
      publisher: "Pennsylvania Department of Revenue",
      url: "https://www.pa.gov/agencies/revenue/resources/tax-rates/personal-income-tax-rates",
      revision: "web page, undated (Copyright 2026)",
      retrievedOn: "2026-11-29",
      pages: 'row "2004 - Present: 3.07%"',
    },
    {
      title: "Tax Reform Code of 1971, Article III, Section 302 (Imposition of Tax), 72 P.S. 7302",
      publisher: "Pennsylvania General Assembly",
      url: "https://www.palegis.us/statutes/unconsolidated/law-information/view-statute?ACTNUM=2&CHPT=3&SCTN=2&SESSIND=0&SESSYR=1971",
      revision: "as amended through Act 64 of 2023 (rate set by Act 46 of 2003 for taxable years after 2003)",
      retrievedOn: "2026-11-29",
      pages: 'Section 302(a) and (b): "at the rate of three and seven hundredths per cent"',
    },
  ],
  params: {
    // Flat withholding rate on compensation (REV-415 p. 11; 72 P.S. 7302).
    rate: 0.0307,
  },
};
