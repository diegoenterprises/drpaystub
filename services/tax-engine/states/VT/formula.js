"use strict";

// Vermont income tax withholding: the percentage method of Vermont Department
// of Taxes publication GB-1210 ("Income Tax Withholding Instructions, Tables,
// and Charts"), as the booklet's "Instructions for using tables" give it:
//
//   1. locate the table for the payroll frequency and note the value of one
//      allowance printed under it
//   2. wages for the period less allowances x that value
//   3. tax from the Single or Married table for that period, to the cent
//
// When the rule pack carries `periodTables`, the printed table for the pay
// frequency is used, so results match the booklet's own worked example to the
// cent. Frequencies with no printed table (semiannual) use the annual table:
// annualize, subtract annual allowances, divide the annual tax by the periods.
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
  const hoh = filingStatus === "headOfHousehold";
  return {
    stateFilingStatus: joint ? "M" : "S",
    allowances:
      rules.selfAllowances +
      (joint ? rules.spouseAllowances : 0) +
      dependents * rules.perDependentAllowances +
      (hoh ? rules.headOfHouseholdAllowances || 0 : 0),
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
    if (filingStatus === "headOfHousehold" && rules.headOfHouseholdAllowances) {
      parts.push(`${rules.headOfHouseholdAllowances} for head of household (W-4VT line 4)`);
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

  const printed = params.periodTables && params.periodTables[periods];
  const daily = !printed && params.dailyTable && periods >= 260;
  let formulaTax;
  let detail;
  if (printed || daily) {
    // Printed per-period table (daily payrolls: the per-day table, one day per period).
    const table = printed || params.dailyTable;
    const allowanceAmount = D(table.allowanceValue).times(allowances);
    const taxable = wages.minus(allowanceAmount).floorZero();
    formulaTax = taxFromOverButNotOverTable(taxable, table[status]).round(2);
    detail = {
      method: printed
        ? `Vermont GB-1210 percentage method, printed table for ${periods} pay periods a year`
        : "Vermont GB-1210 percentage method, daily or miscellaneous table",
      allowanceValuePerPeriod: D(table.allowanceValue).toFixed(2),
      allowanceAmount: allowanceAmount.toFixed(2),
      taxableWages: taxable.toFixed(2),
    };
  } else {
    // No printed table for this frequency: annual table, divided by the periods.
    const annualWages = annualize(input.periodWagesCents, periods);
    const allowanceAmount = D(params.allowanceValue).times(allowances);
    const taxable = annualWages.minus(allowanceAmount).floorZero();
    const annualTax = taxFromOverButNotOverTable(taxable, params.rateSchedules[status]);
    formulaTax = annualTax.div(periods).round(2);
    detail = {
      method: "Vermont GB-1210 percentage method, annualized",
      annualWages: annualWages.toFixed(2),
      allowanceAmount: allowanceAmount.toFixed(2),
      annualTaxableWages: taxable.toFixed(2),
      annualTax: annualTax.toFixed(2),
    };
  }

  // Additional amount requested on the certificate; never more than the wages paid.
  const total = Dec.min(formulaTax.plus(Dec.fromCents(additionalCents)), wages);

  return result(
    total,
    {
      ...detail,
      stateFilingStatus: status,
      allowances: String(allowances),
      periodWages: wages.toFixed(2),
      payPeriodsPerYear: String(periods),
      formulaWithholding: formulaTax.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
      withholding: total.toFixed(2),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
