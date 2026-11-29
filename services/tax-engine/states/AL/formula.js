"use strict";

// Alabama income tax withholding.
// Official method: Alabama Department of Revenue, "Withholding Tax Tables and Instructions for
// Employers and Withholding Agents", section "Formula For Computing Alabama Withholding Tax":
//
//   1.  Gross Income (GI) = gross wages for the payroll period x payroll periods in the year
//   2A. Standard deduction, by Form A-4 status and GI (sliding scale)
//   2B. Federal income tax withheld: "Actual amount for this payroll period multiplied by
//       number of such payroll periods in a year"
//   2C. Personal exemption: none for "0", one amount for "S" or "MS", another for "M" or "H"
//   2D. Dependents (other than spouse) x an amount that depends on GI
//   3.  Total of 2A-2D
//   4.  Taxable income = line 1 - line 3
//   5.  Tax from the rate schedule for the status ("M" has its own schedule)
//   6.  "Divide amount on Line 5 by number of payroll periods in year"
//
// Every number lives in the year rule pack; this file only applies the steps.

const { D, Dec, annualize, deannualize, normalizeInput, result, taxFromMarginalBrackets } = require("../_lib");

const STATUS_MEANING = Object.freeze({
  0: 'no personal exemption (Form A-4 line 1, "0")',
  S: 'single (Form A-4 line 2, "S")',
  MS: 'married filing separately (Form A-4 line 2, "MS")',
  M: 'married (Form A-4 line 3, "M")',
  H: 'head of family (Form A-4 line 3, "H")',
});

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus, dependents }) {
  return {
    // Form A-4 lines 1-3: "0", "S", "MS", "M" or "H".
    stateFilingStatus: params.defaultStatusByFilingStatus[filingStatus],
    // Form A-4 line 4: dependents other than the spouse. The form has no entry for
    // age 65 or blindness.
    dependents,
    additionalWithholdingCents: 0, // Form A-4 line 5, per pay period
    exempt: false,
  };
}

function readStatus(value) {
  const status = String(value ?? "").trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(STATUS_MEANING, status)) {
    throw new TypeError(`certificate.stateFilingStatus must be 0, S, MS, M or H, got ${value}`);
  }
  return status;
}

function readCount(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`certificate.${name} must be a nonnegative integer`);
  }
  return value;
}

/**
 * Line 2A. Printed scale, for example status "M":
 *   "GI of $25,999 or less deduct $8,500"
 *   "deduct $8,500 less $175 for each $500 increment or part thereof of GI above $25,999"
 *   "GI of $35,500 or more deduct $5,000"
 *
 * The scale and the booklet's "Schedule of Standard Deduction Amounts" are printed in whole
 * dollars ("0 - 25,999", "26,000 - 26,499", ...). Annualized wages can carry cents, so the cents
 * are dropped before the lookup: the deduction steps down at exactly $26,000.00, $26,500.00, ...
 * which is also where the USDA NFC formula puts the steps ("over $25,999.99").
 */
function standardDeduction(scale, grossIncome) {
  const wholeDollars = grossIncome.round(0, "down");
  if (wholeDollars.lte(scale.maximumUpTo)) return { amount: D(scale.maximum), increments: 0 };
  // "each ... increment or part thereof": a partial increment counts as a whole one.
  const increments = wholeDollars.minus(scale.maximumUpTo).div(scale.increment).round(0, "up");
  if (wholeDollars.gte(scale.minimumFrom)) {
    return { amount: D(scale.minimum), increments: increments.toNumber() };
  }
  const reduced = D(scale.maximum).minus(D(scale.reductionPerIncrement).times(increments));
  return { amount: Dec.max(reduced, scale.minimum), increments: increments.toNumber() };
}

