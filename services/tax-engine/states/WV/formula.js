"use strict";

// West Virginia employer income tax withholding.
//
// Official method: West Virginia Tax Division, Form WV IT-100.2A "Tables for Percentage
// Method of Withholding". For each payroll period the form prints
//   "Gross Wage Minus $x for Each Exemption Claimed Equals Taxable Wage"
// and two tables of "over / but not over / amount / percent / of excess over" rows:
//   * TWO EARNER/TWO OR MORE JOBS  ("Married filing jointly, both working/individual
//     earning wages from two jobs"), the table used unless Form WV IT-104 line 5 is checked;
//   * OPTIONAL ONE EARNER/ONE JOB  ("Single, head of household or married with
//     nonemployed spouse"), used when the employee checks IT-104 line 5.
//
// Where the rule pack carries the printed table for the payroll period (weekly,
// biweekly, semimonthly, monthly, annual, daily) the printed rows are applied as printed.
// For payroll periods the form does not print (quarterly, semiannual) -- and for packs
// that only carry the annual tables -- wages are annualized, the annual table is applied
// and the result is divided by the number of pay periods.
//
// Rounding: IT-100.2A has no rounding instruction, so the pay-period amount is rounded
// to the nearest cent.

const {
  D,
  Dec,
  annualize,
  deannualize,
  normalizeInput,
  requireNonNegativeInteger,
  result,
} = require("../_lib");

const TABLE_LABELS = {
  twoEarner: "Two Earner/Two or More Jobs",
  oneEarnerOneJob: "Optional One Earner/One Job",
};

/**
 * "Over X but not over Y" table lookup: the row whose `over` is strictly below the
 * amount applies (an amount exactly on a boundary belongs to the lower row).
 */
function taxFromOverTable(amount, rows) {
  const value = D(amount);
  if (value.lte(0)) return { tax: Dec.zero(), row: rows[0] };
  let selected = rows[0];
  for (const row of rows) {
    if (value.gt(row.over)) selected = row;
    else break;
  }
  const tax = D(selected.base ?? 0).plus(value.minus(selected.over).times(selected.rate));
  return { tax, row: selected };
}

/** Certificate values assumed when the wizard supplies only the three facts (Form WV IT-104). */
function defaultCertificate(params, { filingStatus, dependents }) {
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    // IT-104 lines 1-4: one exemption for the employee, one for the spouse (line 2(a),
    // when not claimed on another certificate) and one per dependent. IT-104 has no
    // additional exemption for age 65 or blindness.
    exemptions: 1 + spouse + (dependents || 0),
    // IT-104 line 5 (lower "Optional One Earner/One Job" rate): available to an employee
    // who is single, head of household, or married with a spouse who does not work, and
    // who has wages from only one job. The default household is a one-job household, so
    // the box is assumed checked except for married filing separately.
    oneEarnerOneJob: filingStatus !== "marriedSeparate",
    additionalWithholdingCents: 0,
    exempt: false,
  };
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
  const tableKey = cert.oneEarnerOneJob === true ? "oneEarnerOneJob" : "twoEarner";
  const periods = input.payPeriodsPerYear;

  const assumptions = [];
  if (supplied.exemptions === undefined) {
    assumptions.push(
      input.filingStatus === "marriedJoint"
        ? `Form IT-104 line 4 assumed: ${exemptions} exemptions (employee, spouse not claimed on another certificate, and ${input.dependents} dependent(s)).`
        : `Form IT-104 line 4 assumed: ${exemptions} exemption(s) (employee and ${input.dependents} dependent(s)).`
    );
  }
  if (supplied.oneEarnerOneJob === undefined) {
    assumptions.push(
      cert.oneEarnerOneJob
        ? "Form IT-104 line 5 assumed checked (one job in the household: single, head of household, or married with a spouse who does not work), so the Optional One Earner/One Job table is used. If line 5 is not checked West Virginia requires the Two Earner/Two or More Jobs table (certificate.oneEarnerOneJob = false), which withholds more."
        : "Married filing separately: Form IT-104 line 5 is not available on the assumption that the spouse also has income, so the Two Earner/Two or More Jobs table is used."
    );
  }
  if (input.age65OrBlindCount > 0) {
    assumptions.push(
      "Form IT-104 has no additional withholding exemption for age 65 or blindness; the age-65/blind count does not change West Virginia withholding."
    );
  }

  if (cert.exempt === true) {
    return result(
      0,
      { exempt: "true", payPeriodsPerYear: String(periods) },
      {
        assumptions: ["Employee is certified exempt from West Virginia withholding; nothing is withheld."],
        localComponents: [],
      }
    );
  }

  const wages = Dec.fromCents(input.periodWagesCents);
  const printed = params.periodTables ? params.periodTables[periods] : undefined;
  let periodTax;
  let detail;

  if (printed) {
    // Printed table for this payroll period, applied exactly as printed.
    const exemptionAllowance = D(printed.exemption).times(exemptions);
    const taxableWage = wages.minus(exemptionAllowance).floorZero();
    const { tax, row } = taxFromOverTable(taxableWage, printed[tableKey]);
    periodTax = tax.round(2);
    detail = {
      method: `IT-100.2A ${printed.label} table as printed`,
      payrollPeriod: printed.label,
      table: TABLE_LABELS[tableKey],
      exemptions: String(exemptions),
      exemptionPerPeriod: D(printed.exemption).toString(),
      exemptionAllowance: exemptionAllowance.toString(),
      taxableWage: taxableWage.toString(),
      rowOver: D(row.over).toString(),
      rowBase: D(row.base ?? 0).toString(),
      rowRate: D(row.rate).toString(),
    };
  } else {
    // No printed table for this payroll period: annual table on annualized wages.
    const annualWages = annualize(input.periodWagesCents, periods);
    const exemptionAllowance = D(params.exemptionAnnual).times(exemptions);
    const taxableWage = annualWages.minus(exemptionAllowance).floorZero();
    const { tax, row } = taxFromOverTable(taxableWage, params.annualTables[tableKey]);
    periodTax = deannualize(tax, periods).round(2);
    detail = {
      method: "IT-100.2A annual table on annualized wages",
      payrollPeriod: `${periods} pay periods per year`,
      table: TABLE_LABELS[tableKey],
      exemptions: String(exemptions),
      annualWages: annualWages.toString(),
      exemptionAllowance: exemptionAllowance.toString(),
      annualTaxableWage: taxableWage.toString(),
      rowOver: D(row.over).toString(),
      rowBase: D(row.base ?? 0).toString(),
      rowRate: D(row.rate).toString(),
      annualTax: tax.toString(),
    };
    assumptions.push(
      "No printed West Virginia table is carried for this payroll period: wages were annualized, the annual percentage-method table was applied and the tax was divided by the number of pay periods."
    );
  }

  if (additionalCents > 0) {
    assumptions.push("Additional withholding from Form IT-104 line 6 is added to the table amount.");
  }
  const withholding = periodTax.plus(Dec.fromCents(additionalCents));
  detail.periodTax = periodTax.toString();
  detail.additionalWithholding = Dec.fromCents(additionalCents).toString();

  return result(withholding, detail, { assumptions, localComponents: [] });
}

module.exports = { compute, defaultCertificate };
