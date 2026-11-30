"use strict";

// Wisconsin income tax withholding.
//
// Official method: Wisconsin Department of Revenue, Publication W-166, Withholding
// Tax Guide, "Alternate Method of Withholding Wisconsin Income Tax" (the annualized
// percentage formula; the former "Method B" was removed from W-166 on January 1,
// 2022, leaving the wage-bracket tables and this one alternate method):
//
//   1. Annual gross earnings = wages for the payroll period x payroll periods a year.
//   2. Deduction by marital status: a maximum amount that is reduced by a percentage
//      of annual gross earnings above a threshold, down to zero.
//   3. Annual net earnings = step 1 - step 2.
//   4. Subtract the exemption amount x number of exemptions on Form WT-4.
//   5. Annual tax from the rate schedule.
//   6. Divide by the number of payroll periods.
//
// Form WT-4 line 2 (additional amount per pay period) is added afterwards.
//
// VERIFICATION STATUS: the formula page of W-166 (p. 26) could not be machine-read
// when this module was written; the steps and numbers follow the USDA National
// Finance Center's reproduction (bulletin TAXES 22-10). The rule pack lists what is
// still to be confirmed against W-166 itself and this module repeats that notice in
// `assumptions` while the list is non-empty. W-166's own rounding sentence is
// unread, so the per-period amount is rounded to the nearest cent, half up (the
// contract's rule when no rounding instruction is available).
//
// Year-independent: every number comes from the rule pack (params).

const { D, Dec, annualize, deannualize, normalizeInput, result, taxFromExcessTable } = require("../_lib");

// Wizard filing status -> Form WT-4 marital status.
//   marriedSeparate: "Married, but withhold at higher Single rate" (single deduction).
//   headOfHousehold: unmarried, so "Single"; Form WT-4 has no head-of-household box.
const WIZARD_STATUS = Object.freeze({
  single: "single",
  marriedJoint: "married",
  marriedSeparate: "single",
  headOfHousehold: "single",
});

function wholeNumber(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`WI certificate.${name} must be a nonnegative whole number, got ${value}`);
  }
  return value;
}

/**
 * Form WT-4 values assumed when the wizard supplies only the three facts:
 *   line 1(a) 1 exemption for the employee
 *   line 1(b) 1 exemption for the spouse (married filing jointly, one job in the household)
 *   line 1(c) 1 exemption per dependent
 * Form WT-4 has no exemption for age 65 or over / blindness.
 */
function defaultCertificate(params, { filingStatus, dependents }) {
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    stateFilingStatus: WIZARD_STATUS[filingStatus],
    exemptions: 1 + spouse + dependents,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** Step 2: sliding deduction for one marital status. */
function deductionFor(rule, annualGross) {
  const excess = annualGross.minus(rule.phaseOutStart).floorZero();
  return D(rule.maximum).minus(excess.times(rule.phaseOutRate)).floorZero();
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };
  const assumptions = [];

  const rule = params.deductions[cert.stateFilingStatus];
  if (!rule) {
    throw new TypeError(
      `WI certificate.stateFilingStatus must be one of ${Object.keys(params.deductions).join(", ")}`
    );
  }
  const exemptions = wholeNumber(cert.exemptions, "exemptions");
  const additionalWithholdingCents = wholeNumber(
    cert.additionalWithholdingCents,
    "additionalWithholdingCents"
  );

  if (params.verificationNotice) assumptions.push(params.verificationNotice);
  if (supplied.stateFilingStatus === undefined) {
    const box = {
      single: '"Single"',
      marriedJoint: '"Married"',
      marriedSeparate: '"Married, but withhold at higher Single rate" (single deduction; Form WT-4 has no married-filing-separately box)',
      headOfHousehold: '"Single" (Form WT-4 has no head-of-household box)',
    }[input.filingStatus];
    assumptions.push(`Form WT-4 marital status not supplied: ${input.filingStatus} mapped to ${box}.`);
  }
  if (supplied.exemptions === undefined) {
    assumptions.push(
      `Form WT-4 exemptions not supplied: used ${exemptions} = line 1(a) one for the employee, ` +
        "line 1(b) one for the spouse when married filing jointly (one job in the household), line 1(c) one per dependent."
    );
    if (input.age65OrBlindCount > 0) {
      assumptions.push(
        "Form WT-4 has no exemption for age 65 or over / blindness; those exemptions do not change Wisconsin withholding."
      );
    }
  }

  const wages = Dec.fromCents(input.periodWagesCents);
  const annualGross = annualize(input.periodWagesCents, input.payPeriodsPerYear); // step 1
  const deduction = deductionFor(rule, annualGross); // step 2
  const annualNet = annualGross.minus(deduction).floorZero(); // step 3
  const exemptionTotal = D(params.exemptionAmount).times(exemptions);
  const taxableAnnual = annualNet.minus(exemptionTotal).floorZero(); // step 4
  const annualTax = taxFromExcessTable(taxableAnnual, params.rateSchedule); // step 5
  const unroundedTax = deannualize(annualTax, input.payPeriodsPerYear); // step 6
  const tax = unroundedTax.round(2, "half-up");

  let withholding = tax;
  if (cert.exempt) {
    withholding = Dec.zero();
    assumptions.push("Employee claims complete exemption from withholding on Form WT-4 line 3: nothing withheld.");
  } else if (input.periodWagesCents > 0 && additionalWithholdingCents > 0) {
    // Form WT-4 line 2; never withhold more than the pay itself.
    withholding = Dec.min(tax.plus(Dec.fromCents(additionalWithholdingCents)), wages);
  }

  return result(
    withholding,
    {
      method: "Wisconsin Publication W-166 alternate (annualized) method",
      wages: wages.toFixed(2),
      payPeriodsPerYear: String(input.payPeriodsPerYear),
      annualGross: annualGross.toFixed(2),
      maritalStatus: cert.stateFilingStatus,
      deduction: deduction.toFixed(2),
      annualNet: annualNet.toFixed(2),
      exemptions: String(exemptions),
      exemptionAmount: D(params.exemptionAmount).toString(),
      exemptionTotal: exemptionTotal.toFixed(2),
      taxableAnnual: taxableAnnual.toFixed(2),
      annualTax: annualTax.toString(),
      unroundedTax: unroundedTax.toString(),
      tax: tax.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalWithholdingCents).toFixed(2),
      exempt: String(Boolean(cert.exempt)),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
