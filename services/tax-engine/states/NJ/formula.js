"use strict";

// New Jersey Gross Income Tax withholding.
//
// Official method: the percentage method of Form NJ-WT, "New Jersey Income Tax
// Withholding Instructions" (Division of Taxation), section "Rate Tables":
//
//   1. Multiply the value of one withholding allowance for the payroll period
//      (Withholding Allowance Value Table) by the number of allowances the
//      employee claims on Form NJ-W4 Line 4.
//   2. Subtract that amount from the wages for the period: wages subject to
//      withholding.
//   3. Look the result up in the "Tables for Percentage Method of Withholding"
//      for the payroll period and the employee's rate table (A to E).
//
// New Jersey publishes a separate table for every payroll period (weekly,
// biweekly, semimonthly, monthly, quarterly, semiannual, annual, daily or
// miscellaneous). The tables are NOT exact fractions of the annual table:
// several print whole-dollar base amounts and a few carry their own printed
// values, so the period table is applied as printed instead of annualizing.
// The Daily or Miscellaneous table is built on 365 days.
//
// Which rate table (NJ-WT "Which Rate Table to Use", Form NJ-W4 Line 2/3):
//   Line 2 box 1 (Single) or box 3 (Married/Civil Union Partner Separate): Rate A.
//   Line 2 box 2, 4 or 5 with Line 3 blank: Rate B.
//   Line 3 completed (wage chart letter): the rate table the employee selected.
//
// Rounding: NJ-WT allows wage amounts to be rounded to the nearest dollar but
// does not require it; wages are used to the cent here. The guide gives no
// rounding rule for the tax, so the per-period amount is rounded to the
// nearest cent, half up.
//
// Year-independent: every number comes from the rule pack (params).

const { D, Dec, normalizeInput, requireNonNegativeInteger, result } = require("../_lib");

const NJ_W4_FILING_STATUS = Object.freeze({
  single: { box: 1, label: "Single" },
  marriedJoint: { box: 2, label: "Married/Civil Union Couple Joint" },
  marriedSeparate: { box: 3, label: "Married/Civil Union Partner Separate" },
  headOfHousehold: { box: 4, label: "Head of Household" },
});

/**
 * Tax from a table whose rows read "over X but not over Y: base + rate of the
 * excess over X". A wage exactly equal to a row's "over" amount still belongs
 * to the row below it, as printed.
 */
function taxFromOverTable(amount, rows) {
  const value = D(amount);
  let selected = rows[0];
  for (const row of rows) {
    if (value.gt(row.over)) selected = row;
    else break;
  }
  return D(selected.base).plus(value.minus(selected.over).times(selected.rate));
}

/** Form NJ-W4 Line 2 box number -> rate table when Line 3 is blank. */
function rateTableForBox(params, box) {
  const letter = params.rateTableByNjW4Box[box];
  if (!letter) {
    throw new TypeError(`NJ certificate.filingStatusBox must be 1, 2, 3, 4 or 5, got ${box}`);
  }
  return letter;
}

function normalizeRateTableLetter(params, value) {
  const letter = String(value ?? "").trim().toUpperCase();
  if (!params.rateTableLetters.includes(letter)) {
    throw new TypeError(
      `NJ certificate.rateTable must be one of ${params.rateTableLetters.join(", ")}, got ${value}`
    );
  }
  return letter;
}

/**
 * Form NJ-W4 values assumed when the wizard supplies only the three facts.
 *   Line 2: the filing status box that matches the wizard status.
 *   Line 3: blank (wage chart not used), so Rate A for boxes 1 and 3 and
 *           Rate B for boxes 2, 4 and 5.
 *   Line 4: 1 allowance for the employee, 1 for the spouse when married filing
 *           jointly (one job in the household), 1 per dependent and 1 per
 *           age-65-or-over / blind exemption.
 *   Line 5: no additional withholding. Line 6: not exempt.
 */
