"use strict";

// Ohio state income tax withholding: the Department of Taxation's
// "Employer Withholding Taxes: Optional Computer Formula".
//
//   PP = number of pay periods per year, TW = taxable wage, WD = withholding deduction
//   TW = (pay per period x PP) - (exemption amount x number of exemptions)
//   WD = (TW x rate) / PP                                 first row ("$26,050 or less")
//   WD = ((TW - threshold) x rate + base amount) / PP     later rows ("More than ...")
//
// Every number (exemption amount, thresholds, rates, base amounts) lives in the
// rule pack, so this file does not change when the Department reissues the sheet.
// Ohio school district income tax and municipal income tax are separate taxes and
// are not part of this figure.

const {
  D,
  Dec,
  annualize,
  deannualize,
  normalizeInput,
  requireNonNegativeInteger,
  result,
} = require("../_lib");

/**
 * Ohio Form IT 4 lines: 1 = personal exemption for yourself, 2 = spouse (if married
 * and not separately claimed), 3 = dependents, 4 = total, 5 = additional withholding.
 * The form has no age-65 / blind exemption.
 */
function defaultCertificate(params, { filingStatus, dependents }) {
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    exemptions: 1 + spouse + dependents,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** Row whose range contains the taxable wage: ranges are "more than X but not more than Y". */
function selectRow(taxableWage, brackets) {
  let selected = null;
  for (const row of brackets) {
    if (taxableWage.gt(row.over)) selected = row;
    else break;
  }
  return selected;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };
  const exemptions = requireNonNegativeInteger(cert.exemptions, "certificate.exemptions");
  const additionalCents = requireNonNegativeInteger(
    cert.additionalWithholdingCents ?? 0,
    "certificate.additionalWithholdingCents"
  );

  const assumptions = [];
  if (supplied.exemptions === undefined) {
    assumptions.push(
      `Ohio IT 4 exemptions defaulted to ${exemptions}: 1 for the employee` +
        (input.filingStatus === "marriedJoint"
          ? ", 1 for the spouse (married filing jointly, spouse not separately claimed)"
          : "") +
        ` and ${input.dependents} for dependents.`
    );
  }
  if (input.age65OrBlindCount > 0) {
    assumptions.push(
      "Ohio Form IT 4 has no age-65 or blind exemption, so those exemptions do not change Ohio withholding."
    );
  }
  assumptions.push(
    "Ohio school district income tax and municipal income tax are separate taxes and are not included in this figure."
  );
  assumptions.push(
    "The Ohio formula gives no rounding rule, so the per-period amount is rounded to the nearest cent."
  );

  const periods = input.payPeriodsPerYear;
  const annualWages = annualize(input.periodWagesCents, periods);
  const exemptionAllowance = D(params.exemptionAmount).times(exemptions);
  const taxableWage = annualWages.minus(exemptionAllowance).floorZero();

  if (cert.exempt === true) {
    assumptions.push("Employee is marked exempt from Ohio withholding, so nothing is withheld.");
    return result(
      Dec.zero(),
      {
        method: "Ohio Optional Computer Formula",
        payPeriodsPerYear: String(periods),
        annualWages: annualWages.toString(),
        exempt: "true",
      },
      { assumptions, localComponents: [] }
    );
  }

  const row = selectRow(taxableWage, params.brackets);
  const annualWithholding = row
    ? D(row.base).plus(taxableWage.minus(row.over).times(row.rate))
    : Dec.zero();
  const perPeriod = deannualize(annualWithholding, periods).round(2, "half-up");
  const total = perPeriod.plus(Dec.fromCents(additionalCents));

  return result(
    total,
    {
      method: "Ohio Optional Computer Formula",
      payPeriodsPerYear: String(periods),
      annualWages: annualWages.toString(),
      exemptions: String(exemptions),
      exemptionAllowance: exemptionAllowance.toString(),
      taxableWage: taxableWage.toString(),
      bracketOver: row ? String(row.over) : "0",
      bracketBase: row ? String(row.base) : "0",
      bracketRate: row ? String(row.rate) : "0",
      annualWithholding: annualWithholding.toString(),
      perPeriodWithholding: perPeriod.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
