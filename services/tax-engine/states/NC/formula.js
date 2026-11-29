"use strict";

// North Carolina income tax withholding (Form NC-30, "Income Tax Withholding
// Tables and Instructions for Employers").
//
// NC-30 offers three equivalent ways to compute withholding: wage bracket
// tables, the Percentage Method and the Annualized Wages Method (NC-30 sec. 1).
// This module implements the Annualized Wages Method for every pay frequency:
//
//   1. annual wages   = wages for the payroll period x payroll periods per year
//   2. less the N.C. standard deduction built into the withholding methods
//      (single / married / surviving spouse: one amount; head of household: another)
//   3. less allowances from Form NC-4 / NC-4 EZ x the allowance value
//   4. annual tax     = result x withholding rate
//   5. period tax     = annual tax / payroll periods, rounded to the nearest whole dollar
//
// Year-specific numbers live in the rule pack. Nothing here reads the clock.

const { D, Dec, annualize, deannualize, normalizeInput, result } = require("../_lib");

const STATUS_LABEL = Object.freeze({
  single: "Single or Married Filing Separately",
  married: "Married Filing Jointly or Surviving Spouse",
  headOfHousehold: "Head of Household",
});

/** Wizard filing status -> filing status box on Form NC-4 EZ / NC-4. */
function stateFilingStatusFor(filingStatus) {
  if (filingStatus === "marriedJoint") return "married";
  if (filingStatus === "headOfHousehold") return "headOfHousehold";
  return "single"; // single and married filing separately share one box
}

/**
 * NC-4 EZ page 2 table: allowances for the N.C. child deduction amount, by
 * filing status, estimated income and number of children under age 17.
 */
function childAllowances(params, stateFilingStatus, annualIncome, children) {
  if (children <= 0) return 0;
  const table = params.childAllowanceTable;
  const rows = table[stateFilingStatus];
  const column = Math.min(children, table.maxChildren) - 1;
  const income = D(annualIncome);
  for (const row of rows) {
    if (row.upTo === null || income.lte(row.upTo)) return row.allowances[column];
  }
  return 0;
}

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus, dependents, periodWagesCents, payPeriodsPerYear }) {
  const stateFilingStatus = stateFilingStatusFor(filingStatus);
  let allowances = 0;
  if (
    dependents > 0 &&
    Number.isSafeInteger(periodWagesCents) &&
    Number.isSafeInteger(payPeriodsPerYear)
  ) {
    const annualWages = annualize(periodWagesCents, payPeriodsPerYear);
    allowances = childAllowances(params, stateFilingStatus, annualWages, dependents);
  }
  return {
    stateFilingStatus,
    allowances,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

function wholeNumber(value, fallback) {
  return Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const defaults = defaultCertificate(params, input);
  const cert = { ...defaults, ...(input.certificate || {}) };
  const explicit = input.certificate || {};

  const stateFilingStatus = Object.prototype.hasOwnProperty.call(STATUS_LABEL, cert.stateFilingStatus)
    ? cert.stateFilingStatus
    : defaults.stateFilingStatus;
  const allowances = wholeNumber(cert.allowances, defaults.allowances);
  const additional = Dec.fromCents(wholeNumber(cert.additionalWithholdingCents, 0));
  const periods = input.payPeriodsPerYear;

  const assumptions = [];
  if (explicit.stateFilingStatus === undefined) {
    assumptions.push(
      `Filing status "${input.filingStatus}" is withheld as NC-4 "${STATUS_LABEL[stateFilingStatus]}"` +
        (input.filingStatus === "marriedSeparate"
          ? " (Form NC-4 EZ puts married filing separately in the same box as single)."
          : ".")
    );
  }
  if (explicit.allowances === undefined) {
    if (input.dependents > 0) {
      const over =
        input.dependents > params.childAllowanceTable.maxChildren
          ? ` The form's table stops at ${params.childAllowanceTable.maxChildren} children; that column is used.`
          : "";
      assumptions.push(
        `Each of the ${input.dependents} dependent(s) is treated as a child under age 17 eligible for the N.C. child deduction, ` +
          `claimed in full by this employee; Form NC-4 EZ's table gives ${allowances} allowance(s) for this filing status ` +
          "using annualized wages from this job as estimated income." +
          over
      );
    } else {
      assumptions.push("No dependents: zero allowances, as Form NC-4 EZ directs when no child deduction is claimed.");
    }
  }
  if (input.age65OrBlindCount > 0) {
    assumptions.push(
      "North Carolina has no additional withholding allowance or deduction for age 65 or blindness; that count is ignored."
    );
  }
  assumptions.push(
    "Computed with NC-30's Annualized Wages Method (the N.C. standard deduction is built into the method) " +
      "and rounded to the nearest whole dollar."
  );

  const annualWages = annualize(input.periodWagesCents, periods);
  const standardDeduction = D(params.standardDeduction[stateFilingStatus]);
  const allowanceAmount = D(params.allowanceValue).times(allowances);

  if (cert.exempt === true) {
    assumptions.push("Certificate claims exemption from withholding (NC-4 / NC-4 EZ exempt lines): no North Carolina tax withheld.");
    return result(
      Dec.zero(),
      {
        method: "exempt",
        stateFilingStatus,
        allowances: String(allowances),
        annualWages: annualWages.toFixed(2),
      },
      { assumptions, localComponents: [] }
    );
  }

  const taxableAnnual = annualWages.minus(standardDeduction).minus(allowanceAmount).floorZero();
  const annualTax = taxableAnnual.times(params.withholdingRate);
  const periodTax = deannualize(annualTax, periods);
  const rounded = periodTax.roundToDollar("half-up");
  const total = rounded.plus(additional);

  if (!additional.isZero()) {
    assumptions.push(`Includes ${additional.toFixed(2)} additional withholding per pay period from the certificate.`);
  } else if (explicit.additionalWithholdingCents === undefined && explicit.exempt === undefined) {
    assumptions.push("No additional withholding; employee is not exempt; resident employee working in North Carolina.");
  }

  return result(
    total,
    {
      method: "NC-30 annualized wages method",
      stateFilingStatus,
      allowances: String(allowances),
      payPeriodsPerYear: String(periods),
      annualWages: annualWages.toFixed(2),
      standardDeduction: standardDeduction.toFixed(2),
      allowanceAmount: allowanceAmount.toFixed(2),
      taxableAnnualWages: taxableAnnual.toFixed(2),
      withholdingRate: D(params.withholdingRate).toString(),
      annualTax: annualTax.toString(),
      periodTaxBeforeRounding: periodTax.toString(),
      periodTaxRounded: rounded.toFixed(2),
      additionalWithholding: additional.toFixed(2),
      rounding: "nearest whole dollar, half up",
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate, childAllowances, stateFilingStatusFor };