function defaultCertificate(params, { filingStatus, dependents = 0, age65OrBlindCount = 0 }) {
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    filingStatusBox: NJ_W4_FILING_STATUS[filingStatus].box,
    rateTable: params.rateTableByFilingStatus[filingStatus],
    allowances: 1 + spouse + dependents + age65OrBlindCount,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };
  // A Line 2 box given without a Line 3 letter decides the rate table (A or B).
  if (supplied.filingStatusBox !== undefined && supplied.rateTable === undefined) {
    cert.rateTable = rateTableForBox(params, supplied.filingStatusBox);
  }

  const rateTable = normalizeRateTableLetter(params, cert.rateTable);
  const allowances = requireNonNegativeInteger(cert.allowances, "NJ certificate.allowances");
  const additionalCents = requireNonNegativeInteger(
    cert.additionalWithholdingCents ?? 0,
    "NJ certificate.additionalWithholdingCents"
  );

  const periods = input.payPeriodsPerYear;
  const period = params.payrollPeriods[periods];
  if (!period) {
    throw new TypeError(`NJ rule pack has no percentage-method table for ${periods} pay periods a year`);
  }
  const rows = period.rateTables[rateTable];
  const status = NJ_W4_FILING_STATUS[input.filingStatus];

  const assumptions = [];
  if (supplied.rateTable === undefined && supplied.filingStatusBox === undefined) {
    assumptions.push(
      `Form NJ-W4 Line 2 filing status taken as box ${status.box} (${status.label}) with Line 3 left blank ` +
        `(wage chart not used): Rate Table ${rateTable} applies.`
    );
  } else if (supplied.rateTable === undefined) {
    assumptions.push(
      `Form NJ-W4 Line 2 box ${supplied.filingStatusBox} with Line 3 left blank (wage chart not used): ` +
        `Rate Table ${rateTable} applies.`
    );
  }
  if (supplied.allowances === undefined) {
    assumptions.push(
      `Form NJ-W4 Line 4 taken as ${allowances} allowance(s): 1 for the employee, 1 for the spouse when ` +
        "married filing jointly (one job in the household), 1 per dependent and 1 per age-65-or-over / blind exemption."
    );
  }
  if (periods === 260) {
    assumptions.push(
      "Daily pay uses New Jersey's printed Daily or Miscellaneous table, which is built on 365 days; " +
        "it withholds more per day than 1/260 of the annual table."
    );
  }
  assumptions.push(
    "Resident employee working in New Jersey; wages are used to the cent (NJ-WT allows, but does not require, " +
      "rounding wages to the nearest dollar)."
  );

  // Step 1: allowance value for the payroll period x allowances claimed.
  const wages = Dec.fromCents(input.periodWagesCents);
  const allowanceValue = D(period.allowanceValue);
  const allowanceAmount = allowanceValue.times(allowances);
  // Step 2: wages subject to withholding.
  const wagesSubjectToWithholding = wages.minus(allowanceAmount).floorZero();
  // Step 3: percentage-method table for the payroll period and rate table.
  const unroundedTax = taxFromOverTable(wagesSubjectToWithholding, rows);
  const tax = unroundedTax.round(2, "half-up");

  const detail = {
    method: "NJ-WT percentage method (period table applied as printed)",
    payrollPeriod: period.name,
    payPeriodsPerYear: String(periods),
    rateTable,
    wages: wages.toFixed(2),
    allowances: String(allowances),
    allowanceValue: allowanceValue.toFixed(2),
    allowanceAmount: allowanceAmount.toFixed(2),
    wagesSubjectToWithholding: wagesSubjectToWithholding.toFixed(2),
    unroundedTax: unroundedTax.toString(),
    tax: tax.toFixed(2),
    additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
    exempt: cert.exempt === true ? "true" : "false",
  };

  if (cert.exempt === true) {
    assumptions.push("Employee wrote EXEMPT on Form NJ-W4 Line 6: no New Jersey income tax withheld.");
    return result(Dec.zero(), detail, { assumptions, localComponents: [] });
  }

  let withholding = tax;
  if (input.periodWagesCents > 0 && additionalCents > 0) {
    // Form NJ-W4 Line 5 is added after the table amount; never withhold more than the pay itself.
    assumptions.push("Additional amount from Form NJ-W4 Line 5 is added to the table amount.");
    withholding = Dec.min(tax.plus(Dec.fromCents(additionalCents)), wages);
  }
  return result(withholding, detail, { assumptions, localComponents: [] });
}

module.exports = { compute, defaultCertificate };
