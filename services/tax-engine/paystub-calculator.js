"use strict";

// Pay-period tax calculator and year-to-date ledger.
//
// Everything is integer cents. Rules are resolved from the date the wages are
// PAID: a period paid on 2027-01-04 uses the 2027 federal tables, the 2027
// Social Security wage base and whatever state/local rules are in force on
// that date, even if the work was done in December 2026. Year-to-date figures
// are accumulated period by period, so wage-base limits (Social Security,
// state disability, local caps) and the Additional Medicare threshold are
// applied exactly where they are crossed.

const { resolveFederal, parseIsoDate } = require("./federal");
const { resolveState, normalizeStateKey, STATE_NAMES, MIRROR_CODE_TERRITORIES } = require("./states");
const { computeStatePayrollTaxes } = require("./state-payroll");
const { computeLocalTaxes } = require("./local");

const PAY_FREQUENCIES = Object.freeze({
  daily: 260,
  weekly: 52,
  biweekly: 26,
  semimonthly: 24,
  monthly: 12,
  quarterly: 4,
  semiannual: 2,
  annual: 1,
});

const FEDERAL_FILING_STATUS = Object.freeze({
  single: "singleOrMarriedFilingSeparately",
  marriedSeparate: "singleOrMarriedFilingSeparately",
  marriedJoint: "marriedFilingJointly",
  headOfHousehold: "headOfHousehold",
});

const TERRITORY_INCOME_TAX_LABEL = Object.freeze({
  GU: "Guam Income Tax",
  VI: "USVI Income Tax",
  MP: "CNMI Income Tax",
  AS: "Am. Samoa Income Tax",
});

function requireCents(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    const error = new Error(`${name} must be a nonnegative integer number of cents`);
    error.code = "PAYROLL_TAX_MONEY_INVALID";
    error.status = 422;
    throw error;
  }
  return value;
}

function emptyYtd() {
  return {
    grossCents: 0,
    federalIncomeTaxCents: 0,
    socialSecurityCents: 0,
    medicareCents: 0,
    stateIncomeTaxCents: 0,
    byCode: {},
  };
}

function normalizeProfile(profile) {
  if (!profile || typeof profile !== "object") throw new TypeError("profile is required");
  const stateCode = normalizeStateKey(profile.state);
  if (!stateCode) {
    const error = new Error(`Unknown state: ${profile.state}`);
    error.code = "PAYROLL_TAX_STATE_UNKNOWN";
    error.status = 422;
    throw error;
  }
  const workStateCode = normalizeStateKey(profile.workState) || stateCode;
  if (!Object.prototype.hasOwnProperty.call(FEDERAL_FILING_STATUS, profile.filingStatus)) {
    const error = new Error(`Unknown filing status: ${profile.filingStatus}`);
    error.code = "PAYROLL_TAX_W4_FILING_STATUS_UNSUPPORTED";
    error.status = 422;
    throw error;
  }
  if (!Object.prototype.hasOwnProperty.call(PAY_FREQUENCIES, profile.payFrequency)) {
    const error = new Error(`Unknown pay frequency: ${profile.payFrequency}`);
    error.code = "PAYROLL_TAX_PAY_FREQUENCY_UNSUPPORTED";
    error.status = 422;
    throw error;
  }
  const toCount = (value) => {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 20) : 0;
  };
  return {
    stateCode,
    stateName: STATE_NAMES[stateCode],
    workStateCode,
    filingStatus: profile.filingStatus,
    payFrequency: profile.payFrequency,
    payPeriodsPerYear: PAY_FREQUENCIES[profile.payFrequency],
    dependents: toCount(profile.dependents),
    age65OrBlindCount: toCount(profile.age65OrBlindCount),
    homeLocality: String(profile.homeLocality ?? "").trim(),
    workLocality: String(profile.workLocality ?? "").trim(),
  };
}

/**
 * Taxes for one pay period.
 * @param {object} profile normalized profile (see normalizeProfile)
 * @param {{paymentDate:string, grossCents:number, isFirstPaymentOfMonth?:boolean}} period
 * @param {object} priorYtd accumulator for earlier payments in the same calendar year
 */
