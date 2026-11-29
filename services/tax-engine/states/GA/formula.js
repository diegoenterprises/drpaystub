"use strict";

// Georgia state income tax withholding - percentage method, annualized.
//
// Sources: Georgia Department of Revenue "Employer's Withholding Tax Guide"
// (rate, standard deductions and dependent amount are stated on p. 3; the
// percentage method "calculates withholding tax based on a specific dollar
// amount", taxable income being gross wages less the appropriate deductions),
// Form G-4 (Rev. 06/03/26) for the certificate, and the USDA National Finance
// Center's Georgia bulletin for the annualized steps:
//
//   1. annual wages = wages for the pay period x pay periods per year
//   2. subtract the standard deduction for the G-4 marital status letter
//   3. subtract the allowance amount x (dependent allowances + Georgia
//      adjustments allowances) from lines 4 and 5 of Form G-4
//   4. multiply the result by the flat income tax rate
//   5. divide by the pay periods per year
//
// The Department's own percentage-method tables (Tables E and F of the guide)
// state the standard deduction and the allowance per pay period. They could
// not be read when this module was certified (see docs/certification/states/GA.md);
// the annual amounts used here are the Department's, and dividing them by the
// pay periods is algebraically the same computation, so any difference is
// limited to the rounding of the per-period table entries (well under one cent
// of tax per pay period).
//
// Rounding: no instruction was found in the readable part of the guide; the
// per-period amount is rounded to the nearest cent, half up.

const {
  D,
  Dec,
  annualize,
  deannualize,
  normalizeInput,
  requireNonNegativeInteger,
  result,
} = require("../_lib");

// Form G-4 (Rev. 06/03/26), line 3.
const MARITAL_STATUS = Object.freeze({
  A: "Single",
  B: "Married Filing Separate or Married Filing Joint, both spouses working",
  C: "Married Filing Joint, one spouse working",
  D: "Head of Household",
});

const DEFAULT_STATUS_LETTER = Object.freeze({
  single: "A",
  marriedSeparate: "B",
  marriedJoint: "C",
  headOfHousehold: "D",
});

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus, dependents }) {
  return {
    // G-4 line 3 letter. Married filing jointly is treated as a one-earner
    // household (letter C, full joint standard deduction).
    maritalStatus: DEFAULT_STATUS_LETTER[filingStatus],
    // G-4 line 4.
    dependentAllowances: dependents,
    // G-4 line 5 (Georgia adjustments allowance from the worksheet, line H).
    additionalAllowances: 0,
    // G-4 line 6.
    additionalWithholdingCents: 0,
    // G-4 line 8.
    exempt: false,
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

  const letter = String(cert.maritalStatus ?? "").trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(MARITAL_STATUS, letter)) {
    throw new TypeError(`certificate.maritalStatus must be one of A, B, C, D (Form G-4 line 3), got ${cert.maritalStatus}`);
  }
  const dependentAllowances = requireNonNegativeInteger(
    cert.dependentAllowances ?? 0,
    "certificate.dependentAllowances"
  );
  const additionalAllowances = requireNonNegativeInteger(
    cert.additionalAllowances ?? 0,
    "certificate.additionalAllowances"
  );
  const additionalCents = requireNonNegativeInteger(
    cert.additionalWithholdingCents ?? 0,
    "certificate.additionalWithholdingCents"
  );
  const periods = input.payPeriodsPerYear;
  const totalAllowances = dependentAllowances + additionalAllowances;
  const has = (key) => supplied[key] !== undefined && supplied[key] !== null;

  const assumptions = [];
  if (has("maritalStatus")) {
    assumptions.push(`Form G-4 marital status taken from the supplied certificate: ${letter} (${MARITAL_STATUS[letter]}).`);
  } else if (input.filingStatus === "marriedJoint") {
    assumptions.push(
      "Married filing jointly is treated as a one-earner household: Form G-4 letter C " +
        "(Married Filing Joint, one spouse working), which gives the full joint standard deduction. " +
        "A two-earner couple would use letter B with the single-size deduction."
    );
  } else {
    assumptions.push(`Form G-4 marital status assumed from the filing status: ${letter} (${MARITAL_STATUS[letter]}).`);
  }
  if (has("dependentAllowances")) {
    assumptions.push(`Form G-4 line 4 dependent allowances taken from the supplied certificate: ${dependentAllowances}.`);
  } else {
    assumptions.push(`Form G-4 line 4 dependent allowances assumed equal to the number of dependents: ${dependentAllowances}.`);
  }
  if (!has("additionalAllowances")) {
    assumptions.push("No Georgia adjustments allowances (Form G-4 line 5) are assumed.");
  }
  if (input.age65OrBlindCount > 0) {
    assumptions.push("Form G-4 has no allowance for age 65 or blindness; that count is not used.");
  }
  assumptions.push("Resident employee working in Georgia; no local tax component is computed.");

  // Step 1: annual wages.
  const annualWages = annualize(input.periodWagesCents, periods);
  // Step 2: standard deduction for the marital status letter.
  const standardDeduction = D(params.standardDeduction[letter]);
  // Step 3: dependent / adjustment allowances.
  const allowanceDeduction = D(params.allowanceAmount).times(totalAllowances);
  const taxableIncome = annualWages.minus(standardDeduction).minus(allowanceDeduction).floorZero();
  // Step 4: flat rate.
  const annualTax = taxableIncome.times(params.rate);
  // Step 5: per-period amount, rounded to the cent.
  const perPeriodUnrounded = deannualize(annualTax, periods);
  const perPeriodTax = perPeriodUnrounded.round(2, "half-up");

  const detail = {
    method: "Georgia percentage method (annualized)",
    payPeriodsPerYear: String(periods),
    periodWages: Dec.fromCents(input.periodWagesCents).toFixed(2),
    annualWages: annualWages.toString(),
    maritalStatus: letter,
    standardDeduction: standardDeduction.toString(),
    dependentAllowances: String(dependentAllowances),
    additionalAllowances: String(additionalAllowances),
    allowanceAmount: D(params.allowanceAmount).toString(),
    allowanceDeduction: allowanceDeduction.toString(),
    taxableIncome: taxableIncome.toString(),
    rate: D(params.rate).toString(),
    annualTax: annualTax.toString(),
    perPeriodTaxUnrounded: perPeriodUnrounded.toString(),
    perPeriodTax: perPeriodTax.toFixed(2),
    additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
    exempt: cert.exempt === true ? "true" : "false",
  };

  if (cert.exempt === true) {
    assumptions.push("Employee claimed exemption from withholding on Form G-4 line 8: nothing withheld.");
    return result(Dec.zero(), detail, { assumptions, localComponents: [] });
  }

  let withholding = perPeriodTax;
  if (additionalCents > 0) {
    assumptions.push("Additional withholding from Form G-4 line 6 is added to the formula amount.");
    withholding = Dec.min(
      perPeriodTax.plus(Dec.fromCents(additionalCents)),
      Dec.fromCents(input.periodWagesCents)
    );
  }
  return result(withholding, detail, { assumptions, localComponents: [] });
}

module.exports = { compute, defaultCertificate };
