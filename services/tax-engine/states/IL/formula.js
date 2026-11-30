"use strict";

// Illinois income tax withholding.
//
// Official method: Booklet IL-700-T, "automated payroll method":
//
//   tax = rate x (wages - ((Line 1 allowances x basic amount)
//                         + (Line 2 allowances x additional amount)) / pay periods in a year)
//   total = tax + additional amount from Form IL-W-4 Line 3
//
// The booklet's own tables are this same formula evaluated at the midpoint of each
// wage bracket and rounded to the nearest cent (half a cent rounds up), so the
// per-period tax is rounded the same way here. The booklet's Daily table gives each
// allowance 1/365 of its annual value, so a daily pay period divides by 365.
//
// Year-independent: every number comes from the rule pack (params).

const { D, Dec, normalizeInput, result } = require("../_lib");

const DAILY_PAY_PERIODS = 260;

function wholeNumber(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`IL certificate.${name} must be a nonnegative whole number, got ${value}`);
  }
  return value;
}

/**
 * Form IL-W-4 values assumed when the wizard supplies only the three facts.
 *   Line 1 (basic allowances): Step 1 of the IL-W-4 worksheet = 1 for the employee,
 *     1 for a spouse the employee can claim, 1 per dependent.
 *   Line 2 (additional allowances): Step 2 = one per "65 or older" / "legally blind" box.
 *   Line 3: no additional withholding.
 */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    basicAllowances: 1 + spouse + dependents,
    additionalAllowances: age65OrBlindCount,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };
  const basicAllowances = wholeNumber(cert.basicAllowances, "basicAllowances");
  const additionalAllowances = wholeNumber(cert.additionalAllowances, "additionalAllowances");
  const additionalWithholdingCents = wholeNumber(
    cert.additionalWithholdingCents,
    "additionalWithholdingCents"
  );

  const assumptions = [];
  if (supplied.basicAllowances === undefined || supplied.additionalAllowances === undefined) {
    assumptions.push(
      `Form IL-W-4 not supplied in full: used Line 1 = ${basicAllowances} basic allowance(s) ` +
        "(1 for the employee, 1 for a spouse when married filing jointly, 1 per dependent) and " +
        `Line 2 = ${additionalAllowances} additional allowance(s) (one per age 65 or over / legally blind exemption).`
    );
  }

  const isDaily = input.payPeriodsPerYear === DAILY_PAY_PERIODS;
  const payPeriods = isDaily ? params.dailyPayPeriodsPerYear : input.payPeriodsPerYear;
  if (isDaily) {
    assumptions.push(
      `Daily pay period: each allowance is divided by ${payPeriods} days, as in the IL-700-T Daily Payroll Period table.`
    );
  }

  const wages = Dec.fromCents(input.periodWagesCents);
  const annualAllowances = D(params.basicAllowance)
    .times(basicAllowances)
    .plus(D(params.additionalAllowance).times(additionalAllowances));
  const exemptionPerPeriod = annualAllowances.div(payPeriods);
  const taxableWages = wages.minus(exemptionPerPeriod).floorZero();
  const unroundedTax = taxableWages.times(params.rate);
  const tax = unroundedTax.round(2, "half-up");

  const limits = params.exemptionIncomeLimits;
  if (limits && basicAllowances + additionalAllowances > 0) {
    const limit = input.filingStatus === "marriedJoint" ? limits.marriedJoint : limits.other;
    if (wages.times(input.payPeriodsPerYear).gt(limit)) {
      assumptions.push(
        `Annualized wages exceed $${Number(limit).toLocaleString("en-US")}: Illinois does not allow the exemption on the return above that ` +
          "adjusted gross income (Form IL-W-4 instructions). The allowances on the certificate were still applied, " +
          "as IL-700-T directs; the employee may file a new IL-W-4 claiming fewer allowances."
      );
    }
  }

  let withholding = tax;
  if (cert.exempt) {
    withholding = Dec.zero();
    assumptions.push("Employee claims exempt status on Form IL-W-4: no Illinois income tax withheld.");
  } else if (input.periodWagesCents > 0 && additionalWithholdingCents > 0) {
    // Line 3 is added after the formula; never withhold more than the pay itself.
    withholding = Dec.min(tax.plus(Dec.fromCents(additionalWithholdingCents)), wages);
  }

  return result(
    withholding,
    {
      method: "IL-700-T automated payroll method",
      wages: wages.toFixed(2),
      payPeriodsPerYear: String(payPeriods),
      basicAllowances: String(basicAllowances),
      additionalAllowances: String(additionalAllowances),
      basicAllowanceAmount: D(params.basicAllowance).toString(),
      additionalAllowanceAmount: D(params.additionalAllowance).toString(),
      annualAllowances: annualAllowances.toFixed(2),
      exemptionPerPeriod: exemptionPerPeriod.toString(),
      taxableWages: taxableWages.toString(),
      rate: D(params.rate).toString(),
      unroundedTax: unroundedTax.toString(),
      tax: tax.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalWithholdingCents).toFixed(2),
      exempt: String(Boolean(cert.exempt)),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
