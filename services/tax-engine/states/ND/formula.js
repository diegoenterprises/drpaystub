"use strict";

// North Dakota wage withholding: the Percentage Method of the Office of State
// Tax Commissioner's "Income Tax Withholding Rates and Instructions" booklet.
//
// North Dakota has no state certificate. The amount is based on the federal
// Form W-4 the employee gave the employer, and the booklet has one section
// per W-4 generation:
//
//   Section 2, Forms W-4 for 2020 and after (also used when a newly hired
//   employee has not submitted a Form W-4). No withholding allowances. The
//   filing status picks the table: Single (including married filing
//   separately), Married filing jointly, or Head of household.
//
//   Section 1, Forms W-4 before 2020. Steps printed on p. 3 of the booklet:
//     1. Find the amount of one withholding allowance for the payroll period.
//     2. Multiply it by the number of allowances claimed on Form W-4.
//     3. Subtract the result from the gross wages for the payroll period.
//     4. Calculate the amount from the Single Person or Married Person table
//        for the payroll period. "Round the result to the nearest whole
//        dollar amount."
//
// Tables used:
//   * Single and Married: the booklet's per-payroll-period tables (Tables 1-8,
//     "2026 Percentage Method Tables", pp. 4-5), applied to the wages of the
//     period. Their annual thresholds are the same for both W-4 generations.
//   * Head of household (2020-or-later forms only): the annual table, applied
//     to annualized wages and divided back by the pay periods. See the rule
//     pack and docs/certification/states/ND.md for where that table was read.
//
// Rounding: nearest whole dollar, half up, as the booklet instructs.

const { D, Dec, annualize, deannualize, normalizeInput, result } = require("../_lib");

const TABLE_LABEL = Object.freeze({
  single: "Single",
  married: "Married",
  headOfHousehold: "Head of household",
});

/**
 * Booklet row wording is "Over X but not over Y: base plus rate of excess over X",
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

/** Allowance count typed on a pre-2020 Form W-4 -> nonnegative integer (0 when blank/invalid). */
function certificateCount(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

/**
 * Certificate values assumed when the wizard supplies only the three facts: a
 * federal Form W-4 for 2020 or later with the Step 1(c) box that matches the
 * wizard filing status and nothing else entered.
 */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  void dependents;
  void age65OrBlindCount;
  return {
    // "2020+" = Form W-4 for 2020 or later (booklet Section 2);
    // "pre2020" = Form W-4 from before 2020 (booklet Section 1).
    w4Version: "2020+",
    // Which table applies: "single", "married" or "headOfHousehold".
    table: params.filingStatusTable[filingStatus],
    // Number of withholding allowances claimed. Pre-2020 forms only.
    allowances: 0,
    // Additional withholding per pay period requested by the employee, in cents.
    additionalWithholdingCents: 0,
    // Employee claims exemption from withholding.
    exempt: false,
  };
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const fallback = defaultCertificate(params, input);
  const explicit = input.certificate || {};
  const cert = { ...fallback, ...explicit };
  const periods = input.payPeriodsPerYear;
  const assumptions = [];

  if (cert.exempt === true) {
    assumptions.push("Employee claims exemption from withholding on Form W-4: zero withheld.");
    return result(0, { publication: params.publication, exempt: "true" }, { assumptions, localComponents: [] });
  }

  const pre2020 = cert.w4Version === "pre2020";
  let tableKey = cert.table;
  if (!Object.prototype.hasOwnProperty.call(TABLE_LABEL, tableKey)) {
    tableKey = fallback.table;
    assumptions.push(`Unknown certificate table "${String(cert.table)}": used the table for the wizard filing status.`);
  }
  if (pre2020 && tableKey === "headOfHousehold") {
    // Section 1 tables are "(a) SINGLE person (including head of household)" and "(b) MARRIED person".
    tableKey = "single";
  }

  const wages = Dec.fromCents(input.periodWagesCents);
  const detail = {
    publication: params.publication,
    payPeriodsPerYear: String(periods),
    w4Version: pre2020 ? "pre2020" : "2020+",
    table: tableKey,
    periodWages: wages.toString(),
  };

  let tax;
  if (pre2020) {
    const allowances = certificateCount(cert.allowances);
    const oneAllowance = D(params.allowancePerPeriod[String(periods)]);
    const totalAllowance = oneAllowance.times(allowances);
    const netWages = wages.minus(totalAllowance).floorZero();
    const computed = taxFromOverNotOverTable(netWages, params.periodTables[String(periods)][tableKey]);
    tax = computed.tax;
    detail.method = "Section 1 percentage method (Form W-4 before 2020), payroll-period table";
    detail.allowances = String(allowances);
    detail.oneAllowance = oneAllowance.toString();
    detail.totalAllowanceAmount = totalAllowance.toString();
    detail.netWagesForTable = netWages.toString();
    detail.rowOver = computed.row ? D(computed.row.over).toString() : "0";
    assumptions.push(
      `Form W-4 from before 2020: ${allowances} withholding allowance(s) at $${oneAllowance.toString()} each for this payroll period, ${TABLE_LABEL[tableKey]} Person table.`
    );
  } else if (tableKey === "headOfHousehold") {
    const annualWages = annualize(input.periodWagesCents, periods);
    const computed = taxFromOverNotOverTable(annualWages, params.annualTables2020.headOfHousehold);
    tax = deannualize(computed.tax, periods);
    detail.method = "Section 2 percentage method (Form W-4 for 2020 or later), annual Head of household table on annualized wages";
    detail.annualWages = annualWages.toString();
    detail.annualTax = computed.tax.toString();
    detail.rowOver = computed.row ? D(computed.row.over).toString() : "0";
  } else {
    const computed = taxFromOverNotOverTable(wages, params.periodTables[String(periods)][tableKey]);
    tax = computed.tax;
    detail.method = "Section 2 percentage method (Form W-4 for 2020 or later), payroll-period table";
    detail.rowOver = computed.row ? D(computed.row.over).toString() : "0";
  }

  if (!pre2020) {
    if (explicit.w4Version === undefined) {
      assumptions.push(
        "Federal Form W-4 for 2020 or later assumed (the booklet's Section 2 method, also used when no Form W-4 is on file): no withholding allowances."
      );
    }
    assumptions.push(`Filing status ${input.filingStatus}: ${TABLE_LABEL[tableKey]} table.`);
    if (tableKey === "headOfHousehold") {
      assumptions.push(
        "Head of household: annual table applied to annualized wages, then divided by the pay periods per year."
      );
    }
    if (input.dependents > 0 || input.age65OrBlindCount > 0) {
      assumptions.push(
        "Dependents and age-65/blind counts are not used for a 2020-or-later Form W-4 in the North Dakota tables."
      );
    }
  }

  const rounded = tax.roundToDollar("half-up");
  const additional = Dec.fromCents(certificateCents(cert.additionalWithholdingCents));
  const withholding = rounded.plus(additional);
  assumptions.push("Rounded to the nearest whole dollar as the North Dakota booklet instructs.");

  detail.taxBeforeRounding = tax.toString();
  detail.taxRoundedToDollar = rounded.toString();
  detail.additionalWithholding = additional.toString();
  detail.withholding = withholding.toString();

  return result(withholding, detail, { assumptions, localComponents: [] });
}

module.exports = { compute, defaultCertificate };
