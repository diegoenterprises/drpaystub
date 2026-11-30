"use strict";

// Federal payroll rules for wages paid in 2024 (IRS Publication 15-T (2024), final, Dec 12, 2023).
// Rows: [at least, but less than, tentative amount, rate] in dollars, exactly
// as the annual "Percentage Method Tables for Automated Payroll Systems" print them.

const { buildFederalRulePack } = require("./build-federal-pack");

module.exports = buildFederalRulePack({
  taxYear: 2024,
  version: "1.0.0",
  certificationStatus: "verified",
  productionEnabled: true,
  statusNote: "Transcribed from the final Publication 15-T (2024); every row reproduced from Rev. Proc. 2023-34.",
  sourceArtifacts: [
    {
      "id": "IRS-P15T-2024",
      "title": "Publication 15-T (2024), Federal Income Tax Withholding Methods",
      "url": "https://www.irs.gov/pub/irs-prior/p15t--2024.pdf",
      "revision": "Dec 12, 2023"
    },
    {
      "id": "IRS-RP-2023-34",
      "title": "Rev. Proc. 2023-34",
      "url": "https://www.irs.gov/pub/irs-drop/rp-23-34.pdf"
    },
    {
      "id": "SSA-CBB",
      "title": "Contribution and Benefit Base",
      "url": "https://www.ssa.gov/oact/cola/cbb.html"
    }
  ],
  socialSecurityWageBase: 168_600,
  step1g: { marriedFilingJointly: 12_900, other: 8_600 },
  w4Step3: {"qualifyingChild":2000,"otherDependent":500},
  additionalStandardDeduction: {"married":1550,"unmarried":1950},
  nonresidentAlienAdditionalAmounts: {"weekly":280.8,"biweekly":561.5,"semimonthly":608.3,"monthly":1216.7,"quarterly":3650,"semiannual":7300,"annual":14600,"daily":56.2},
  inflationAdjustments: {
    "standardDeduction": {
      "marriedFilingJointly": 29200,
      "singleOrMarriedFilingSeparately": 14600,
      "headOfHousehold": 21900
    },
    "brackets": {
      "marriedFilingJointly": [
        23200,
        94300,
        201050,
        383900,
        487450,
        731200
      ],
      "singleOrMarriedFilingSeparately": [
        11600,
        47150,
        100525,
        191950,
        243725,
        609350
      ],
      "headOfHousehold": [
        16550,
        63100,
        100500,
        191950,
        243700,
        609350
      ]
    }
  },
  standard: {
    marriedFilingJointly: [
      [0, 16_300, 0, 0],
      [16_300, 39_500, 0, 0.1],
      [39_500, 110_600, 2_320, 0.12],
      [110_600, 217_350, 10_852, 0.22],
      [217_350, 400_200, 34_337, 0.24],
      [400_200, 503_750, 78_221, 0.32],
      [503_750, 747_500, 111_357, 0.35],
      [747_500, null, 196669.5, 0.37],
    ],
    singleOrMarriedFilingSeparately: [
      [0, 6_000, 0, 0],
      [6_000, 17_600, 0, 0.1],
      [17_600, 53_150, 1_160, 0.12],
      [53_150, 106_525, 5_426, 0.22],
      [106_525, 197_950, 17168.5, 0.24],
      [197_950, 249_725, 39110.5, 0.32],
      [249_725, 615_350, 55678.5, 0.35],
      [615_350, null, 183647.25, 0.37],
    ],
    headOfHousehold: [
      [0, 13_300, 0, 0],
      [13_300, 29_850, 0, 0.1],
      [29_850, 76_400, 1_655, 0.12],
      [76_400, 113_800, 7_241, 0.22],
      [113_800, 205_250, 15_469, 0.24],
      [205_250, 257_000, 37_417, 0.32],
      [257_000, 622_650, 53_977, 0.35],
      [622_650, null, 181954.5, 0.37],
    ],
  },
  step2Checked: {
    marriedFilingJointly: [
      [0, 14_600, 0, 0],
      [14_600, 26_200, 0, 0.1],
      [26_200, 61_750, 1_160, 0.12],
      [61_750, 115_125, 5_426, 0.22],
      [115_125, 206_550, 17168.5, 0.24],
      [206_550, 258_325, 39110.5, 0.32],
      [258_325, 380_200, 55678.5, 0.35],
      [380_200, null, 98334.75, 0.37],
    ],
    singleOrMarriedFilingSeparately: [
      [0, 7_300, 0, 0],
      [7_300, 13_100, 0, 0.1],
      [13_100, 30_875, 580, 0.12],
      [30_875, 57_563, 2_713, 0.22],
      [57_563, 103_275, 8584.25, 0.24],
      [103_275, 129_163, 19555.25, 0.32],
      [129_163, 311_975, 27839.25, 0.35],
      [311_975, null, 91823.63, 0.37],
    ],
    headOfHousehold: [
      [0, 10_950, 0, 0],
      [10_950, 19_225, 0, 0.1],
      [19_225, 42_500, 827.5, 0.12],
      [42_500, 61_200, 3620.5, 0.22],
      [61_200, 106_925, 7734.5, 0.24],
      [106_925, 132_800, 18708.5, 0.32],
      [132_800, 315_625, 26988.5, 0.35],
      [315_625, null, 90977.25, 0.37],
    ],
  },
});