function calculatePeriod(profile, period, priorYtd) {
  const grossCents = requireCents(period.grossCents, "grossCents");
  const paymentDate = period.paymentDate;
  const federal = resolveFederal(paymentDate);
  const state = resolveState(profile.stateCode, paymentDate);
  const notes = [];
  const assumptions = [];
  if (federal.resolution.note && !federal.resolution.exact) notes.push(federal.resolution.note);
  if (state.resolution.note && state.resolution.status !== "official") notes.push(state.resolution.note);

  // ── Federal income tax (Publication 15-T, Worksheet 1A) ─────────────────
  const pack = federal.pack;
  const w4FilingStatus = FEDERAL_FILING_STATUS[profile.filingStatus];
  const annualizedCents = grossCents * profile.payPeriodsPerYear;
  const step3 = pack.w4.step3;
  const withinStep3Limit = annualizedCents <= step3.incomeLimitCents[w4FilingStatus];
  const step3CreditsCents = withinStep3Limit ? profile.dependents * step3.qualifyingChildCents : 0;
  const married = profile.filingStatus === "marriedJoint" || profile.filingStatus === "marriedSeparate";
  const step4DeductionsCents =
    profile.age65OrBlindCount *
    (married
      ? pack.w4.additionalStandardDeductionCents.married
      : pack.w4.additionalStandardDeductionCents.unmarried);

  const isPuertoRico = profile.stateCode === "PR";
  let incomeTaxByFederalMethodCents = 0;
  if (!isPuertoRico) {
    incomeTaxByFederalMethodCents = federal.core.calculateFederalIncomeTaxWithholding({
      taxableWagesCents: grossCents,
      payFrequency: profile.payFrequency,
      nonresidentAlienAdjustment: false,
      w4: {
        version: pack.taxYear,
        filingStatus: w4FilingStatus,
        step2Checked: false,
        step3CreditsCents,
        step4OtherIncomeCents: 0,
        step4DeductionsCents,
        step4AdditionalWithholdingCents: 0,
        exempt: false,
      },
    }).employeeFederalIncomeTaxWithheldCents;
  }
  const territoryLabel = TERRITORY_INCOME_TAX_LABEL[profile.stateCode] || null;
  const isTerritoryMirror = Boolean(territoryLabel);
  if (isTerritoryMirror && !MIRROR_CODE_TERRITORIES.includes(profile.stateCode)) {
    notes.push(
      `${profile.stateName}: territorial withholding tables are not loaded; the federal method was applied as an approximation.`
    );
  }

  // ── Social Security and Medicare ────────────────────────────────────────
  const fica = federal.core.calculateFica({
    currentSocialSecurityWagesCents: grossCents,
    priorYtdSocialSecurityWagesCents: priorYtd.grossCents,
    currentMedicareWagesCents: grossCents,
    priorYtdMedicareWagesCents: priorYtd.grossCents,
  });

  // ── State income tax ────────────────────────────────────────────────────
  let stateIncomeTaxCents = 0;
  const local = [];
  if (state.hasWageIncomeTax) {
    const stateResult = state.compute({
      periodWagesCents: grossCents,
      payPeriodsPerYear: profile.payPeriodsPerYear,
      filingStatus: profile.filingStatus,
      dependents: profile.dependents,
      age65OrBlindCount: profile.age65OrBlindCount,
      federalWithholdingCents: incomeTaxByFederalMethodCents,
      ytdWagesCents: priorYtd.grossCents,
      residentLocality: profile.homeLocality,
      workLocality: profile.workLocality,
    });
    stateIncomeTaxCents = stateResult.withholdingCents;
    for (const component of stateResult.localComponents || []) {
      if (component.withholdingCents > 0) {
        local.push({
          code: component.code,
          label: component.label,
          withholdingCents: component.withholdingCents,
          taxableWagesCents: grossCents,
          periodWagesCents: grossCents,
        });
      }
    }
    assumptions.push(...(stateResult.assumptions || []));
  }

  // ── Employee-paid state payroll contributions ───────────────────────────
  const statePayroll = computeStatePayrollTaxes({
    stateCode: profile.stateCode,
    paymentDate,
    payPeriodsPerYear: profile.payPeriodsPerYear,
    periodWagesCents: grossCents,
    priorYtd: priorYtd.byCode,
  });
  for (const tax of statePayroll) {
    if (tax.status !== "official") {
      notes.push(`${tax.label}: no rate has been announced for ${paymentDate.slice(0, 4)} yet; the last announced rate was applied.`);
    }
  }

  // ── Local taxes ─────────────────────────────────────────────────────────
  local.push(
    ...computeLocalTaxes({
      paymentDate,
      payPeriodsPerYear: profile.payPeriodsPerYear,
      periodWagesCents: grossCents,
      work: { stateCode: profile.workStateCode, locality: profile.workLocality },
      home: { stateCode: profile.stateCode, locality: profile.homeLocality },
      isFirstPaymentOfMonth: period.isFirstPaymentOfMonth !== false,
      priorYtd: priorYtd.byCode,
    })
  );

  const taxes = {
    federalIncomeTaxCents: isTerritoryMirror ? 0 : incomeTaxByFederalMethodCents,
    territorialIncomeTaxCents: isTerritoryMirror ? incomeTaxByFederalMethodCents : 0,
    territorialIncomeTaxLabel: territoryLabel,
    socialSecurityCents: fica.employeeSocialSecurityTaxCents,
    medicareCents: fica.employeeMedicareTaxCents,
    additionalMedicareCents: fica.employeeAdditionalMedicareTaxCents,
    stateIncomeTaxCents,
    statePayroll,
    local,
  };
  const totalTaxCents =
    taxes.federalIncomeTaxCents +
    taxes.territorialIncomeTaxCents +
    taxes.socialSecurityCents +
    taxes.medicareCents +
    taxes.stateIncomeTaxCents +
    statePayroll.reduce((sum, tax) => sum + tax.withholdingCents, 0) +
    local.reduce((sum, tax) => sum + tax.withholdingCents, 0);

  // ── Year-to-date, inclusive of this payment ─────────────────────────────
  const ytd = {
    grossCents: priorYtd.grossCents + grossCents,
    federalIncomeTaxCents:
      priorYtd.federalIncomeTaxCents + taxes.federalIncomeTaxCents + taxes.territorialIncomeTaxCents,
    socialSecurityCents: priorYtd.socialSecurityCents + taxes.socialSecurityCents,
    medicareCents: priorYtd.medicareCents + taxes.medicareCents,
    stateIncomeTaxCents: priorYtd.stateIncomeTaxCents + taxes.stateIncomeTaxCents,
    byCode: { ...priorYtd.byCode },
  };
  for (const tax of [...statePayroll, ...local]) {
    const prior = ytd.byCode[tax.code] || { wagesCents: 0, amountCents: 0, label: tax.label };
    ytd.byCode[tax.code] = {
      label: tax.label,
      wagesCents: prior.wagesCents + (tax.periodWagesCents ?? grossCents),
      amountCents: prior.amountCents + tax.withholdingCents,
    };
  }

  return {
    paymentDate,
    grossCents,
    taxes,
    totalTaxCents,
    ytd,
    rules: {
      federal: {
        taxYear: pack.taxYear,
        status: federal.resolution.status,
        exact: federal.resolution.exact,
        socialSecurityWageBaseCents: pack.fica.socialSecurityWageBaseCents,
      },
      state: {
        stateCode: profile.stateCode,
        status: state.resolution.status,
        exact: state.resolution.exact,
        appliedTaxYear: state.resolution.appliedTaxYear || null,
        appliedEffectiveFrom: state.resolution.appliedEffectiveFrom || null,
      },
    },
    w4: { filingStatus: w4FilingStatus, step3CreditsCents, step4DeductionsCents },
    notes: [...new Set(notes)],
    assumptions: [...new Set(assumptions)],
  };
}

