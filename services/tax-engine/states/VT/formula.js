"use strict";

// Vermont income tax withholding: the percentage method of Vermont Department
// of Taxes publication GB-1210 ("Income Tax Withholding Instructions, Tables,
// and Charts"), in annualized form:
//
//   1. annual wages = wages for the payroll period x payroll periods in a year
//   2. less: withholding allowances (Form W-4VT) x annual value of one allowance
//   3. annual tax from the Single or Married annual percentage method table
//   4. divide by the number of payroll periods, to the cent
//
// GB-1210 prints the same table once per payroll period (the annual table
// divided by the number of periods, thresholds in whole dollars). Dividing the
// annual result gives the same figure as the printed per-period table up to
// that rounding: the booklet's own example ($1,800 weekly, married, two
// allowances, 2021 edition) is $52.79 either way.
//
// Year-specific numbers live in the rule packs (2026.js, ...). While a pack
// carries `verificationNotice`, every result repeats it in `assumptions`.

const { D, Dec, annualize, normalizeInput, result } = require("../_lib");

const STATUS_NAMES = Object.freeze({ S: "Single", M: "Married" });

function requireCount(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`certificate.${name} must be a nonnegative integer, got ${value}`);
  }
  return value;
}

/** Certificate values assumed when the wizard supplies only the three facts (Form W-4VT). */
function defaultCertificate(params, { filingStatus, dependents }) {
  const rules = params.certificateDefaults;
  const joint = filingStatus === "marriedJoint";
  return {
    stateFilingStatus: joint ? "M" : "S",
    allowances:
      rules.selfAllowances +
      (joint ? rules.spouseAllowances : 0) +
      dependents * rules.perDependentAllowances,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** GB-1210 tables read "over X but not over Y": a boundary amount stays in the lower row. */
function taxFromOverButNotOverTable(amount, rows) {
  if (!amount.gt(0)) return Dec.zero();
  let selected = rows[0];
  for (const row of rows) {
    if (amount.gt(row.over)) selected = row;
    else break;
  }
  return D(selected.base).plus(amount.minus(selected.over).times(selected.rate));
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
      marriedSeparate: "filing status married filing separately, withheld on the Single table",
      headOfHousehold: "filing status head of household, which shares the Single table",
    }[filingStatus];
    notes.push(`Form W-4VT status assumed "${STATUS_NAMES[cert.stateFilingStatus]}" from ${why}.`);
  }
  if (supplied.allowances === undefined) {
    const parts = [`${rules.selfAllowances} for the employee`];
    if (filingStatus === "marriedJoint") {
      parts.push(`${rules.spouseAllowances} for the spouse (one job in the household)`);
    }
    if (dependents > 0) {
      parts.push(`${dependents * rules.perDependentAllowances} for dependents`);
    }
    notes.push(`Form W-4VT assumed ${cert.allowances} withholding allowance(s): ${parts.join(", ")}.`);
    if (age65OrBlindCount > 0) {
      notes.push("The age 65 / blind exemptions entered were not used for Vermont withholding allowances.");
    }
  }
  if (supplied.additionalWithholdingCents === undefined && supplied.exempt === undefined) {
    notes.push("No additional Vermont withholding and no exemption from withholding.");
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
  if (params.verificationNotice) assumptions.push(params.verificationNotice);
  const periods = input.payPeriodsPerYear;
  const wages = Dec.fromCents(input.periodWagesCents);

  if (cert.exempt) {
    return result(
      Dec.zero(),
      { method: "Exempt from Vermont withholding", stateFilingStatus: status, periodWages: wages.toFixed(2) },
      { assumptions, localComponents: [] }
    );
  }

  // Step 1.
  const annualWages = annualize(input.periodWagesCents, periods);
  // Step 2.
  const allowanceAmount = D(params.allowanceValue).times(allowances);
  const taxable = annualWages.minus(allowanceAmount).floorZero();
  // Step 3.
  const annualTax = taxFromOverButNotOverTable(taxable, params.rateSchedules[status]);
  // Step 4.
  const formulaTax = annualTax.div(periods).round(2);

  // Additional amount requested on the certificate; never more than the wages paid.
  const total = Dec.min(formulaTax.plus(Dec.fromCents(additionalCents)), wages);

  return result(
    total,
    {
      method: "Vermont GB-1210 percentage method, annualized",
      stateFilingStatus: status,
      allowances: String(allowances),
      periodWages: wages.toFixed(2),
      payPeriodsPerYear: String(periods),
      annualWages: annualWages.toFixed(2),
      allowanceAmount: allowanceAmount.toFixed(2),
      annualTaxableWages: taxable.toFixed(2),
      annualTax: annualTax.toFixed(2),
      formulaWithholding: formulaTax.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
      withholding: total.toFixed(2),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
