"use strict";

// Maine income tax withholding: the percentage method printed in Maine Revenue
// Services' "Withholding Tables for Individual Income Tax" booklet.
//
//   Step 1  annualized wages = wages for the payroll period x payroll frequency
//   Step 2  allowance amount = withholding allowances (Form W-4ME) x allowance value
//   Step 3  Maine standard deduction for withholding (single / married), phased
//           out between two annualized-wage thresholds
//   Step 4  annualized income = Step 1 - Step 2 - Step 3
//   Step 5  annualized withholding from the single / married rate schedule
//           (plus the income tax surcharge where the rule pack has one)
//   Step 6  divide by the payroll frequency and round to the nearest dollar
//
// The booklet's worked examples carry whole dollars from step to step (the
// phased-out standard deduction and the annualized withholding are whole
// dollars before the division in Step 6); this module does the same so that it
// reproduces the examples digit for digit. Year-specific numbers live in the
// rule packs (2026.js, ...).

const { D, Dec, annualize, normalizeInput, result, taxFromExcessTable } = require("../_lib");

const STATUS_NAMES = Object.freeze({ S: "Single or Head of Household", M: "Married" });

function requireCount(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`certificate.${name} must be a nonnegative integer, got ${value}`);
  }
  return value;
}

/** Certificate values assumed when the wizard supplies only the three facts (Form W-4ME). */
function defaultCertificate(params, { filingStatus, dependents }) {
  const rules = params.certificateDefaults;
  const joint = filingStatus === "marriedJoint";
  return {
    // W-4ME line 3: "Married" only for a joint filer. Head of household shares
    // the single box and a married-filing-separately employee selects "Single".
    stateFilingStatus: joint ? "M" : "S",
    // W-4ME Personal Allowances Worksheet lines A-D.
    allowances:
      rules.selfAllowances +
      (joint ? rules.spouseAllowances : 0) +
      (filingStatus === "headOfHousehold" ? rules.headOfHouseholdAllowances : 0) +
      dependents * rules.perDependentAllowances,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** Step 3: standard deduction for withholding purposes, whole dollars. */
function standardDeduction(rule, annualWages) {
  if (annualWages.lte(rule.phaseOutStart)) return D(rule.amount);
  if (annualWages.gte(rule.phaseOutEnd)) return Dec.zero();
  // amount x (phase-out end - Step 1 amount) / phase-out range, multiplied
  // before dividing so the quotient is exact to the cent, then whole dollars
  // as printed in the booklet's Example 3.
  const range = D(rule.phaseOutEnd).minus(rule.phaseOutStart);
  return D(rule.amount)
    .times(D(rule.phaseOutEnd).minus(annualWages))
    .div(range)
    .roundToDollar();
}

function describeDefaults(input, cert, params) {
  const rules = params.certificateDefaults;
  const notes = [];
  const { filingStatus, dependents, age65OrBlindCount } = input;
  const supplied = input.certificate || {};
  if (supplied.stateFilingStatus === undefined) {
    const why = {
      single: "filing status single",
      marriedJoint: "filing status married filing jointly",
      marriedSeparate:
        "filing status married filing separately (Form W-4ME: a married-filing-separately employee selects Single)",
      headOfHousehold: "filing status head of household (shares the single box on Form W-4ME)",
    }[filingStatus];
    notes.push(
      `Form W-4ME line 3 assumed "${STATUS_NAMES[cert.stateFilingStatus]}" from ${why}.`
    );
  }
  if (supplied.allowances === undefined) {
    const parts = [`${rules.selfAllowances} for the employee (worksheet line A)`];
    if (filingStatus === "marriedJoint") {
      parts.push(
        `${rules.spouseAllowances} for the spouse (line B, one job in the household)`
      );
    }
    if (filingStatus === "headOfHousehold") {
      parts.push(`${rules.headOfHouseholdAllowances} for head of household (line C)`);
    }
    if (dependents > 0) {
      parts.push(`${dependents * rules.perDependentAllowances} for dependents (line D)`);
    }
    notes.push(
      `Form W-4ME line 4 assumed ${cert.allowances} allowance(s): ${parts.join(", ")}.`
    );
    if (age65OrBlindCount > 0) {
      notes.push(
        "Form W-4ME has no allowance for age 65 or blindness. The age/blind exemptions entered do not change Maine withholding."
      );
    }
  }
  if (supplied.additionalWithholdingCents === undefined && supplied.exempt === undefined) {
    notes.push("No additional withholding (W-4ME line 5) and no exemption from withholding (line 6).");
  }
  return notes;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const cert = { ...defaultCertificate(params, input), ...(input.certificate || {}) };
  if (!Object.hasOwn(params.rateSchedules, cert.stateFilingStatus)) {
    throw new TypeError(`certificate.stateFilingStatus must be "S" or "M", got ${cert.stateFilingStatus}`);
  }
  const status = cert.stateFilingStatus;
  const allowances = requireCount(cert.allowances, "allowances");
  const additionalCents = requireCount(cert.additionalWithholdingCents, "additionalWithholdingCents");
  const assumptions = describeDefaults(input, cert, params);
  const periods = input.payPeriodsPerYear;
  const wages = Dec.fromCents(input.periodWagesCents);

  if (cert.exempt) {
    return result(
      Dec.zero(),
      {
        method: "Form W-4ME line 6 exemption from withholding",
        stateFilingStatus: status,
        periodWages: wages.toFixed(2),
      },
      { assumptions, localComponents: [] }
    );
  }

  // Step 1.
  const annualWages = annualize(input.periodWagesCents, periods);
  // Step 2.
  const allowanceAmount = D(params.allowanceValue).times(allowances);
  // Step 3.
  const deduction = standardDeduction(params.standardDeduction[status], annualWages);
  // Step 4. Below zero nothing is withheld (booklet Example 1).
  const annualizedIncome = annualWages.minus(allowanceAmount).minus(deduction);
  const taxableIncome = annualizedIncome.floorZero();

  // Step 5.
  const scheduleTax = taxFromExcessTable(taxableIncome, params.rateSchedules[status]);
  let surcharge = Dec.zero();
  if (params.surcharge) {
    const excess = taxableIncome.minus(params.surcharge.threshold[status]).floorZero();
    surcharge = excess.times(params.surcharge.rate);
  }
  const annualWithholding = scheduleTax.plus(surcharge).roundToDollar();

  // Step 6.
  const formulaTax = annualWithholding.div(periods).roundToDollar();

  // W-4ME line 5 additional amount; never more than the wages actually paid.
  const total = Dec.min(formulaTax.plus(Dec.fromCents(additionalCents)), wages);

  return result(
    total,
    {
      method: "Maine Revenue Services withholding tables booklet, percentage method",
      stateFilingStatus: status,
      allowances: String(allowances),
      periodWages: wages.toFixed(2),
      payPeriodsPerYear: String(periods),
      annualizedWages: annualWages.toFixed(2),
      allowanceAmount: allowanceAmount.toFixed(2),
      standardDeduction: deduction.toFixed(2),
      annualizedIncome: annualizedIncome.toFixed(2),
      scheduleTax: scheduleTax.toFixed(2),
      surcharge: surcharge.toFixed(2),
      annualizedWithholding: annualWithholding.toFixed(2),
      formulaWithholding: formulaTax.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
      withholding: total.toFixed(2),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