/**
 * Runs a chronological list of payments through the calculator, carrying
 * year-to-date totals and resetting them when the payment year changes.
 * @param {object} rawProfile see normalizeProfile
 * @param {Array<{paymentDate:string, grossCents:number}>} periods
 */
function calculateLedger(rawProfile, periods) {
  const profile = normalizeProfile(rawProfile);
  const ordered = periods
    .map((period, index) => ({ ...period, index }))
    .sort((a, b) => (a.paymentDate < b.paymentDate ? -1 : a.paymentDate > b.paymentDate ? 1 : a.index - b.index));
  const results = new Array(periods.length);
  let ytd = emptyYtd();
  let currentYear = null;
  let previousDate = null;
  for (const period of ordered) {
    const year = parseIsoDate(period.paymentDate).getUTCFullYear();
    if (year !== currentYear) {
      ytd = emptyYtd();
      currentYear = year;
      previousDate = null;
    }
    const isFirstPaymentOfMonth =
      previousDate === null || previousDate.slice(0, 7) !== period.paymentDate.slice(0, 7);
    const result = calculatePeriod(profile, { ...period, isFirstPaymentOfMonth }, ytd);
    ytd = result.ytd;
    previousDate = period.paymentDate;
    results[period.index] = result;
  }
  return results;
}

module.exports = {
  FEDERAL_FILING_STATUS,
  PAY_FREQUENCIES,
  calculateLedger,
  calculatePeriod,
  emptyYtd,
  normalizeProfile,
};
