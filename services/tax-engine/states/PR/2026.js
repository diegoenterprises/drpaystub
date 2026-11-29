"use strict";

// Puerto Rico income tax withholding on wages: rule pack for wages paid in 2026.
//
// Every number below was read on 2026-11-29 from the Departamento de Hacienda
// employer's guide "Retención en el origen de la contribución sobre ingresos en el
// caso de salarios - Instrucciones a los patronos / Withholding of Income Tax at
// Source on Wages - Employer's Guide", whose cover states that its tables apply to
// wages paid after December 31, 2016 (Appendix 1 and Appendix 2, pp. 24-26).
//
// Hacienda has not reissued the guide: on the retrieval date its "Tablas de
// retención / Withholding Tables" page still listed this booklet as the most recent
// one ("salarios pagados después del 31 de diciembre de 2016"), and the current
// Form 499 R-4.1 is the December 2016 revision. The pack therefore keeps
// taxYear 2026 and cites the in-force publication (see docs/certification/states/PR.md).
//
// The guide prints one exemption row and one percentage table per payroll period.
// The per-period amounts are NOT the annual amounts divided by the number of
// periods (they are rounded in the booklet, and the daily table is built on a
// 250-day year), so the formula looks each period up directly and never annualizes.

module.exports = {
  stateCode: "PR",
  stateName: "PUERTO RICO",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title:
        "Retención en el origen de la contribución sobre ingresos en el caso de salarios - Instrucciones a los patronos / Withholding of Income Tax at Source on Wages - Employer's Guide (tables applicable to wages paid after December 31, 2016)",
      publisher: "Departamento de Hacienda de Puerto Rico (Puerto Rico Department of the Treasury)",
      url: "https://hacienda.pr.gov/sites/default/files/tablas_retencion_2017_2.pdf",
      revision: "No revision date printed; cover: tables applicable to wages paid after December 31, 2016",
      retrievedOn: "2026-11-29",
      pages:
        "pp. 1-4 (withholding computation, examples A and B); pp. 5-7 (alternative withholding); pp. 8-15 (supplementary salaries, examples A-D); Appendix 1 p. 24; Appendix 2 pp. 25-26; Appendix 3 p. 27",
    },
    {
      title: "Tablas de retención / Withholding Tables (list of the withholding booklets in force by wage-payment date)",
      publisher: "Departamento de Hacienda de Puerto Rico",
      url: "https://hacienda.pr.gov/comerciantes/patronos-y-agentes-retenedores/tablas-de-retencion-withholding-tables",
      revision: "Web page as retrieved",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "Form 499 R-4.1, Withholding Exemption Certificate (Formulario 499 R-4, Certificado de Exención para la Retención)",
      publisher: "Departamento de Hacienda de Puerto Rico",
      url: "https://hacienda.pr.gov/sites/default/files/documentos/499_r-4_1.pdf",
      revision: "Rev. Dec 2 16 (Rev. 2 dic 16)",
      retrievedOn: "2026-11-29",
      pages: "Parts A-D and instructions",
    },
    {
      title: "Carta Circular Núm. 1300-37-23 (withholding on wages follows the Manual para Patronos and Form 499 R-4)",
      publisher: "Departamento de Hacienda de Puerto Rico",
      url: "https://hacienda.pr.gov/publicaciones/carta-circular-num-1300-37-23",
      revision: "June 13, 2023",
      retrievedOn: "2026-11-29",
      pages: "n/a",
    },
    {
      title: "Form 499R-2/W-2PR, Withholding Statement 2026 (informative copy; exempt salary code E)",
      publisher: "Departamento de Hacienda de Puerto Rico",
      url: "https://hacienda.pr.gov/sites/default/files/documentos/comprobante_de_retencion_2026_informativo.pdf",
      revision: "Rev. 05.26",
      retrievedOn: "2026-11-29",
      pages: "Instructions for boxes 16-18",
    },
  ],
  params: {
    // payPeriodsPerYear -> payroll period row of Appendix 1 / table of Appendix 2.
    payrollPeriods: {
      52: "weekly",
      26: "biweekly",
      24: "semimonthly",
      12: "monthly",
      4: "quarterly",
      2: "semiannual",
      1: "annual",
      260: "daily",
    },

    // Appendix 1, "Table to Compute Withholding Exemption" (dollars per payroll period).
    //   individualComplete: individual taxpayer claiming all of the personal exemption
    //   marriedComplete:    married filing jointly claiming all of the personal exemption
    //   marriedHalf:        married filing jointly claiming half, or married living with
    //                       spouse choosing the optional computation and claiming all
    //   veteran:            additional for veterans
    //   dependent:          for each dependent
    //   allowance:          for each allowance based on deductions
    //   dependentHalf:      exemption for dependents (optional computation, joint custody
    //                       or married filing separately), for each dependent
    // Footnote: a person who claims "None" of the personal exemption is deducted $0.00.
    exemptions: {
      weekly: {
        individualComplete: 67,
        marriedComplete: 135,
        marriedHalf: 67,
        veteran: 29,
        dependent: 48,
        allowance: 9.5,
        dependentHalf: 24,
      },
      biweekly: {
        individualComplete: 135,
        marriedComplete: 270,
        marriedHalf: 135,
        veteran: 57.5,
        dependent: 96,
        allowance: 19,
        dependentHalf: 48,
      },
      semimonthly: {
        individualComplete: 146,
        marriedComplete: 292,
        marriedHalf: 146,
        veteran: 62.5,
        dependent: 104,
        allowance: 21,
        dependentHalf: 52,
      },
      monthly: {
        individualComplete: 292,
        marriedComplete: 583,
        marriedHalf: 292,
        veteran: 125,
        dependent: 208,
        allowance: 41.5,
        dependentHalf: 104,
      },
      quarterly: {
        individualComplete: 875,
        marriedComplete: 1750,
        marriedHalf: 875,
        veteran: 375,
        dependent: 625,
        allowance: 125,
        dependentHalf: 312.5,
      },
      semiannual: {
        individualComplete: 1750,
        marriedComplete: 3500,
        marriedHalf: 1750,
        veteran: 750,
        dependent: 1250,
        allowance: 250,
        dependentHalf: 625,
      },
      annual: {
        individualComplete: 3500,
        marriedComplete: 7000,
        marriedHalf: 3500,
        veteran: 1500,
        dependent: 2500,
        allowance: 500,
        dependentHalf: 1250,
      },
      // "Daily or Miscellaneous (per day of such period)".
      daily: {
        individualComplete: 14,
        marriedComplete: 28,
        marriedHalf: 14,
        veteran: 6,
        dependent: 9.5,
        allowance: 2,
        dependentHalf: 4.75,
      },
    },

    // Appendix 2, "Tables to Determine the Tax to be Withheld" (percentage method).
    // Each row: amount of wages (wages in excess of the withholding exemption) that is
    // "in excess of" the previous row's upTo and "up to" this row's upTo is taxed at
    // rate x amount of wages, minus `minus`. The last row ("or more") has upTo null.
    percentageTables: {
      weekly: [
        { upTo: 173.1, rate: 0, minus: 0 },
        { upTo: 480.8, rate: 0.07, minus: 12.1 },
        { upTo: 798.1, rate: 0.14, minus: 45.8 },
        { upTo: 1182.7, rate: 0.25, minus: 133.6 },
        { upTo: null, rate: 0.33, minus: 228.2 },
      ],
      biweekly: [
        { upTo: 346.2, rate: 0, minus: 0 },
        { upTo: 961.5, rate: 0.07, minus: 24.2 },
        { upTo: 1596.2, rate: 0.14, minus: 91.5 },
        { upTo: 2365.4, rate: 0.25, minus: 267.1 },
        { upTo: null, rate: 0.33, minus: 456.3 },
      ],
      semimonthly: [
        { upTo: 375, rate: 0, minus: 0 },
        { upTo: 1041.7, rate: 0.07, minus: 26.3 },
        { upTo: 1729.2, rate: 0.14, minus: 99.2 },
        { upTo: 2562.5, rate: 0.25, minus: 289.4 },
        { upTo: null, rate: 0.33, minus: 494.4 },
      ],
      monthly: [
        { upTo: 750, rate: 0, minus: 0 },
        { upTo: 2083.3, rate: 0.07, minus: 52.5 },
        { upTo: 3458.3, rate: 0.14, minus: 198.3 },
        { upTo: 5125, rate: 0.25, minus: 578.7 },
        { upTo: null, rate: 0.33, minus: 988.7 },
      ],
      quarterly: [
        { upTo: 2250, rate: 0, minus: 0 },
        { upTo: 6250, rate: 0.07, minus: 157.5 },
        { upTo: 10375, rate: 0.14, minus: 595 },
        { upTo: 15375, rate: 0.25, minus: 1736.3 },
        { upTo: null, rate: 0.33, minus: 2966.3 },
      ],
      semiannual: [
        { upTo: 4500, rate: 0, minus: 0 },
        { upTo: 12500, rate: 0.07, minus: 315 },
        { upTo: 20750, rate: 0.14, minus: 1190 },
        { upTo: 30750, rate: 0.25, minus: 3472.5 },
        { upTo: null, rate: 0.33, minus: 5932.5 },
      ],
      annual: [
        { upTo: 9000, rate: 0, minus: 0 },
        { upTo: 25000, rate: 0.07, minus: 630 },
        { upTo: 41500, rate: 0.14, minus: 2380 },
        { upTo: 61500, rate: 0.25, minus: 6945 },
        { upTo: null, rate: 0.33, minus: 11865 },
      ],
      daily: [
        { upTo: 36, rate: 0, minus: 0 },
        { upTo: 100, rate: 0.07, minus: 2.5 },
        { upTo: 166, rate: 0.14, minus: 9.5 },
        { upTo: 246, rate: 0.25, minus: 27.8 },
        { upTo: null, rate: 0.33, minus: 47.5 },
      ],
    },

    // Rounding. The guide has no rounding sentence. Its worked example A (p. 4) prints
    // $1,534.50 x .07 as $107.41 (exactly $107.415) and the tax as $54.91, i.e. the
    // percentage product is cut to whole cents before the "Less (Appendix 2)" amount
    // is subtracted. The formula follows the printed example.
    percentageProductRounding: { places: 2, mode: "down" },

    // Form 499 R-4.1 / guide p. 1: wages of a resident aged 16 to 26 are exempt up to
    // this aggregate amount per year when the employee completes that part of the
    // certificate. Only applied when certificate.youthExemption is true (the wizard
    // does not collect age). The 2026 Form 499R-2/W-2PR still reports these wages as
    // exempt salaries code E (Code Section 1031.02(a)(37)).
    youthExemptWagesPerYear: 40000,
  },
};
