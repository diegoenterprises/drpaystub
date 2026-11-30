"use strict";

const { deepFreeze } = require("../canonical");

function row(lowerDollars, upperDollars, baseTaxCents, rateBasisPoints) {
  return {
    lowerCents: lowerDollars * 100,
    upperCents: upperDollars === null ? null : upperDollars * 100,
    baseTaxCents,
    rateBasisPoints,
  };
}

const US_FEDERAL_2026_RULE_PACK = {
  schemaVersion: "1.0.0",
  id: "us-federal-payroll-2026",
  version: "1.0.0",
  jurisdiction: "US-FED",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  effectiveTo: "2026-12-31",
  certificationStatus: "verified",
  productionEnabled: true,
  statusNote:
    "Transcribed from the final Publication 15-T (2026, Dec 3, 2025); all 48 annual table rows reproduce from Rev. Proc. 2025-32 and pass the official-source golden vectors.",
  roundingPolicyId: "usd-nearest-cent-half-up-per-component-v1",
  sourceArtifacts: [
    {
      id: "IRS-P15T-2026",
      url: "https://www.irs.gov/pub/irs-pdf/p15t.pdf",
      sha256: "31b3e2428628e8d2e40f6266c2c8f1b9b0b6ccd24607895f9b3be3d9d306d3fb",
      relevantPages: [6, 9, 10, 11, 12],
    },
    {
      id: "IRS-P15-2026",
      url: "https://www.irs.gov/pub/irs-pdf/p15.pdf",
      sha256: "b46c3622439d8521e3a0faca4cd5b5ece3451b526f65f06a5e38d5c9f804c88b",
      relevantPages: [23, 24, 26, 27, 29, 30],
    },
    {
      id: "IRS-IW2W3-2026",
      url: "https://www.irs.gov/pub/irs-pdf/iw2w3.pdf",
      sha256: "d16b9f506f039f5af24f01fad699b0b60d392ac7920fcff528c7d97740c792b6",
      relevantPages: [2, 18, 19],
    },
    {
      id: "SSA-CBB-2026",
      url: "https://www.ssa.gov/OACT/cola/cbb.html",
    },
  ],
  periodsPerYear: {
    annual: 1,
    semiannual: 2,
    quarterly: 4,
    monthly: 12,
    semimonthly: 24,
    biweekly: 26,
    weekly: 52,
    daily: 260,
  },
  w4: {
    supportedVersions: [2026],
    standardAdjustmentCents: {
      marriedFilingJointly: 1_290_000,
      singleOrMarriedFilingSeparately: 860_000,
      headOfHousehold: 860_000,
    },
    nonresidentAlienAdjustmentCents: {
      annual: 1_610_000,
      semiannual: 805_000,
      quarterly: 402_500,
      monthly: 134_170,
      semimonthly: 67_080,
      biweekly: 61_920,
      weekly: 30_960,
      daily: 6_190,
    },
    // Form W-4 (2026) Step 3: per qualifying child under 17 / per other
    // dependent, available up to the stated total-income limits.
    step3: {
      qualifyingChildCents: 220_000,
      otherDependentCents: 50_000,
      incomeLimitCents: {
        marriedFilingJointly: 40_000_000,
        singleOrMarriedFilingSeparately: 20_000_000,
        headOfHousehold: 20_000_000,
      },
      note: null,
    },
    // Rev. Proc. 2025-32: additional standard deduction for age 65 / blind.
    additionalStandardDeductionCents: { married: 165_000, unmarried: 205_000 },
  },
  withholdingSchedules: {
    standard: {
      marriedFilingJointly: [
        row(0, 19_300, 0, 0),
        row(19_300, 44_100, 0, 1_000),
        row(44_100, 120_100, 248_000, 1_200),
        row(120_100, 230_700, 1_160_000, 2_200),
        row(230_700, 422_850, 3_593_200, 2_400),
        row(422_850, 531_750, 8_204_800, 3_200),
        row(531_750, 788_000, 11_689_600, 3_500),
        row(788_000, null, 20_658_350, 3_700),
      ],
      singleOrMarriedFilingSeparately: [
        row(0, 7_500, 0, 0),
        row(7_500, 19_900, 0, 1_000),
        row(19_900, 57_900, 124_000, 1_200),
        row(57_900, 113_200, 580_000, 2_200),
        row(113_200, 209_275, 1_796_600, 2_400),
        row(209_275, 263_725, 4_102_400, 3_200),
        row(263_725, 648_100, 5_844_800, 3_500),
        row(648_100, null, 19_297_925, 3_700),
      ],
      headOfHousehold: [
        row(0, 15_550, 0, 0),
        row(15_550, 33_250, 0, 1_000),
        row(33_250, 83_000, 177_000, 1_200),
        row(83_000, 121_250, 774_000, 2_200),
        row(121_250, 217_300, 1_615_500, 2_400),
        row(217_300, 271_750, 3_920_700, 3_200),
        row(271_750, 656_150, 5_663_100, 3_500),
        row(656_150, null, 19_117_100, 3_700),
      ],
    },
    step2Checked: {
      marriedFilingJointly: [
        row(0, 16_100, 0, 0),
        row(16_100, 28_500, 0, 1_000),
        row(28_500, 66_500, 124_000, 1_200),
        row(66_500, 121_800, 580_000, 2_200),
        row(121_800, 217_875, 1_796_600, 2_400),
        row(217_875, 272_325, 4_102_400, 3_200),
        row(272_325, 400_450, 5_844_800, 3_500),
        row(400_450, null, 10_329_175, 3_700),
      ],
      singleOrMarriedFilingSeparately: [
        row(0, 8_050, 0, 0),
        row(8_050, 14_250, 0, 1_000),
        row(14_250, 33_250, 62_000, 1_200),
        row(33_250, 60_900, 290_000, 2_200),
        row(60_900, 108_938, 898_300, 2_400),
        row(108_938, 136_163, 2_051_200, 3_200),
        row(136_163, 328_350, 2_922_400, 3_500),
        row(328_350, null, 9_648_963, 3_700),
      ],
      headOfHousehold: [
        row(0, 12_075, 0, 0),
        row(12_075, 20_925, 0, 1_000),
        row(20_925, 45_800, 88_500, 1_200),
        row(45_800, 64_925, 387_000, 2_200),
        row(64_925, 112_950, 807_750, 2_400),
        row(112_950, 140_175, 1_960_350, 3_200),
        row(140_175, 332_375, 2_831_550, 3_500),
        row(332_375, null, 9_558_550, 3_700),
      ],
    },
  },
  fica: {
    socialSecurityWageBaseCents: 18_450_000,
    socialSecurityRateBasisPoints: 620,
    maximumEmployeeSocialSecurityTaxCents: 1_143_900,
    medicareRateBasisPoints: 145,
    additionalMedicareRateBasisPoints: 90,
    additionalMedicareEmployerThresholdCents: 20_000_000,
  },
  supplementalFederalWithholding: {
    aggregateThresholdCents: 100_000_000,
    optionalFlatRateBasisPoints: 2_200,
    mandatoryExcessRateBasisPoints: 3_700,
  },
  // Rev. Proc. 2025-32 inputs the tables are built from (cross-check only).
  inflationAdjustments: {
    standardDeduction: {
      marriedFilingJointly: 32_200,
      singleOrMarriedFilingSeparately: 16_100,
      headOfHousehold: 24_150,
    },
    brackets: {
      marriedFilingJointly: [24_800, 100_800, 211_400, 403_550, 512_450, 768_700],
      singleOrMarriedFilingSeparately: [12_400, 50_400, 105_700, 201_775, 256_225, 640_600],
      headOfHousehold: [17_700, 67_450, 105_700, 201_750, 256_200, 640_600],
    },
  },
};

module.exports = deepFreeze(US_FEDERAL_2026_RULE_PACK);
