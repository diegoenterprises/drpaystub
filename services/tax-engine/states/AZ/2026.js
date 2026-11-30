"use strict";

// Arizona income tax withholding - wages paid in 2026.
//
// Arizona withholding is a percentage of gross taxable wages that the employee elects on
// Arizona Form A-4. The statute (A.R.S. 43-401) has the employer withhold the amount
// "prescribed by tables adopted by the department", and deems an employee who does not
// complete the election form to have elected "the withholding percentage prescribed by
// the department". The Department of Revenue prescribes 2.0% for that case.
//
// Every number was read on 2026-11-29 from the 2026 Form A-4, its employer instructions
// and the Department's withholding pages. Rates are decimal fractions.

const PUBLISHER = "Arizona Department of Revenue";

module.exports = {
  stateCode: "AZ",
  stateName: "ARIZONA",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Arizona Form A-4, Employee's Arizona Withholding Election (2026)",
      publisher: PUBLISHER,
      url: "https://azdor.gov/sites/default/files/document/FORMS_WITHHOLDING_2026_A-4_f.pdf",
      revision: "ADOR 10121 (25), form year 2026, published 2026-01-01",
      retrievedOn: "2026-11-29",
      pages: "p. 1: box 1 (seven percentages and additional amount), box 2 (zero withholding), default 2.0%",
    },
    {
      title: "Employer's Instructions for the Arizona Form A-4 (2026)",
      publisher: PUBLISHER,
      url: "https://azdor.gov/sites/default/files/document/FORMS_WITHHOLDING_2026_A-4i.pdf",
      revision: "Form year 2026, published 2026-01-01",
      retrievedOn: "2026-11-29",
      pages: "default rate of 2.0% until a completed form is received; zero election renewed yearly",
    },
    {
      title: "Withholding Tax (business withholding page)",
      publisher: PUBLISHER,
      url: "https://azdor.gov/business/withholding-tax",
      revision: "Web page, no date printed",
      retrievedOn: "2026-11-29",
      pages: "list of percentages; 2.0% when Form A-4 is not completed within five days",
    },
    {
      title: "Withholding Calculations (worksheet with worked example)",
      publisher: PUBLISHER,
      url: "https://azdor.gov/businesses-arizona/withholding-tax/withholding-calculator",
      revision: "Web page, tax year 2023 and beyond",
      retrievedOn: "2026-11-29",
      pages: "worksheet lines 1-12: $2,000 per paycheck x 2.5% = $50.00, plus $4.55 additional",
    },
    {
      title: "Arizona Revised Statutes 43-401, Withholding tax; rates; election by employee",
      publisher: "Arizona State Legislature",
      url: "https://www.azleg.gov/ars/43/00401.htm",
      revision: "Current statute text as published by the Legislature",
      retrievedOn: "2026-11-29",
      pages: "subsections A and E",
    },
    {
      title: "Arizona State Income Tax Withholding (bulletin NFC-23-1686066172, cross-check only)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2023/1686066172.htm",
      revision: "Published 2023-06-06",
      retrievedOn: "2026-11-29",
      pages: "percentages 0.0-3.5 and default 2.0%",
    },
  ],
  params: {
    // Form A-4 box 1: percentages of gross taxable wages the employee may elect.
    electionRates: [0.005, 0.01, 0.015, 0.02, 0.025, 0.03, 0.035],
    // Percentage the employer must withhold when no completed Form A-4 is on file.
    defaultRate: 0.02,
    // Form A-4 box 2: an employee who expects no Arizona tax liability may elect zero.
    zeroWithholdingElectionAllowed: true,
  },
};
