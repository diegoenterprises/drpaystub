"use strict";

// Builds a federal rule pack in the same cents/basis-point schema as the
// hand-transcribed 2026 pack, from tables written the way Publication 15-T
// prints them (dollars, percent as a decimal fraction).

const { deepFreeze } = require("../canonical");

const PERIODS_PER_YEAR = Object.freeze({
  annual: 1,
  semiannual: 2,
  quarterly: 4,
  monthly: 12,
  semimonthly: 24,
  biweekly: 26,
  weekly: 52,
  daily: 260,
});

const FILING_STATUSES = Object.freeze([
  "marriedFilingJointly",
  "singleOrMarriedFilingSeparately",
  "headOfHousehold",
]);

function toCents(dollars, name) {
  const cents = Math.round(dollars * 100);
  if (!Number.isSafeInteger(cents) || Math.abs(cents - dollars * 100) > 1e-6) {
    throw new TypeError(`${name} is not an exact cent amount: ${dollars}`);
  }
  return cents;
}

function toBasisPoints(rate, name) {
  const basisPoints = Math.round(rate * 10000);
  if (!Number.isSafeInteger(basisPoints) || Math.abs(basisPoints - rate * 10000) > 1e-9) {
    throw new TypeError(`${name} is not an exact basis-point rate: ${rate}`);
  }
  return basisPoints;
}

// rows: [[atLeast, butLessThan | null, tentativeAmount, rate], ...] in dollars
function buildSchedule(rows, name) {
  let previousUpper = 0;
  return rows.map(([lower, upper, base, rate], index) => {
    if (lower !== previousUpper) {
      throw new RangeError(`${name} row ${index} does not start where the previous row ended`);
    }
    if (upper === null && index !== rows.length - 1) {
      throw new RangeError(`${name} has an open-ended row before the last row`);
    }
    previousUpper = upper;
    return {
      lowerCents: toCents(lower, `${name}[${index}].lower`),
      upperCents: upper === null ? null : toCents(upper, `${name}[${index}].upper`),
      baseTaxCents: toCents(base, `${name}[${index}].base`),
      rateBasisPoints: toBasisPoints(rate, `${name}[${index}].rate`),
    };
  });
}

function buildScheduleFamily(family, name) {
  return Object.fromEntries(
    FILING_STATUSES.map((status) => {
      if (!Array.isArray(family[status])) throw new TypeError(`${name}.${status} is missing`);
      return [status, buildSchedule(family[status], `${name}.${status}`)];
    })
  );
}

function centsMap(map, name) {
  return Object.fromEntries(
    Object.entries(map).map(([key, dollars]) => [key, toCents(dollars, `${name}.${key}`)])
  );
}

