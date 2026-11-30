"use strict";

// Mississippi income tax withholding.
// Official method: Mississippi Department of Revenue "Computer Payroll Accounting"
// flowchart (issued for each calendar year) and Pub 89-700 section 17:
//
//   STDED = standard deduction for the marital status code (S, M, B, H)
//   AGP   = PPAY * PERIOD                      annualized gross pay
//   TI    = AGP - (EX + STDED)                 EX = total exemption, Form 89-350 Line 6
//   TAX   = (TI - 10,000) * rate               when TI is greater than $10,000, otherwise zero
//   PWT   = TAX / PERIOD, ROUND TO WHOLE DOLLARS
//   plus the additional dollar amount per pay period (Form 89-350 Line 7), whole dollars
//
// Marital status codes of the flowchart:
//   S  Single (Form 89-350 Line 1)
//   M  Married - one spouse employed (Line 2(a))
//   B  Married - both spouses employed (Line 2(b))
//   H  Head of Family (Line 3)
//
// Every number lives in the year rule pack; this file only applies the steps.

const { D, Dec, annualize, deannualize, normalizeInput, result } = require("../_lib");

const CODE_MEANING = Object.freeze({
  S: "single (Form 89-350 Line 1)",
  M: "married, spouse not employed (Form 89-350 Line 2(a))",
  B: "married, both spouses employed (Form 89-350 Line 2(b))",
  H: "head of family (Form 89-350 Line 3)",
});

/**
 * Form 89-350 Line 6 (total exemption) assumed for a marital status code when the certificate
 * does not give it: the personal exemption of Lines 1-3, each dependent (Line 4) and each
 * age 65 / blind exemption (Line 5).
 */
function defaultExemption(params, code, dependents, age65OrBlindCount) {
  const amounts = params.exemptions;
  let personal;
  let countedDependents = dependents;
  if (code === "S") {
    personal = amounts.single; // Line 1
  } else if (code === "M") {
    personal = amounts.married; // Line 2(a): the whole joint exemption
  } else if (code === "B") {
    personal = amounts.marriedBothEmployedDefaultShare; // Line 2(b): this spouse's share
  } else {
    // Line 3: the head-of-family amount already includes the one dependent that is
    // required for the status, so that dependent is not claimed again on Line 4.
    personal = amounts.headOfFamily;
    countedDependents = dependents > 0 ? dependents - 1 : 0;
  }
  return D(personal)
    .plus(D(amounts.dependent).times(countedDependents)) // Line 4
    .plus(D(amounts.age65OrBlind).times(age65OrBlindCount)); // Line 5
}

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  const code = params.defaultCodeByFilingStatus[filingStatus];
  return {
    maritalStatusCode: code,
    // Form 89-350 Line 6 (total exemption claimed)
    exemptionDollars: defaultExemption(params, code, dependents, age65OrBlindCount).toNumber(),
    additionalWithholdingCents: 0, // Form 89-350 Line 7, per pay period
    exempt: false, // Form 89-350 Line 8 (Military Spouses Residency Relief Act)
  };
}

function readCode(value) {
  const code = String(value ?? "").trim().toUpperCase();
  if (!Object.prototype.hasOwnProperty.call(CODE_MEANING, code)) {
    throw new TypeError(`certificate.maritalStatusCode must be S, M, B or H, got ${value}`);
  }
  return code;
}

function readExemption(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new TypeError("certificate.exemptionDollars must be a nonnegative number of dollars");
  }
  return D(value);
}

