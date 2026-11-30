"use strict";

// Nebraska employer withholding: the Percentage Method of the Nebraska
// Circular EN, using the per-payroll-period percentage method tables
// (Tables 1-8) and the "Value of One Income Tax Withholding Allowance" table.
//
//   1. Multiply one withholding allowance for the payroll period by the number
//      of allowances claimed on Form W-4N.
//   2. Subtract that amount from the employee's taxable wages for the period.
//   3. Apply the percentage method table for the payroll period and marital
//      status (Single, which includes head of household, or Married).
//   Special income tax withholding procedure (Circular EN p. 9): if the result
//   is less than 1.5% of the taxable wage amount, the withholding is adjusted
//   to at least 50% of the withholding for a single employee with one
//   allowance, or for a married employee with two allowances, unless the
//   employee has given the employer documentation justifying less. The
//   requirement binds employers with more than 24 employees.
//
// The Circular EN gives no rounding instruction and its wage-bracket tables are
// printed in dollars and cents, so the period amount is rounded to the cent.

const { D, Dec, normalizeInput, result, taxFromExcessTable } = require("../_lib");

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus, dependents }) {
  // Form W-4N Personal Allowances Worksheet:
  //   4a  1 for yourself
  //   4b  1 if single with only one job / married with one job and a
  //       non-working spouse (NOT assumed here; see docs/certification/states/NE.md)
  //   4c  1 for your spouse
  //   4d  Nebraska personal exemptions other than yourself and your spouse
  //   4e  1 if you will file as head of household
  // Head of household and married-filing-separately employees check "Single".
  let maritalStatus = "single";
  let allowances = 1 + dependents; // lines 4a + 4d
  if (filingStatus === "marriedJoint") {
    maritalStatus = "married";
    allowances += 1; // line 4c
  } else if (filingStatus === "headOfHousehold") {
    allowances += 1; // line 4e
  }
  return {
    maritalStatus, // Form W-4N box: "single" | "married"
    allowances, // Form W-4N line 1
    additionalWithholdingCents: 0, // Form W-4N line 2
    exempt: false, // Form W-4N line 3
    // Special income tax withholding procedures:
    employerSubjectToSpecialWithholding: true, // employer has more than 24 employees
    lowerWithholdingDocumented: false, // employee documentation justifying a lesser amount
  };
}

