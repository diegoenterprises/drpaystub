"use strict";

// Rhode Island income tax withholding.
// Official method: Division of Taxation "Employer's Income Tax Withholding Tables",
// withholding tax percentage method: (1) multiply the amount of one withholding exemption
// for the payroll period by the number of exemptions on Form RI W-4, (2) subtract it from
// the wages, (3) apply the rate table for the payroll period. The exemption amount is
// $0.00 when the period's wages are more than the printed phase-out amount.
// Every number lives in the year rule pack; this file only applies the steps.

const { D, Dec, normalizeInput, result } = require("../_lib");

/**
 * Certificate values assumed when the wizard supplies only the three facts.
 * Mirrors Form RI W-4 line 1: 1A yourself, 1B spouse (if you can claim your spouse),
 * 1C dependents, 1E total (not more than 10).
 */
function defaultCertificate(params, { filingStatus, dependents = 0 }) {
  const self = 1;
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    allowances: Math.min(params.maxAllowances, self + spouse + dependents), // Form RI W-4 line 1
    additionalWithholdingCents: 0, // Form RI W-4 line 2, per pay period
    exempt: false, // Form RI W-4 line 3 (EXEMPT / EXEMPT-MS)
  };
}

function nonNegativeInteger(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`certificate.${name} must be a nonnegative integer, got ${value}`);
  }
  return value;
}

/** "Over `over` but not over the next row": base + rate x (amount - over). */
function taxFromOverTable(amount, rows) {
  let selected = null;
  for (const row of rows) {
    if (amount.gt(row.over)) selected = row;
    else break;
  }
  if (!selected) return Dec.zero();
  return D(selected.base).plus(amount.minus(selected.over).times(selected.rate));
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };

  // Form RI W-4 line 1E never carries more than the form's maximum.
  const allowances = Math.min(nonNegativeInteger(cert.allowances, "allowances"), params.maxAllowances);
  const additionalCents = nonNegativeInteger(cert.additionalWithholdingCents ?? 0, "additionalWithholdingCents");
  const additional = Dec.fromCents(additionalCents);

  const periods = input.payPeriodsPerYear;
  const period = params.periods[periods];
  const wages = Dec.fromCents(input.periodWagesCents);

  const assumptions = [];
  if (supplied.allowances === undefined) {
    assumptions.push(
      `Form RI W-4 allowances assumed: ${allowances}. 1 for the employee` +
        (input.filingStatus === "marriedJoint"
          ? ", 1 for the spouse because the household is treated as one-earner"
          : "") +
        `, ${input.dependents} dependent(s). The form limits the total to ${params.maxAllowances}.`
    );
  }
  if (input.age65OrBlindCount > 0) {
    assumptions.push("Form RI W-4 has no allowance for age 65 or blindness, so that wizard fact does not change Rhode Island withholding.");
  }
  assumptions.push("Rhode Island uses one withholding table for all filing statuses.");
  assumptions.push(
    "The booklet gives no rounding rule. The amount is rounded to the nearest cent, as in its wage-bracket tables."
  );

  const detail = {
    method: params.method,
    payrollPeriod: period.name,
    payPeriodsPerYear: String(periods),
    periodWages: wages.toFixed(2),
    allowancesClaimed: String(allowances),
  };

  if (cert.exempt === true) {
    assumptions.push("Form RI W-4 line 3 exempt status claimed: no withholding.");
    return result(additional, { ...detail, reason: "exempt certificate", additionalWithholding: additional.toFixed(2) }, {
      assumptions,
      localComponents: [],
    });
  }

  // Exemption amount: zero when the period's wages are more than the phase-out amount.
  const exemptionPhasedOut = wages.gt(period.exemptionZeroOver);
  const oneExemption = exemptionPhasedOut ? Dec.zero() : D(period.exemption);
  const exemptionAmount = oneExemption.times(allowances);

  // Wages less exemptions, then the rate table for the payroll period.
  const taxable = wages.minus(exemptionAmount).floorZero();
  const tax = taxFromOverTable(taxable, period.table).round(2);

  return result(
    tax.plus(additional),
    {
      ...detail,
      oneExemption: oneExemption.toFixed(2),
      exemptionPhasedOut: String(exemptionPhasedOut),
      exemptionZeroIfWagesOver: D(period.exemptionZeroOver).toFixed(2),
      totalExemptions: exemptionAmount.toFixed(2),
      wagesSubjectToWithholding: taxable.toFixed(2),
      periodTax: tax.toFixed(2),
      additionalWithholding: additional.toFixed(2),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
