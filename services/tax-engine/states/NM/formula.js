"use strict";

// New Mexico wage withholding: the percentage method of publication FYI-104,
// "New Mexico Withholding Tax" (Taxation and Revenue Department).
//
// FYI-104 prints one table per payroll period (weekly, bi-weekly, semi-monthly,
// monthly, quarterly, semi-annual, annual, daily or miscellaneous), each with
// three sub-tables: (a) SINGLE person, (b) MARRIED person, (c) HEAD of
// HOUSEHOLD person. The steps on p. 2 of the publication are:
//   1. Take the taxable wage payment for the payroll period.
//   2. Pick the table for the payroll period and the sub-table for the status.
//   3. Subtract the row's "over" amount and multiply the excess by the row's rate.
//   4. Add the row's base amount.
//   5. Add any additional withholding the employee requested.
//
// The tables already contain the standard deduction, and withholding
// allowances are no longer subtracted from wages, so dependents and extra
// exemptions do not change the amount. New Mexico has no state certificate:
// the employee completes a copy of the federal Form W-4 "For New Mexico State
// Withholding Only".
//
// FYI-104 gives no rounding instruction, so the per-period amount is rounded
// to the nearest cent, half up (CONTRACT.md default). The official example
// (married, weekly $1,000: $12.77 + 4.3% of $210 = $21.80) is exact in cents.

const { D, Dec, normalizeInput, result } = require("../_lib");

const TABLE_LABEL = Object.freeze({
  single: "(a) SINGLE person",
  married: "(b) MARRIED person",
  headOfHousehold: "(c) HEAD of HOUSEHOLD person",
});

/**
 * FYI-104 row wording is "Over X but not over Y: base plus rate of excess over X",
 * so a wage exactly equal to X belongs to the row below it. Returns
 * { tax, row } where row is null inside the zero bracket.
 */
function taxFromOverNotOverTable(amount, rows) {
  const value = D(amount);
  let selected = null;
  for (const row of rows) {
    if (value.gt(row.over)) selected = row;
    else break;
  }
  if (!selected) return { tax: Dec.zero(), row: null };
  return {
    tax: D(selected.base).plus(value.minus(selected.over).times(selected.rate)),
    row: selected,
  };
}

/** Whole cents typed on a certificate -> nonnegative integer (0 when blank/invalid). */
function certificateCents(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

/**
 * Certificate values assumed when the wizard supplies only the three facts: a
 * 2020-or-later federal Form W-4 kept for New Mexico purposes, with the box in
 * Step 1(c) matching the wizard filing status and nothing else entered.
 */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  void dependents;
  void age65OrBlindCount;
  return {
    // Which FYI-104 sub-table applies: "single", "married" or "headOfHousehold".
    table: params.filingStatusTable[filingStatus],
    // Additional New Mexico withholding per pay period requested on the W-4, in cents.
    additionalWithholdingCents: 0,
    // Employee is exempt from New Mexico withholding.
    exempt: false,
  };
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const fallback = defaultCertificate(params, input);
  const cert = { ...fallback, ...(input.certificate || {}) };
  const periods = input.payPeriodsPerYear;
  const assumptions = [];

  if (cert.exempt === true) {
    assumptions.push("Employee is exempt from New Mexico withholding: zero withheld.");
    return result(0, { publication: params.publication, exempt: "true" }, { assumptions, localComponents: [] });
  }

  const periodTables = params.tables[String(periods)];
  let tableKey = cert.table;
  if (!Object.prototype.hasOwnProperty.call(periodTables, tableKey)) {
    tableKey = fallback.table;
    assumptions.push(`Unknown certificate table "${String(cert.table)}": used the table for the wizard filing status.`);
  }
  const rows = periodTables[tableKey];

  if (!input.certificate || input.certificate.table === undefined) {
    assumptions.push(
      `Federal Form W-4 (2020 or later) kept "For New Mexico State Withholding Only" with filing status ` +
        `${input.filingStatus}: FYI-104 sub-table ${TABLE_LABEL[tableKey]}.`
    );
    if (input.filingStatus === "marriedSeparate") {
      assumptions.push(
        "Married filing separately shares the W-4 box with single, so the single table applies (FYI-104 requires the single rate when a married employee elects it federally)."
      );
    }
  }
  if (input.dependents > 0 || input.age65OrBlindCount > 0) {
    assumptions.push(
      "Dependents and age-65/blind counts do not change New Mexico withholding: FYI-104 tables no longer subtract withholding allowances."
    );
  }

  const wages = Dec.fromCents(input.periodWagesCents);
  const { tax, row } = taxFromOverNotOverTable(wages, rows);
  const additional = Dec.fromCents(certificateCents(cert.additionalWithholdingCents));
  const withholding = tax.plus(additional).round(2, "half-up");

  assumptions.push(
    "FYI-104 table for the employee's payroll period applied directly; no rounding rule is printed, so the amount is rounded to the nearest cent."
  );

  return result(
    withholding,
    {
      publication: params.publication,
      payPeriodsPerYear: String(periods),
      table: tableKey,
      periodWages: wages.toString(),
      rowOver: row ? D(row.over).toString() : "0",
      rowBase: row ? D(row.base).toString() : "0",
      rowRate: row ? D(row.rate).toString() : "0",
      excessOverRow: row ? wages.minus(row.over).toString() : "0",
      taxFromTable: tax.toString(),
      additionalWithholding: additional.toString(),
      withholding: withholding.toString(),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
