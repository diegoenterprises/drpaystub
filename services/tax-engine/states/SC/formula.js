"use strict";

// South Carolina state income tax withholding.
//
// Official method: "Formula for Computing South Carolina Withholding Tax",
// Form WH-1603F, South Carolina Department of Revenue (the computer formula
// behind the WH-1603 wage-bracket tables):
//
//   I.   Annualize: wages for the pay period x pay periods per year.
//   II.  Taxable income = annual gross wages
//          - personal allowance: $0 if zero allowances are claimed,
//            otherwise allowances x the yearly amount per allowance;
//          - percentage deduction ("standard deduction" through 2026, "SCIAD"
//            from 2027): $0 if zero allowances are claimed, otherwise 10% of
//            annual gross wages up to the yearly maximum.
//   III. Withholding tax = annual rate schedule applied to taxable income
//        (the sheet's Subtraction Method and Addition Method give the same
//        result; the Addition Method is used here).
//   IV.  Divide by the pay periods per year.
//
// The same single schedule applies to every marital status: the formula uses
// only the number of allowances from line 5 of the SC W-4.
//
// Rounding: WH-1603F states no rule; its worked examples carry the result to
// the cent ($549.90 / 52 = 10.575 is printed as $10.58), so the per-period
// amount is rounded to the nearest cent, half up. (The printed WH-1603 tables
// show the same formula at each bracket midpoint rounded up to the next whole
// dollar; that is a property of the tables, not of the formula.)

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

/**
 * Certificate values assumed when the wizard supplies only the three facts.
 *
 * SC W-4 Personal Allowances Worksheet lines used:
 *   A  1 for yourself
 *   B  1 if filing married filing jointly            (spouse)
 *   C  1 if filing head of household
 *   E  number of dependents claimed on the federal return
 * Lines not claimed by default (the wizard does not collect the facts):
 *   D  1 if only one job in the household
 *   F  dependents under age 6
 */
function defaultCertificate(params, { filingStatus, dependents }) {
  const self = 1;
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  const headOfHousehold = filingStatus === "headOfHousehold" ? 1 : 0;
  return {
    allowances: self + spouse + headOfHousehold + dependents,
    additionalWithholdingCents: 0,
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
  const allowances = requireNonNegativeInteger(cert.allowances, "certificate.allowances");
  const additionalCents = requireNonNegativeInteger(
    cert.additionalWithholdingCents ?? 0,
    "certificate.additionalWithholdingCents"
  );
  const periods = input.payPeriodsPerYear;
  const deductionName = params.percentageDeduction.name;

  const assumptions = [];
  if (supplied.allowances !== undefined && supplied.allowances !== null) {
    assumptions.push(`SC W-4 line 5 allowances taken from the supplied certificate: ${allowances}.`);
  } else {
    assumptions.push(
      `SC W-4 allowances assumed: ${allowances} = 1 for the employee` +
        (input.filingStatus === "marriedJoint" ? " + 1 for married filing jointly" : "") +
        (input.filingStatus === "headOfHousehold" ? " + 1 for head of household" : "") +
        ` + ${input.dependents} dependent(s) (worksheet lines A, B, C and E).`
    );
    assumptions.push(
      "Not claimed by default: the SC W-4 worksheet line D allowance for a household with only one job " +
        "and the line F allowance for each dependent under age 6. Supply certificate.allowances to use the " +
        "employee's actual line 5 total."
    );
    if (input.age65OrBlindCount > 0) {
      assumptions.push("The SC W-4 has no allowance for age 65 or blindness; that count is not used.");
    }
  }
  assumptions.push(
    "South Carolina's withholding formula uses one rate schedule for every marital status; " +
      "filing status only affects the number of allowances."
  );
  assumptions.push("Resident employee working in South Carolina; no local tax component is computed.");

  // Step I: annualize.
  const annualWages = annualize(input.periodWagesCents, periods);

  // Step II: taxable income.
  const personalAllowance = D(params.allowanceAmount).times(allowances);
  const percentageDeduction =
    allowances >= 1
      ? Dec.min(annualWages.times(params.percentageDeduction.rate), D(params.percentageDeduction.maximum))
      : Dec.zero();
  const taxableIncome = annualWages.minus(personalAllowance).minus(percentageDeduction).floorZero();

  // Step III: annual withholding tax (Addition Method).
  const annualTax = taxFromExcessTable(taxableIncome, params.taxTable).floorZero();

  // Step IV: per-period amount, rounded to the cent.
  const perPeriodUnrounded = deannualize(annualTax, periods);
  const perPeriodTax = perPeriodUnrounded.round(2, "half-up");

  const detail = {
    method: "SC WH-1603F formula (Addition Method)",
    payPeriodsPerYear: String(periods),
    periodWages: Dec.fromCents(input.periodWagesCents).toFixed(2),
    annualWages: annualWages.toString(),
    allowances: String(allowances),
    personalAllowance: personalAllowance.toString(),
    percentageDeductionName: deductionName,
    percentageDeduction: percentageDeduction.toString(),
    taxableIncome: taxableIncome.toString(),
    annualTax: annualTax.toString(),
    perPeriodTaxUnrounded: perPeriodUnrounded.toString(),
    perPeriodTax: perPeriodTax.toFixed(2),
    additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
    exempt: cert.exempt === true ? "true" : "false",
  };

  if (cert.exempt === true) {
    assumptions.push("Employee claimed exemption from withholding on SC W-4 line 7: nothing withheld.");
    return result(Dec.zero(), detail, { assumptions, localComponents: [] });
  }

  let withholding = perPeriodTax;
  if (additionalCents > 0) {
    assumptions.push("Additional amount from SC W-4 line 6 is added to the formula amount.");
    withholding = Dec.min(
      perPeriodTax.plus(Dec.fromCents(additionalCents)),
      Dec.fromCents(input.periodWagesCents)
    );
  }
  return result(withholding, detail, { assumptions, localComponents: [] });
}

module.exports = { compute, defaultCertificate };