function nonNegativeInteger(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`NE certificate ${name} must be a nonnegative integer, got ${value}`);
  }
  return value;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };

  const maritalStatus = cert.maritalStatus;
  if (maritalStatus !== "single" && maritalStatus !== "married") {
    throw new TypeError(`NE certificate maritalStatus must be "single" or "married", got ${maritalStatus}`);
  }
  const allowances = nonNegativeInteger(cert.allowances, "allowances");
  const additionalCents = nonNegativeInteger(cert.additionalWithholdingCents ?? 0, "additionalWithholdingCents");

  const periods = input.payPeriodsPerYear;
  const tables = params.percentageTables[periods];
  const allowanceValue = params.allowanceValue[periods];
  if (!tables || allowanceValue === undefined) {
    throw new TypeError(`NE rule pack has no percentage table for ${periods} pay periods`);
  }
  const table = tables[maritalStatus];
  const special = params.specialWithholding;

  const assumptions = [];
  if (supplied.maritalStatus === undefined && supplied.allowances === undefined) {
    const parts = {
      single: `Form W-4N assumed: "Single", 1 allowance for the employee`,
      marriedJoint:
        `Married filing jointly is treated as one job in the household: Form W-4N "Married" with 2 allowances ` +
        `(employee and spouse)`,
      marriedSeparate: `Married filing separately checks "Single" on Form W-4N, 1 allowance for the employee`,
      headOfHousehold:
        `Head of household checks "Single" on Form W-4N: 1 allowance for the employee plus 1 for head of household`,
    };
    assumptions.push(
      `${parts[input.filingStatus]}${input.dependents > 0 ? `, plus ${input.dependents} for dependents` : ""} ` +
        `(W-4N total ${allowances}). The optional one-job allowance on worksheet line 4b is not claimed.`
    );
  } else if (supplied.maritalStatus === undefined) {
    assumptions.push(`Form W-4N marital status assumed from the wizard status: "${maritalStatus === "married" ? "Married" : "Single"}".`);
  } else if (supplied.allowances === undefined) {
    assumptions.push(
      `Form W-4N total allowances assumed from the wizard facts: ${allowances}. The optional one-job allowance on worksheet line 4b is not claimed.`
    );
  }
  if (input.age65OrBlindCount > 0) {
    assumptions.push("Form W-4N has no allowance for age 65 or blindness, so that count does not change Nebraska withholding.");
  }
  if (supplied.additionalWithholdingCents === undefined && supplied.exempt === undefined) {
    assumptions.push("No additional withholding (Form W-4N line 2) and no exemption claimed (line 3).");
  }

  const wages = Dec.fromCents(input.periodWagesCents);
  const taxFor = (allowanceCount) => {
    const allowanceAmount = D(allowanceValue).times(allowanceCount);
    const net = wages.minus(allowanceAmount).floorZero();
    return { allowanceAmount, net, tax: taxFromExcessTable(net, table) };
  };

  const claimed = taxFor(allowances);
  let tax = claimed.tax;

  // Special income tax withholding procedure.
  const procedureApplies =
    cert.employerSubjectToSpecialWithholding !== false && cert.lowerWithholdingDocumented !== true;
  const minimumRateAmount = wages.times(special.minimumRate);
  let referenceTax = null;
  let minimumTax = null;
  let adjusted = false;
  const referenceAllowances = special.referenceAllowances[maritalStatus];
  if (procedureApplies && claimed.tax.lt(minimumRateAmount)) {
    referenceTax = taxFor(referenceAllowances).tax;
    // "at least 50% or more": rounded UP to the cent so the adjusted amount is
    // never below half of the reference withholding.
    minimumTax = referenceTax.times(special.referenceFraction).round(2, "up");
    if (minimumTax.gt(tax)) {
      tax = minimumTax;
      adjusted = true;
    }
  }
  // The procedure can only change the result when more allowances are claimed
  // than the reference employee has, so the default is only reported then.
  if (
    procedureApplies &&
    allowances > referenceAllowances &&
    (supplied.employerSubjectToSpecialWithholding === undefined || supplied.lowerWithholdingDocumented === undefined)
  ) {
    assumptions.push(
      "Nebraska's special income tax withholding procedure is applied as for an employer with more than 24 employees " +
        "whose employee has not furnished documentation for lower withholding."
    );
  }
  if (adjusted) {
    assumptions.push(
      `The percentage method amount ($${claimed.tax.toFixed(2)}) was below 1.5% of taxable wages, so withholding was raised ` +
        `to 50% of the amount for a ${maritalStatus} employee with ${referenceAllowances} ` +
        `allowance${referenceAllowances === 1 ? "" : "s"} ($${minimumTax.toFixed(2)}).`
    );
  }

  const taxRounded = tax.round(2, "half-up");
  let withholding;
  if (cert.exempt === true) {
    withholding = Dec.zero();
  } else {
    withholding = taxRounded.plus(Dec.fromCents(additionalCents));
  }
  // Withholding can never exceed the wages it is taken from.
  withholding = Dec.min(withholding, wages).floorZero();

  return result(
    withholding,
    {
      method: "Circular EN percentage method (per-payroll-period tables)",
      maritalStatus,
      table: maritalStatus === "married" ? "Married" : "Single (includes head of household)",
      allowances: String(allowances),
      payPeriodsPerYear: String(periods),
      periodWages: wages.toFixed(2),
      valueOfOneAllowance: D(allowanceValue).toFixed(2),
      allowanceAmount: claimed.allowanceAmount.toFixed(2),
      netWages: claimed.net.toFixed(2),
      percentageMethodTax: claimed.tax.toString(),
      specialProcedureApplies: String(procedureApplies),
      onePointFivePercentOfWages: minimumRateAmount.toString(),
      referenceTax: referenceTax === null ? null : referenceTax.toString(),
      minimumTax: minimumTax === null ? null : minimumTax.toString(),
      specialProcedureAdjusted: String(adjusted),
      perPeriodTaxUnrounded: tax.toString(),
      perPeriodTaxRounded: taxRounded.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
      exempt: String(cert.exempt === true),
      rounding: "nearest cent",
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
