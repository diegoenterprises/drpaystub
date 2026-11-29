"use strict";

// Michigan income tax withholding.
//
// Official method: Michigan Department of Treasury, Michigan Income Tax Withholding
// Guide (Form 446), "How Much to Withhold": the withholding rate is applied to
// compensation after deducting the personal and dependency exemption allowance
// (direct percentage computation). The total exemption amount is the personal
// exemption amount multiplied by the number of exemptions claimed on Form MI-W4
// line 6, prorated to the pay period:
//
//   tax = rate x (wages - (exemptions x personal exemption amount) / pay periods in a year)
//   total = tax + additional amount from Form MI-W4 line 7
//
// The guide prints no rounding rule; the per-period tax is rounded to the nearest
// cent, half a cent up (the convention of Treasury's own published examples and of
// its former withholding tables, Form 446-T). Those tables' per diem pages state
// "This table is based on 365 days per year", so a daily pay period divides by 365.
//
// Michigan city income taxes are not part of this module.
//
// Year-independent: every number comes from the rule pack (params).

const { D, Dec, normalizeInput, result } = require("../_lib");

const DAILY_PAY_PERIODS = 260;

function wholeNumber(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`MI certificate.${name} must be a nonnegative whole number, got ${value}`);
  }
  return value;
}

/**
 * Form MI-W4 values assumed when the wizard supplies only the three facts.
 *   line 6 (personal and dependent exemptions) = 1 for the employee, 1 for a spouse who does
 *     not claim their own exemption with an employer (married filing jointly), 1 per dependent.
 *   Michigan's special exemptions (age, blindness, disability ...) are claimed on the return,
 *     not on Form MI-W4, so `age65OrBlindCount` adds nothing.
 *   line 7: no additional withholding; line 8: not exempt.
 */
function defaultCertificate(params, { filingStatus, dependents }) {
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    exemptions: 1 + spouse + dependents,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };
  const exemptions = wholeNumber(cert.exemptions, "exemptions");
  const additionalWithholdingCents = wholeNumber(
    cert.additionalWithholdingCents,
    "additionalWithholdingCents"
  );

  const assumptions = [];
  if (supplied.exemptions === undefined) {
    assumptions.push(
      `Form MI-W4 not supplied: used line 6 = ${exemptions} exemption(s) (1 for the employee, ` +
        "1 for a spouse when married filing jointly, 1 per dependent)."
    );
    if (input.age65OrBlindCount > 0) {
      assumptions.push(
        "Age 65 or over / blind exemptions were not counted: Michigan's special exemptions are claimed on the " +
          "income tax return, not on Form MI-W4."
      );
    }
  }

  const isDaily = input.payPeriodsPerYear === DAILY_PAY_PERIODS;
  const payPeriods = isDaily ? params.dailyPayPeriodsPerYear : input.payPeriodsPerYear;
  if (isDaily) {
    assumptions.push(
      `Daily pay period: the exemption allowance is divided by ${payPeriods} days, the basis Treasury stated on its per diem withholding tables.`
    );
  }

  const wages = Dec.fromCents(input.periodWagesCents);
  const annualExemptionAmount = D(params.personalExemption).times(exemptions);
  const exemptionAllowance = annualExemptionAmount.div(payPeriods);
  const taxableCompensation = wages.minus(exemptionAllowance).floorZero();
  const unroundedTax = taxableCompensation.times(params.rate);
  const tax = unroundedTax.round(2, "half-up");

  let withholding = tax;
  if (cert.exempt) {
    withholding = Dec.zero();
    assumptions.push("Employee claims exemption from withholding on Form MI-W4 line 8: no Michigan income tax withheld.");
  } else if (input.periodWagesCents > 0 && additionalWithholdingCents > 0) {
    // Line 7 is added after the computation; never withhold more than the pay itself.
    withholding = Dec.min(tax.plus(Dec.fromCents(additionalWithholdingCents)), wages);
  }

  return result(
    withholding,
    {
      method: "Michigan Form 446 direct percentage computation",
      wages: wages.toFixed(2),
      payPeriodsPerYear: String(payPeriods),
      exemptions: String(exemptions),
      personalExemptionAmount: D(params.personalExemption).toString(),
      annualExemptionAmount: annualExemptionAmount.toFixed(2),
      exemptionAllowancePerPeriod: exemptionAllowance.toString(),
      taxableCompensation: taxableCompensation.toString(),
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
