"use strict";

// Kentucky state income tax withholding.
//
// Official method: "Kentucky Withholding Tax Formula", Form 42A003(TCF),
// Kentucky Department of Revenue (the optional computer formula that
// reproduces the 42A003(T) wage-bracket tables):
//
//   1. wages for the pay period x number of annual pay periods = annual wages
//   2. annual wages - standard deduction                      = Kentucky taxable wages
//   3. Kentucky taxable wages x flat tax rate                 = gross annual Kentucky tax
//   4. gross annual Kentucky tax / number of annual pay periods = withholding for the period
//
// Kentucky has no withholding allowances and no personal exemptions
// (Form 42A003 instructions: "There are no personal exemptions"). Form K-4 is
// used only to claim exemption from withholding, so filing status, dependents
// and age-65/blind counts never change the result.
//
// Rounding: the official examples and the 42A003(T) tables carry the final
// per-period amount in dollars and cents; it is rounded to the nearest cent,
// half up.

const {
  D,
  Dec,
  annualize,
  deannualize,
  normalizeInput,
  requireNonNegativeInteger,
  result,
} = require("../_lib");

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(/* params, facts */) {
  return {
    // Form K-4 exemption from withholding (no liability last year and none
    // expected, Fort Campbell non-resident, military spouse, reciprocal state).
    exempt: false,
    // Extra amount per pay period the employee asked the employer to withhold.
    additionalWithholdingCents: 0,
  };
}

/** Supplied certificate values override the defaults; undefined / null entries are ignored. */
function mergeCertificate(defaults, supplied) {
  const merged = { ...defaults };
  for (const [key, value] of Object.entries(supplied || {})) {
    if (value !== undefined && value !== null) merged[key] = value;
  }
  return merged;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = mergeCertificate(defaultCertificate(params, input), supplied);
  const additionalCents = requireNonNegativeInteger(
    cert.additionalWithholdingCents ?? 0,
    "certificate.additionalWithholdingCents"
  );
  const periods = input.payPeriodsPerYear;

  const assumptions = [
    "Kentucky withholding does not depend on filing status, dependents or age-65/blind exemptions: " +
      "the state formula allows one standard deduction and no allowances.",
    "Resident employee working in Kentucky with a single job; the standard deduction is applied once " +
      "(an employee with more than one W-2 may need extra withholding).",
    "Local occupational license taxes (city/county) are not part of this figure.",
  ];
  if (periods === 260) {
    assumptions.push(
      "Daily pay is annualized over 260 pay periods (the number of annual pay periods supplied); " +
        "the printed Kentucky daily wage-bracket table instead assumes 365 days."
    );
  }

  // Step 1: annual wages.
  const annualWages = annualize(input.periodWagesCents, periods);
  // Step 2: Kentucky taxable wages.
  const standardDeduction = D(params.standardDeduction);
  const taxableWages = annualWages.minus(standardDeduction).floorZero();
  // Step 3: gross annual Kentucky tax.
  const annualTax = taxableWages.times(params.rate);
  // Step 4: withholding for the pay period, rounded to the cent.
  const perPeriodUnrounded = deannualize(annualTax, periods);
  const perPeriodTax = perPeriodUnrounded.round(2, "half-up");

  const detail = {
    method: "Kentucky Withholding Tax Formula 42A003(TCF)",
    payPeriodsPerYear: String(periods),
    periodWages: Dec.fromCents(input.periodWagesCents).toFixed(2),
    annualWages: annualWages.toString(),
    standardDeduction: standardDeduction.toString(),
    taxableWages: taxableWages.toString(),
    rate: D(params.rate).toString(),
    annualTax: annualTax.toString(),
    perPeriodTaxUnrounded: perPeriodUnrounded.toString(),
    perPeriodTax: perPeriodTax.toFixed(2),
    additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
    exempt: cert.exempt === true ? "true" : "false",
  };

  if (cert.exempt === true) {
    assumptions.push("Employee claimed exemption from Kentucky withholding on Form K-4: nothing withheld.");
    return result(Dec.zero(), detail, { assumptions, localComponents: [] });
  }

  let withholding = perPeriodTax;
  if (additionalCents > 0) {
    assumptions.push("Additional withholding requested by the employee is added to the formula amount.");
    withholding = Dec.min(
      perPeriodTax.plus(Dec.fromCents(additionalCents)),
      Dec.fromCents(input.periodWagesCents)
    );
  }
  return result(withholding, detail, { assumptions, localComponents: [] });
}

module.exports = { compute, defaultCertificate };
