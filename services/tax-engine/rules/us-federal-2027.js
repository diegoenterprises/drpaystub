"use strict";

// Federal payroll rules for wages paid on or after January 1, 2027.
// Tables: IRS early-release draft Publication 15-T (2027) dated Nov 9, 2026 (Excel attachment),
// which equals the tables produced from Rev. Proc. 2026-35 (final) by the IRS's standing method.
// Social Security wage base: SSA announcement of Oct 14, 2026 (final).
// Rows: [at least, but less than, tentative amount, rate] in dollars, exactly
// as the annual "Percentage Method Tables for Automated Payroll Systems" print them.

const { buildFederalRulePack } = require("./build-federal-pack");

module.exports = buildFederalRulePack({
  taxYear: 2027,
  version: "1.0.0-draft-tables",
  certificationStatus: "official-inputs-draft-tables",
  productionEnabled: true,
  statusNote: "Wage base (SSA) and inflation adjustments (Rev. Proc. 2026-35) are final. The withholding tables are the IRS's early-release draft of Publication 15-T (2027) and match the tables derived from Rev. Proc. 2026-35; re-verify against the final Publication 15-T (2027) when the IRS posts it (prior finals were dated Dec 12, Dec 9 and Dec 3). The Step 3 child amount follows the 2027 section 24(a) credit ($2,300); the 2027 Form W-4 was still a placeholder draft on 2026-11-29.",
  sourceArtifacts: [
    {
      "id": "IRS-P15T-2027-DRAFT",
      "title": "Publication 15-T (2027) early release draft, with Excel attachment of 2027 tables",
      "url": "https://www.irs.gov/pub/irs-dft/p15t--dft.pdf",
      "revision": "Draft, Nov 9, 2026 (attachment Nov 12, 2026)"
    },
    {
      "id": "IRS-RP-2026-35",
      "title": "Rev. Proc. 2026-35 (inflation adjustments for 2027)",
      "url": "https://www.irs.gov/pub/irs-drop/rp-26-35.pdf",
      "revision": "Nov 5, 2026"
    },
    {
      "id": "SSA-COLA-2027",
      "title": "SSA 2027 Cost-of-Living Adjustment fact sheet",
      "url": "https://www.ssa.gov/news/en/cola/factsheets/2027.html",
      "revision": "Oct 14, 2026"
    },
    {
      "id": "SSA-CBB",
      "title": "Contribution and Benefit Base",
      "url": "https://www.ssa.gov/oact/cola/cbb.html"
    }
  ],
  socialSecurityWageBase: 192_300,
  step1g: { marriedFilingJointly: 12_900, other: 8_600 },
  w4Step3: {"qualifyingChild":2300,"otherDependent":500,"note":"Per-child amount taken from the 2027 section 24(a) credit in Rev. Proc. 2026-35; confirm against the final 2027 Form W-4."},
  additionalStandardDeduction: {"married":1700,"unmarried":2100},
  nonresidentAlienAdditionalAmounts: {"weekly":319.2,"biweekly":638.5,"semimonthly":691.7,"monthly":1383.3,"quarterly":4150,"semiannual":8300,"annual":16600,"daily":63.8},
  inflationAdjustments: {
    "standardDeduction": {
      "marriedFilingJointly": 33200,
      "singleOrMarriedFilingSeparately": 16600,
      "headOfHousehold": 24925
    },
    "brackets": {
      "marriedFilingJointly": [
        25600,
        104050,
        218250,
        416650,
        529100,
        793650
      ],
      "singleOrMarriedFilingSeparately": [
        12800,
        52025,
        109125,
        208325,
        264550,
        661375
      ],
      "headOfHousehold": [
        18250,
        69650,
        109100,
        208300,
        264550,
        661350
      ]
    }
  },
  standard: {
    marriedFilingJointly: [
      [0, 20_300, 0, 0],
      [20_300, 45_900, 0, 0.1],
      [45_900, 124_350, 2_560, 0.12],
      [124_350, 238_550, 11_974, 0.22],
      [238_550, 436_950, 37_098, 0.24],
      [436_950, 549_400, 84_714, 0.32],
      [549_400, 813_950, 120_698, 0.35],
      [813_950, null, 213290.5, 0.37],
    ],
    singleOrMarriedFilingSeparately: [
      [0, 8_000, 0, 0],
      [8_000, 20_800, 0, 0.1],
      [20_800, 60_025, 1_280, 0.12],
      [60_025, 117_125, 5_987, 0.22],
      [117_125, 216_325, 18_549, 0.24],
      [216_325, 272_550, 42_357, 0.32],
      [272_550, 669_375, 60_349, 0.35],
      [669_375, null, 199237.75, 0.37],
    ],
    headOfHousehold: [
      [0, 16_325, 0, 0],
      [16_325, 34_575, 0, 0.1],
      [34_575, 85_975, 1_825, 0.12],
      [85_975, 125_425, 7_993, 0.22],
      [125_425, 224_625, 16_672, 0.24],
      [224_625, 280_875, 40_480, 0.32],
      [280_875, 677_675, 58_480, 0.35],
      [677_675, null, 197_360, 0.37],
    ],
  },
  step2Checked: {
    marriedFilingJointly: [
      [0, 16_600, 0, 0],
      [16_600, 29_400, 0, 0.1],
      [29_400, 68_625, 1_280, 0.12],
      [68_625, 125_725, 5_987, 0.22],
      [125_725, 224_925, 18_549, 0.24],
      [224_925, 281_150, 42_357, 0.32],
      [281_150, 413_425, 60_349, 0.35],
      [413_425, null, 106645.25, 0.37],
    ],
    singleOrMarriedFilingSeparately: [
      [0, 8_300, 0, 0],
      [8_300, 14_700, 0, 0.1],
      [14_700, 34_313, 640, 0.12],
      [34_313, 62_863, 2993.5, 0.22],
      [62_863, 112_463, 9274.5, 0.24],
      [112_463, 140_575, 21178.5, 0.32],
      [140_575, 338_988, 30174.5, 0.35],
      [338_988, null, 99618.88, 0.37],
    ],
    headOfHousehold: [
      [0, 12_463, 0, 0],
      [12_463, 21_588, 0, 0.1],
      [21_588, 47_288, 912.5, 0.12],
      [47_288, 67_013, 3996.5, 0.22],
      [67_013, 116_613, 8_336, 0.24],
      [116_613, 144_738, 20_240, 0.32],
      [144_738, 343_138, 29_240, 0.35],
      [343_138, null, 98_680, 0.37],
    ],
  },
});