/** Line 2D: amount allowed for each dependent at this gross income. */
function dependentAmount(tiers, grossIncome) {
  for (const tier of tiers) {
    if (tier.upTo === null || tier.upTo === undefined || grossIncome.lte(tier.upTo)) return D(tier.amount);
  }
  return D(tiers[tiers.length - 1].amount);
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };
  const assumptions = [];

  const periods = input.payPeriodsPerYear;
  const grossIncome = annualize(input.periodWagesCents, periods); // line 1

  if (cert.exempt === true) {
    assumptions.push("Certificate marks the employee exempt from Alabama withholding: nothing is withheld.");
    return result(Dec.zero(), { grossIncome: grossIncome.toString(), exempt: "true" }, { assumptions });
  }

  const status = readStatus(cert.stateFilingStatus);
  const dependents = readCount(cert.dependents, "dependents");
  const additionalCents = readCount(cert.additionalWithholdingCents ?? 0, "additionalWithholdingCents");

  // 2A
  const deduction = standardDeduction(params.standardDeduction[status], grossIncome);
  // 2B
  const federalTax = Dec.fromCents(input.federalWithholdingCents).times(periods);
  // 2C
  const personalExemption = D(params.personalExemption[status]);
  // 2D
  const perDependent = dependentAmount(params.dependentExemption, grossIncome);
  const dependentExemption = perDependent.times(dependents);
  // 3, 4
  const totalDeductions = deduction.amount.plus(federalTax).plus(personalExemption).plus(dependentExemption);
  const taxableIncome = grossIncome.minus(totalDeductions).floorZero();
  // 5
  const scheduleName = params.rateScheduleByStatus[status];
  const annualTax = taxFromMarginalBrackets(taxableIncome, params.rateSchedules[scheduleName]);
  // 6
  const perPeriodUnrounded = deannualize(annualTax, periods);
  const perPeriod = params.roundPerPeriodTaxToWholeDollars
    ? perPeriodUnrounded.roundToDollar("half-up")
    : perPeriodUnrounded.round(2, "half-up");
  const withholding = perPeriod.plus(Dec.fromCents(additionalCents));

  if (supplied.stateFilingStatus === undefined) {
    assumptions.push(
      `Form A-4 status assumed "${status}" (${STATUS_MEANING[status]}) from the ${input.filingStatus} filing status.`
    );
  }
  if (supplied.dependents === undefined && dependents > 0) {
    assumptions.push(`Form A-4 line 4 assumed ${dependents} dependent${dependents === 1 ? "" : "s"} other than the spouse.`);
  }
  if (input.federalWithholdingCents === 0) {
    assumptions.push(
      "No federal income tax withheld was supplied for this pay period, so the federal income tax deduction (line 2B) is zero."
    );
  } else {
    assumptions.push(
      "Federal income tax withheld this pay period, multiplied by the pay periods in the year, was deducted (line 2B)."
    );
  }
  if (input.age65OrBlindCount > 0) {
    assumptions.push("Alabama Form A-4 has no age 65 or blindness exemption: that count does not change the withholding.");
  }
  assumptions.push(
    "All wages of the period, overtime included, are treated as subject to Alabama withholding (the overtime exemption ended June 30, 2025)."
  );

  return result(
    withholding,
    {
      stateFilingStatus: status,
      dependents: String(dependents),
      payPeriodsPerYear: String(periods),
      grossIncome: grossIncome.toString(),
      standardDeduction: deduction.amount.toString(),
      standardDeductionIncrements: String(deduction.increments),
      federalIncomeTaxDeduction: federalTax.toString(),
      personalExemption: personalExemption.toString(),
      dependentExemptionEach: perDependent.toString(),
      dependentExemption: dependentExemption.toString(),
      totalDeductions: totalDeductions.toString(),
      taxableIncome: taxableIncome.toString(),
      rateSchedule: scheduleName,
      annualTax: annualTax.toString(),
      perPeriodTaxUnrounded: perPeriodUnrounded.toString(),
      perPeriodTax: perPeriod.toString(),
      additionalWithholding: Dec.fromCents(additionalCents).toString(),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
