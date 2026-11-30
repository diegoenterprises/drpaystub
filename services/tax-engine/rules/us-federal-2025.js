"use strict";

// Federal payroll rules for wages paid in 2025 (IRS Publication 15-T (2025), final, Dec 9, 2024;
// not reissued after P.L. 119-21 — IRS news release IR-2025-82).
// Rows: [at least, but less than, tentative amount, rate] in dollars, exactly
// as the annual "Percentage Method Tables for Automated Payroll Systems" print them.

const { buildFederalRulePack } = require("./build-federal-pack");

module.exports = buildFederalRulePack({
  taxYear: 2025,
  version: "1.0.0",
  certificationStatus: "verified",
  productionEnabled: true,
  statusNote: "Transcribed from the final Publication 15-T (2025); every row reproduced from Rev. Proc. 2024-40. The IRS did not change 2025 withholding tables after the July 2025 legislation (IR-2025-82).",
  sourceArtifacts: [
    {
      "id": "IRS-P15T-2025",
      "title": "Publication 15-T (2025), Federal Income Tax Withholding Methods",
      "url": "https://www.irs.gov/pub/irs-prior/p15t--2025.pdf",
      "revision": "Dec 9, 2024"
    },
    {
      "id": "IRS-RP-2024-40",
      "title": "Rev. Proc. 2024-40",
      "url": "https://www.irs.gov/pub/irs-drop/rp-24-40.pdf"
    },
    {
      "id": "IRS-IR-2025-82",
      "title": "IRS announces no changes to individual information returns or withholding tables for 2025",
      "url": "https://www.irs.gov/newsroom/irs-announces-no-changes-to-individual-information-returns-or-withholding-tables-for-2025-under-the-one-big-beautiful-bill-act"
    },
    {
      "id": "SSA-CBB",
      "title": "Contribution and Benefit Base",
      "url": "https://www.ssa.gov/oact/cola/cbb.html"
    }
  ],
  socialSecurityWageBase: 176_100,
  step1g: { marriedFilingJointly: 12_900, other: 8_600 },
  w4Step3: {"qualifyingChild":2000,"otherDependent":500},
  additionalStandardDeduction: {"married":1600,"unmarried":2000},
  nonresidentAlienAdditionalAmounts: {"weekly":288.5,"biweekly":576.9,"semimonthly":625,"monthly":1250,"quarterly":3750,"semiannual":7500,"annual":15000,"daily":57.7},
  inflationAdjustments: {
    "standardDeduction": {
      "marriedFilingJointly": 30000,
      "singleOrMarriedFilingSeparately": 15000,
      "headOfHousehold": 22500
    },
    "brackets": {
      "marriedFilingJointly": [
        23850,
        96950,
        206700,
        394600,
        501050,
        751600
      ],
      "singleOrMarriedFilingSeparately": [
        11925,
        48475,
        103350,
        197300,
        250525,
        626350
      ],
      "headOfHousehold": [
        17000,
        64850,
        103350,
        197300,
        250500,
        626350
      ]
    }
  },
  standard: {
    marriedFilingJointly: [
      [0, 17_100, 0, 0],
      [17_100, 40_950, 0, 0.1],
      [40_950, 114_050, 2_385, 0.12],
      [114_050, 223_800, 11_157, 0.22],
      [223_800, 411_700, 35_302, 0.24],
      [411_700, 518_150, 80_398, 0.32],
      [518_150, 768_700, 114_462, 0.35],
      [768_700, null, 202154.5, 0.37],
    ],
    singleOrMarriedFilingSeparately: [
      [0, 6_400, 0, 0],
      [6_400, 18_325, 0, 0.1],
      [18_325, 54_875, 1192.5, 0.12],
      [54_875, 109_750, 5578.5, 0.22],
      [109_750, 203_700, 17_651, 0.24],
      [203_700, 256_925, 40_199, 0.32],
      [256_925, 632_750, 57_231, 0.35],
      [632_750, null, 188769.75, 0.37],
    ],
    headOfHousehold: [
      [0, 13_900, 0, 0],
      [13_900, 30_900, 0, 0.1],
      [30_900, 78_750, 1_700, 0.12],
      [78_750, 117_250, 7_442, 0.22],
      [117_250, 211_200, 15_912, 0.24],
      [211_200, 264_400, 38_460, 0.32],
      [264_400, 640_250, 55_484, 0.35],
      [640_250, null, 187031.5, 0.37],
    ],
  },
  step2Checked: {
    marriedFilingJointly: [
      [0, 15_000, 0, 0],
      [15_000, 26_925, 0, 0.1],
      [26_925, 63_475, 1192.5, 0.12],
      [63_475, 118_350, 5578.5, 0.22],
      [118_350, 212_300, 17_651, 0.24],
      [212_300, 265_525, 40_199, 0.32],
      [265_525, 390_800, 57_231, 0.35],
      [390_800, null, 101077.25, 0.37],
    ],
    singleOrMarriedFilingSeparately: [
      [0, 7_500, 0, 0],
      [7_500, 13_463, 0, 0.1],
      [13_463, 31_738, 596.25, 0.12],
      [31_738, 59_175, 2789.25, 0.22],
      [59_175, 106_150, 8825.5, 0.24],
      [106_150, 132_763, 20099.5, 0.32],
      [132_763, 320_675, 28615.5, 0.35],
      [320_675, null, 94384.88, 0.37],
    ],
    headOfHousehold: [
      [0, 11_250, 0, 0],
      [11_250, 19_750, 0, 0.1],
      [19_750, 43_675, 850, 0.12],
      [43_675, 62_925, 3_721, 0.22],
      [62_925, 109_900, 7_956, 0.24],
      [109_900, 136_500, 19_230, 0.32],
      [136_500, 324_425, 27_742, 0.35],
      [324_425, null, 93515.75, 0.37],
    ],
  },
});