function buildFederalRulePack(spec) {
  const wageBaseCents = toCents(spec.socialSecurityWageBase, "socialSecurityWageBase");
  const maximumEmployeeSocialSecurityTaxCents = Math.round((wageBaseCents * 620) / 10000);
  return deepFreeze({
    schemaVersion: "1.0.0",
    id: `us-federal-payroll-${spec.taxYear}`,
    version: spec.version,
    jurisdiction: "US-FED",
    taxYear: spec.taxYear,
    effectiveFrom: `${spec.taxYear}-01-01`,
    effectiveTo: `${spec.taxYear}-12-31`,
    certificationStatus: spec.certificationStatus,
    productionEnabled: spec.productionEnabled,
    statusNote: spec.statusNote,
    roundingPolicyId: "usd-nearest-cent-half-up-per-component-v1",
    sourceArtifacts: spec.sourceArtifacts,
    periodsPerYear: PERIODS_PER_YEAR,
    w4: {
      supportedVersions: [spec.taxYear],
      standardAdjustmentCents: {
        marriedFilingJointly: toCents(spec.step1g.marriedFilingJointly, "step1g.mfj"),
        singleOrMarriedFilingSeparately: toCents(spec.step1g.other, "step1g.other"),
        headOfHousehold: toCents(spec.step1g.other, "step1g.other"),
      },
      nonresidentAlienAdjustmentCents: centsMap(
        spec.nonresidentAlienAdditionalAmounts,
        "nonresidentAlienAdditionalAmounts"
      ),
      step3: {
        qualifyingChildCents: toCents(spec.w4Step3.qualifyingChild, "w4Step3.qualifyingChild"),
        otherDependentCents: toCents(spec.w4Step3.otherDependent, "w4Step3.otherDependent"),
        incomeLimitCents: {
          marriedFilingJointly: 40_000_000,
          singleOrMarriedFilingSeparately: 20_000_000,
          headOfHousehold: 20_000_000,
        },
        note: spec.w4Step3.note || null,
      },
      additionalStandardDeductionCents: {
        married: toCents(spec.additionalStandardDeduction.married, "additionalStandardDeduction.married"),
        unmarried: toCents(spec.additionalStandardDeduction.unmarried, "additionalStandardDeduction.unmarried"),
      },
    },
    withholdingSchedules: {
      standard: buildScheduleFamily(spec.standard, "standard"),
      step2Checked: buildScheduleFamily(spec.step2Checked, "step2Checked"),
    },
    fica: {
      socialSecurityWageBaseCents: wageBaseCents,
      socialSecurityRateBasisPoints: 620,
      maximumEmployeeSocialSecurityTaxCents,
      medicareRateBasisPoints: 145,
      additionalMedicareRateBasisPoints: 90,
      additionalMedicareEmployerThresholdCents: 20_000_000,
    },
    supplementalFederalWithholding: {
      aggregateThresholdCents: 100_000_000,
      optionalFlatRateBasisPoints: 2_200,
      mandatoryExcessRateBasisPoints: 3_700,
    },
    inflationAdjustments: spec.inflationAdjustments || null,
  });
}

/**
 * Reproduces the Publication 15-T annual percentage-method tables from the
 * year's standard deduction and statutory brackets (the IRS's own construction):
 *   STANDARD threshold = (standard deduction - Worksheet 1A line 1g) + bracket start
 *   Step 2 threshold   = (standard deduction + bracket start) / 2, half dollars rounded up
 *   STANDARD amounts   = cumulative tax at the statutory rates
 *   Step 2 amounts     = half the same status's cumulative amounts, to the cent
 * (For married filing jointly the Step 2 table is the single filer's unhalved
 * table, which is the same thing as halving the joint figures.)
 * Used only to cross-check transcribed tables, never to invent a year's rules.
 */
function deriveSchedules({ standardDeduction, brackets, step1g }) {
  const RATES = [0.1, 0.12, 0.22, 0.24, 0.32, 0.35, 0.37];
  const roundUpHalfDollar = (value) => Math.floor(value + 0.5);
  const cents = (value) => Math.round(value * 100 + 1e-7) / 100;
  const derive = (status, bracketStarts, offset, scale) => {
    const starts = [0, ...bracketStarts];
    const thresholds = starts.map((start) => roundUpHalfDollar((start + offset) * scale));
    const rows = [[0, thresholds[0], 0, 0]];
    let cumulative = 0;
    for (let index = 0; index < RATES.length; index += 1) {
      if (index > 0) cumulative += (starts[index] - starts[index - 1]) * RATES[index - 1];
      rows.push([
        thresholds[index],
        index === RATES.length - 1 ? null : thresholds[index + 1],
        cents(cumulative * scale),
        RATES[index],
      ]);
    }
    return rows;
  };
  const adjustment = (status) =>
    status === "marriedFilingJointly" ? step1g.marriedFilingJointly : step1g.other;
  const standard = {};
  const step2Checked = {};
  for (const status of FILING_STATUSES) {
    standard[status] = derive(status, brackets[status], standardDeduction[status] - adjustment(status), 1);
    step2Checked[status] = derive(status, brackets[status], standardDeduction[status], 0.5);
  }
  return { standard, step2Checked };
}

module.exports = {
  FILING_STATUSES,
  PERIODS_PER_YEAR,
  buildFederalRulePack,
  deriveSchedules,
};
