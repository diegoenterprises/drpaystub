"use strict";

// District of Columbia income tax withholding.
//
// Official method: Office of Tax and Revenue Form FR-230, "Income Tax
// Withholding Instructions and Tables" (2018 edition, the last one issued),
// "Percentage of Wages Paid Method", as updated by OTR Tax Notice 2022-08
// (use the 2022 tax rate schedule and the federal allowance amount):
//
//   1. Multiply the amount of one withholding allowance by the number of
//      allowances claimed on Form D-4.
//   2. Subtract that amount from the employee's wages.
//   3. Determine the tax on the result from the rate table.
//
// FR-230 uses one table for every filing status (single, married/registered
// domestic partners filing jointly or separately, head of household) and no
// standard deduction, so the Form D-4 filing status does not change the result.
//
// OTR has not printed per-period tables for the 2022 rate schedule. The steps
// above are therefore applied on an annual basis, which is the same arithmetic
// as FR-230's per-period tables (each is the annual table divided by the
// number of periods): period wages x pay periods, less allowances x the annual
// allowance amount, tax from the annual schedule, divided by the pay periods.
//
// Rounding: FR-230 states that its tables reflect withholding in dollars and
// cents; the per-period amount is rounded to the nearest cent, half up.
//
// Year-independent: every number comes from the rule pack (params).

const {
  D,
  Dec,
  annualize,
  deannualize,
  normalizeInput,
  requireNonNegativeInteger,
  result,
  taxFromExcessTable,
} = require("../_lib");

const D4_FILING_STATUS = Object.freeze({
  single: "Single",
  marriedJoint: "Married/domestic partners filing jointly",
  marriedSeparate: "Married filing separately",
  headOfHousehold: "Head of household",
});

/**
 * Form D-4 values assumed when the wizard supplies only the three facts.
 *   Line 1: the filing status that matches the wizard status (it does not
 *           change the tax: FR-230 has one table for all statuses).
 *   Line 2: 1 allowance for the employee, 1 for the spouse or registered
 *           domestic partner when married filing jointly (one job in the
 *           household) and 1 per dependent. No allowance is added for age 65 or
 *           over / blind (FR-230: that District exemption is no longer
 *           available) or for head of household (not confirmed from a current
 *           official Form D-4 worksheet).
 *   Line 3: no additional withholding. Line 4: not exempt.
 */
function defaultCertificate(params, { filingStatus, dependents = 0 }) {
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    filingStatus: D4_FILING_STATUS[filingStatus],
    allowances: 1 + spouse + dependents,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };

  const allowances = requireNonNegativeInteger(cert.allowances, "DC certificate.allowances");
  const additionalCents = requireNonNegativeInteger(
    cert.additionalWithholdingCents ?? 0,
    "DC certificate.additionalWithholdingCents"
  );
  const periods = input.payPeriodsPerYear;

  const assumptions = [];
  if (supplied.allowances === undefined) {
    assumptions.push(
      `Form D-4 Line 2 taken as ${allowances} withholding allowance(s): 1 for the employee, 1 for the spouse or ` +
        "registered domestic partner when married filing jointly (one job in the household) and 1 per dependent. " +
        "No allowance is assumed for head of household or for age 65 or over / blind."
    );
  }
  assumptions.push(
    "District withholding uses one rate table for every Form D-4 filing status and no standard deduction, " +
      "so the filing status does not change the amount."
  );
  if (periods === 260) {
    assumptions.push(
      "Daily pay is annualized over 260 pay periods (the number of annual pay periods supplied); " +
        "the daily table in the 2018 FR-230 assumed 365 days."
    );
  }
  assumptions.push("District of Columbia resident employee (nonresidents are not subject to DC withholding).");

  // Step 1: allowances claimed x the allowance amount.
  const wages = Dec.fromCents(input.periodWagesCents);
  const annualWages = annualize(input.periodWagesCents, periods);
  const allowanceAmount = D(params.allowanceAmount).times(allowances);
  // Step 2: wages less allowance amount.
  const wagesLessAllowances = annualWages.minus(allowanceAmount).floorZero();
  // Step 3: tax from the rate schedule.
  const annualTax = taxFromExcessTable(wagesLessAllowances, params.taxTable);
  const perPeriodUnrounded = deannualize(annualTax, periods);
  const tax = perPeriodUnrounded.round(2, "half-up");

  const detail = {
    method: "FR-230 percentage of wages paid method, annual basis (OTR Tax Notice 2022-08 rate schedule and allowance)",
    payPeriodsPerYear: String(periods),
    filingStatus: String(cert.filingStatus),
    wages: wages.toFixed(2),
    annualWages: annualWages.toFixed(2),
    allowances: String(allowances),
    allowanceValue: D(params.allowanceAmount).toFixed(2),
    allowanceAmount: allowanceAmount.toFixed(2),
    wagesLessAllowances: wagesLessAllowances.toFixed(2),
    annualTax: annualTax.toString(),
    perPeriodTaxUnrounded: perPeriodUnrounded.toString(),
    tax: tax.toFixed(2),
    additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
    exempt: cert.exempt === true ? "true" : "false",
  };

  if (cert.exempt === true) {
    assumptions.push("Employee wrote EXEMPT on Form D-4 Line 4: no District income tax withheld.");
    return result(Dec.zero(), detail, { assumptions, localComponents: [] });
  }

  let withholding = tax;
  if (input.periodWagesCents > 0 && additionalCents > 0) {
    // Form D-4 Line 3 is added after the table amount; never withhold more than the pay itself.
    assumptions.push("Additional amount from Form D-4 Line 3 is added to the table amount.");
    withholding = Dec.min(tax.plus(Dec.fromCents(additionalCents)), wages);
  }
  return result(withholding, detail, { assumptions, localComponents: [] });
}

module.exports = { compute, defaultCertificate };
