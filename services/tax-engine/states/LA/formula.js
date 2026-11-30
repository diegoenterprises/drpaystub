"use strict";

// Louisiana income tax withholding.
// Official method: Form R-1306 "Louisiana Withholding Tables and Formulas" and
// LAC 61:I.1501 (Income Tax Withholding Tables), "Withholding Formulas":
//
//   W = S * rate                                    no standard deduction (L-4 Block A = 0)
//   W = (S - (singleDeduction / N)) * rate          Block A = 1 (single, married filing separately)
//   W = (S - (jointDeduction  / N)) * rate          Block A = 2 (married filing jointly,
//                                                   qualifying surviving spouse, head of household)
//
//   W = withholding tax per pay period, S = salary per pay period, N = number of pay periods.
//   "If any of the variables in the formula are negative, the negative variable should be
//   considered zero."
//
// Every number lives in the year rule pack; this file only applies the formula.

const { D, Dec, normalizeInput, result } = require("../_lib");

const CLAIM_MEANING = Object.freeze({
  0: "no standard deduction",
  1: "standard deduction for single or married filing separately",
  2: "standard deduction for married filing jointly, qualifying surviving spouse or head of household",
});

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus }) {
  return {
    // Form R-1300 (L-4) Block A: 0, 1 or 2. The form has no line for dependents,
    // personal exemptions, age 65 or blindness.
    standardDeductionClaim: params.defaultClaimByFilingStatus[filingStatus],
    // Form L-4 Line 7, per pay period. Positive = increase, negative = decrease
    // (a decrease cannot take the withholding below zero).
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

function readClaim(value) {
  const claim = typeof value === "string" ? Number(value.trim()) : value;
  if (claim !== 0 && claim !== 1 && claim !== 2) {
    throw new TypeError(`certificate.standardDeductionClaim must be 0, 1 or 2, got ${value}`);
  }
  return claim;
}

function readAdjustmentCents(value) {
  if (value === undefined || value === null) return 0;
  if (!Number.isSafeInteger(value)) {
    throw new TypeError("certificate.additionalWithholdingCents must be an integer number of cents");
  }
  return value;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const cert = { ...defaultCertificate(params, input), ...(input.certificate || {}) };
  const usedDefaultCertificate = !input.certificate;
  const assumptions = [];

  const periods = input.payPeriodsPerYear;
  const salary = Dec.fromCents(input.periodWagesCents); // S
  const adjustmentCents = readAdjustmentCents(cert.additionalWithholdingCents);

  if (cert.exempt === true) {
    assumptions.push("Certificate marks the employee exempt from Louisiana withholding: nothing is withheld.");
    return result(Dec.zero(), { salaryPerPeriod: salary.toString(), exempt: "true" }, { assumptions });
  }

  const claim = readClaim(cert.standardDeductionClaim);
  const annualDeduction = D(
    claim === 0
      ? 0
      : claim === 1
        ? params.standardDeduction.singleOrMarriedSeparate
        : params.standardDeduction.jointSurvivingSpouseOrHeadOfHousehold
  );

  // N, the number of pay periods. For a daily payroll the rule pack names the count to use
  // (see the note on R-1306 "Daily payroll 365" versus the official Daily table in 2026.js).
  const formulaPeriods = periods === 260 ? params.dailyPayPeriodsInFormula ?? periods : periods;

  // (annual standard deduction / N), then S minus that amount; a negative variable counts as zero.
  const deductionPerPeriod = annualDeduction.div(formulaPeriods);
  const taxablePerPeriod = salary.minus(deductionPerPeriod).floorZero();
  const formulaTax = taxablePerPeriod.times(params.withholdingRate);

  // R-1306 gives no rounding instruction; its examples and tables are in dollars and cents.
  const roundedFormulaTax = formulaTax.round(2, "half-up");
  const withholding = roundedFormulaTax.plus(Dec.fromCents(adjustmentCents)).floorZero();

  if (usedDefaultCertificate || input.certificate.standardDeductionClaim === undefined) {
    assumptions.push(
      `Form L-4 Block A assumed "${claim}" (${CLAIM_MEANING[claim]}) from the ${input.filingStatus} filing status.`
    );
  }
  assumptions.push(
    "Louisiana Form L-4 has no dependent, personal exemption, age 65 or blindness entries: those facts do not change the withholding."
  );
  if (periods === 260) {
    assumptions.push(
      `Daily pay uses ${formulaPeriods} pay periods a year in the formula; 260 reproduces the official Daily wage-bracket table (the R-1306 formula page lists 365 for a daily payroll).`
    );
  }
  if (adjustmentCents !== 0) {
    assumptions.push("Form L-4 Line 7 adjustment applied after the formula; the result cannot go below zero.");
  }

  return result(
    withholding,
    {
      salaryPerPeriod: salary.toString(),
      payPeriodsPerYear: String(periods),
      formulaPayPeriods: String(formulaPeriods),
      standardDeductionClaim: String(claim),
      annualStandardDeduction: annualDeduction.toString(),
      standardDeductionPerPeriod: deductionPerPeriod.toString(),
      taxablePerPeriod: taxablePerPeriod.toString(),
      withholdingRate: D(params.withholdingRate).toString(),
      formulaTaxPerPeriod: formulaTax.toString(),
      formulaTaxPerPeriodRounded: roundedFormulaTax.toString(),
      lineSevenAdjustment: Dec.fromCents(adjustmentCents).toString(),
      annualWages: salary.times(periods).toString(),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