function readAdditionalCents(value) {
  if (value === undefined || value === null) return 0;
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError("certificate.additionalWithholdingCents must be a nonnegative integer number of cents");
  }
  return value;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const fallback = defaultCertificate(params, input);
  const supplied = input.certificate || {};
  const cert = { ...fallback, ...supplied };
  const assumptions = [];

  const periods = input.payPeriodsPerYear;
  const annualGrossPay = annualize(input.periodWagesCents, periods); // AGP = PPAY * PERIOD

  if (cert.exempt === true) {
    assumptions.push("Certificate marks the employee exempt from Mississippi withholding (Form 89-350 Line 8): nothing is withheld.");
    return result(Dec.zero(), { annualGrossPay: annualGrossPay.toString(), exempt: "true" }, { assumptions });
  }

  const code = readCode(cert.maritalStatusCode);
  // EX. When the certificate names a code but no Line 6 amount, the default follows that code.
  const exemption =
    supplied.exemptionDollars === undefined
      ? defaultExemption(params, code, input.dependents, input.age65OrBlindCount)
      : readExemption(supplied.exemptionDollars);
  const additionalCents = readAdditionalCents(cert.additionalWithholdingCents);
  const standardDeduction = D(params.standardDeductionByCode[code]); // STDED

  // TI = AGP - (EX + STDED)
  const taxableIncome = annualGrossPay.minus(exemption.plus(standardDeduction));
  const threshold = D(params.taxFreeTaxableIncome);

  // "If TI is greater than $10,000, then TAX is [rate] of TI in excess of $10,000"; otherwise zero.
  const annualTax = taxableIncome.gt(threshold)
    ? taxableIncome.minus(threshold).times(params.rate)
    : Dec.zero();

  // PWT = TAX / PERIOD, "ROUND TO WHOLE DOLLARS".
  const perPeriodUnrounded = deannualize(annualTax, periods);
  const perPeriod = perPeriodUnrounded.roundToDollar("half-up");
  // Additional dollar amount per pay period if agreed to by the employer, "ROUND TO WHOLE DOLLARS".
  const withholding = perPeriod.plus(Dec.fromCents(additionalCents)).roundToDollar("half-up");

  if (supplied.maritalStatusCode === undefined) {
    assumptions.push(
      `Marital status code assumed "${code}" (${CODE_MEANING[code]}) from the ${input.filingStatus} filing status.`
    );
    if (code === "B") {
      assumptions.push(
        "Married filing separately is treated as married with both spouses employed: standard deduction divided equally between the spouses."
      );
    }
  }
  if (supplied.exemptionDollars === undefined) {
    if (code === "S") {
      assumptions.push(
        `Form 89-350 Line 6 assumed $${exemption.toString()}: single exemption, plus each dependent and each age 65 / blind exemption.`
      );
    } else if (code === "M") {
      assumptions.push(
        `Form 89-350 Line 6 assumed $${exemption.toString()}: full joint exemption (spouse not employed, one job in the household), plus each dependent and each age 65 / blind exemption.`
      );
    } else if (code === "B") {
      assumptions.push(
        `Form 89-350 Line 6 assumed $${exemption.toString()}: one-half of the joint exemption for this spouse, plus each dependent and each age 65 / blind exemption.`
      );
    } else {
      assumptions.push(
        `Form 89-350 Line 6 assumed $${exemption.toString()}: head-of-family exemption (it already includes the first dependent), plus each further dependent and each age 65 / blind exemption.`
      );
    }
  }
  assumptions.push("Mississippi withholding is rounded to whole dollars per pay period, as the Computer Payroll Accounting formula directs.");

  return result(
    withholding,
    {
      maritalStatusCode: code,
      annualGrossPay: annualGrossPay.toString(),
      exemption: exemption.toString(),
      standardDeduction: standardDeduction.toString(),
      taxableIncome: taxableIncome.toString(),
      taxFreeTaxableIncome: threshold.toString(),
      rate: D(params.rate).toString(),
      annualTax: annualTax.toString(),
      perPeriodTaxUnrounded: perPeriodUnrounded.toString(),
      perPeriodTax: perPeriod.toString(),
      additionalWithholding: Dec.fromCents(additionalCents).toString(),
      payPeriodsPerYear: String(periods),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
