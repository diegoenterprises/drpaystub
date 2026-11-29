"use strict";

// Pennsylvania personal income tax withholding, wages paid in 2027.
//
// Pennsylvania does not issue yearly withholding tables: the employer guide
// (REV-415) is evergreen and tells employers to multiply compensation by "the
// current percentage rate". The rate itself is fixed by statute (Tax Reform
// Code of 1971, section 302, 72 P.S. 7302) at 3.07% with no expiry or
// scheduled change, and the Department's rate table lists "2004 - Present:
// 3.07%". No amendment taking effect in 2027 appears in any of these sources
// as retrieved on 2026-11-29. See docs/certification/states/PA.md.

module.exports = {
  stateCode: "PA",
  stateName: "PENNSYLVANIA",
  taxYear: 2027,
  effectiveFrom: "2027-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Tax Reform Code of 1971, Article III, Section 302 (Imposition of Tax), 72 P.S. 7302",
      publisher: "Pennsylvania General Assembly",
      url: "https://www.palegis.us/statutes/unconsolidated/law-information/view-statute?ACTNUM=2&CHPT=3&SCTN=2&SESSIND=0&SESSYR=1971",
      revision: "as amended through Act 64 of 2023; no sunset or scheduled rate change",
      retrievedOn: "2026-11-29",
      pages: 'Section 302(a) and (b): "at the rate of three and seven hundredths per cent"',
    },
    {
      title: "Personal Income Tax Rates",
      publisher: "Pennsylvania Department of Revenue",
      url: "https://www.pa.gov/agencies/revenue/resources/tax-rates/personal-income-tax-rates",
      revision: "web page, undated (Copyright 2026)",
      retrievedOn: "2026-11-29",
      pages: 'row "2004 - Present: 3.07%"; no future change listed',
    },
    {
      title: "REV-415 Employer Withholding Information Guide (General Information for Withholding Pennsylvania Personal Income Tax)",
      publisher: "Pennsylvania Department of Revenue",
      url: "https://www.pa.gov/content/dam/copapwp-pagov/en/revenue/documents/formsandpublications/formsforbusinesses/employerwithholding/documents/rev-415.pdf",
      revision: "REV-415 (SU) 01-23 (evergreen guide, in force)",
      retrievedOn: "2026-11-29",
      pages: 'p. 11 "Calculation of Withholding"',
    },
  ],
  params: {
    // Statutory flat rate (72 P.S. 7302); unchanged for 2027.
    rate: 0.0307,
  },
};
