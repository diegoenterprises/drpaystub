"use strict";

// California personal income tax (PIT) withholding.
// EDD "California Withholding Schedules", Method B - Exact Calculation Method.
//
//   Step 1  Gross wages <= Table 1 (low income exemption)  -> no tax withheld.
//   Step 2  Subtract Table 2 (estimated deduction) for additional allowances claimed
//           for estimated deductions on the DE 4.
//   Step 3  Subtract Table 3 (standard deduction)           -> taxable income.
//   Step 4  Tables 5-28 (tax rate table for the payroll period and marital status):
//           rate x (taxable income - "over" amount), plus the accumulated amount.
//   Step 5  Subtract Table 4 (exemption allowance credit) for the REGULAR allowances.
//
// Two official ways to run those steps are supported:
//   "payroll-period-tables"  the tables printed for the payroll period (Examples A-D);
//   "annualized"             annual tables, prorated back to the period (Examples E, F).
// The rule pack chooses the default with params.calculationMethod.
//
// The year-specific numbers live in the rule packs (2026.js, 2027.js).

const { D, Dec, annualize, deannualize, normalizeInput, requireNonNegativeInteger, result } =
  require("../_lib");

/** Wizard filing status -> DE 4 filing status box. */
const DE4_STATUS_BY_WIZARD = Object.freeze({
  single: "S",
  marriedJoint: "M",
  marriedSeparate: "S",
  headOfHousehold: "H",
});

const DE4_STATUS_LABEL = Object.freeze({
  S: "Single or Married (with two or more incomes)",
  M: "Married (one income)",
  H: "Head of Household",
});

const METHODS = Object.freeze(["payroll-period-tables", "annualized"]);

/** Number of DE 4 blindness allowances the wizard's age-65/blind count can support. */
function blindnessAllowances(params, filingStatus, age65OrBlindCount) {
  const limits = params.maxBlindnessAllowances;
  const limit = filingStatus === "marriedJoint" ? limits.withSpouse : limits.withoutSpouse;
  return age65OrBlindCount < limit ? age65OrBlindCount : limit;
}

/** Certificate (DE 4) values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    // DE 4 filing status box: "S", "M" or "H".
    stateFilingStatus: DE4_STATUS_BY_WIZARD[filingStatus],
    // DE 4 line 1a, regular withholding allowances (Worksheet A).
    allowances: 1 + spouse + blindnessAllowances(params, filingStatus, age65OrBlindCount) + dependents,
    // DE 4 line 1b, additional allowances for estimated deductions (Worksheet B).
    estimatedDeductionAllowances: 0,
    // DE 4 line 2, additional amount withheld each pay period.
    additionalWithholdingCents: 0,
    // DE 4 lines 3-4, exemption from withholding.
    exempt: false,
  };
}

function validateCertificate(cert) {
  if (!Object.hasOwn(DE4_STATUS_LABEL, cert.stateFilingStatus)) {
    throw new TypeError(
      `certificate.stateFilingStatus must be "S", "M" or "H", got ${cert.stateFilingStatus}`
    );
  }
  requireNonNegativeInteger(cert.allowances, "certificate.allowances");
  requireNonNegativeInteger(
    cert.estimatedDeductionAllowances,
    "certificate.estimatedDeductionAllowances"
  );
  requireNonNegativeInteger(cert.additionalWithholdingCents, "certificate.additionalWithholdingCents");
}

/** Column of Tables 1 and 3 for the DE 4 status and regular allowances. */
function deductionColumn(status, regularAllowances) {
  if (status === "S") return "single";
  if (status === "H") return "headOfHousehold";
  return regularAllowances >= 2 ? "marriedTwoOrMore" : "marriedZeroOrOne";
}

/**
 * Tables 2 and 4 print allowances 0-10. Above 10 the guide says to multiply the amount
 * for one allowance by the number claimed.
 */
function allowanceAmount(table, count) {
  if (count < table.length) return D(table[count]);
  return D(table[1]).times(count);
}

/**
 * Tables 5-28: "If the taxable income is over A but not over B, the computed tax is
 * rate x (taxable income - A) plus C". The product is rounded to the cent before the
 * accumulated amount is added, as in the guide's examples.
 */
function taxFromRateTable(taxableIncome, rows) {
  const amount = D(taxableIncome);
  if (amount.lte(0)) return { tax: Dec.zero(), row: null };
  for (const row of rows) {
    if (row.upTo === null || amount.lte(row.upTo)) {
      const marginal = amount.minus(row.over).times(row.rate).round(2);
      return { tax: marginal.plus(row.base), row };
    }
  }
  throw new RangeError("tax rate table has no open-ended top row");
}

function money(value) {
  return D(value).toFixed(2);
}

function buildAssumptions(params, input, cert, method, periodName) {
  const supplied = input.certificate || {};
  const assumptions = [];
  if (!Object.hasOwn(supplied, "stateFilingStatus")) {
    const reason = {
      single: "wizard status single",
      marriedJoint:
        "wizard status married filing jointly, treated as one income in the household (spouse does not claim separately)",
      marriedSeparate:
        "wizard status married filing separately; the DE 4 has no separate box, and its Worksheet B gives married filing separately the single standard deduction",
      headOfHousehold: "wizard status head of household",
    }[input.filingStatus];
    assumptions.push(
      `DE 4 filing status assumed "${DE4_STATUS_LABEL[cert.stateFilingStatus]}" (${reason}).`
    );
  }
  if (!Object.hasOwn(supplied, "allowances")) {
    const spouse = input.filingStatus === "marriedJoint" ? 1 : 0;
    const blind = blindnessAllowances(params, input.filingStatus, input.age65OrBlindCount);
    const parts = ["1 for the employee"];
    if (spouse) parts.push("1 for the spouse");
    if (input.dependents) parts.push(`${input.dependents} for dependents`);
    if (blind) parts.push(`${blind} for blindness`);
    assumptions.push(
      `DE 4 line 1a regular withholding allowances assumed ${cert.allowances}: ${parts.join(", ")} (Worksheet A).`
    );
    if (input.age65OrBlindCount > 0) {
      assumptions.push(
        `The DE 4 gives an allowance for blindness but none for age 65 or over. Of the ${input.age65OrBlindCount} age-65/blind exemption(s) entered, ${blind} counted as blindness allowance(s) (limit ${spouse ? "two with a spouse" : "one without a spouse"}).`
      );
    }
  }
  if (!Object.hasOwn(supplied, "estimatedDeductionAllowances")) {
    assumptions.push("No additional allowances for estimated deductions (DE 4 line 1b).");
  }
  if (
    !Object.hasOwn(supplied, "additionalWithholdingCents") &&
    !Object.hasOwn(supplied, "exempt")
  ) {
    assumptions.push(
      "No additional withholding, not exempt, California resident working in California."
    );
  }
  assumptions.push(
    method === "annualized"
      ? "EDD Method B computed on the annual tables and prorated to the payroll period (the alternative shown in Examples E and F)."
      : `EDD Method B computed with the ${periodName} payroll period tables (Steps 1-5).`
  );
  return assumptions;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const cert = { ...defaultCertificate(params, input), ...(input.certificate || {}) };
  validateCertificate(cert);

  const method = params.calculationMethod;
  if (!METHODS.includes(method)) {
    throw new RangeError(`params.calculationMethod must be one of ${METHODS.join(", ")}`);
  }
  const period = params.payrollPeriods[input.payPeriodsPerYear];
  if (!period) {
    throw new RangeError(`no California tables for ${input.payPeriodsPerYear} pay periods a year`);
  }
  const status = cert.stateFilingStatus;
  const column = deductionColumn(status, cert.allowances);
  const wages = Dec.fromCents(input.periodWagesCents);
  const assumptions = buildAssumptions(params, input, cert, method, period.name);

  const detail = {
    method,
    payrollPeriod: period.name,
    de4FilingStatus: status,
    regularAllowances: String(cert.allowances),
    estimatedDeductionAllowances: String(cert.estimatedDeductionAllowances),
    table1And3Column: column,
    grossWages: money(wages),
    lowIncomeExemption: money(period.lowIncomeExemption[column]),
  };

  if (cert.exempt) {
    detail.exempt = "true";
    detail.withholding = money(0);
    return result(Dec.zero(), detail, { assumptions, localComponents: [] });
  }

  // Step 1: low income exemption, tested on the wages of the payroll period.
  const lowIncomeExempt = wages.lte(period.lowIncomeExemption[column]);
  detail.lowIncomeExempt = String(lowIncomeExempt);

  let tax = Dec.zero();
  if (!lowIncomeExempt) {
    if (method === "annualized") {
      const annual = params.payrollPeriods[1];
      const annualWages = annualize(input.periodWagesCents, input.payPeriodsPerYear);
      const estimatedDeduction = allowanceAmount(
        annual.estimatedDeduction,
        cert.estimatedDeductionAllowances
      );
      const standardDeduction = D(annual.standardDeduction[column]);
      const taxableIncome = annualWages.minus(estimatedDeduction).minus(standardDeduction);
      const { tax: computedTax, row } = taxFromRateTable(taxableIncome, annual.taxRateTables[status]);
      const credit = allowanceAmount(annual.exemptionAllowanceCredit, cert.allowances);
      const annualTax = computedTax.minus(credit).floorZero();
      tax = deannualize(annualTax, input.payPeriodsPerYear).round(2);
      Object.assign(detail, {
        annualWages: money(annualWages),
        estimatedDeduction: money(estimatedDeduction),
        standardDeduction: money(standardDeduction),
        taxableIncome: money(taxableIncome),
        taxRateTable: annual.sourceTables[status],
        bracketOver: row ? money(row.over) : money(0),
        bracketRate: row ? String(row.rate) : "0",
        bracketPlus: row ? money(row.base) : money(0),
        computedTax: money(computedTax),
        exemptionAllowanceCredit: money(credit),
        annualTax: money(annualTax),
      });
    } else {
      const estimatedDeduction = allowanceAmount(
        period.estimatedDeduction,
        cert.estimatedDeductionAllowances
      );
      const standardDeduction = D(period.standardDeduction[column]);
      const taxableIncome = wages.minus(estimatedDeduction).minus(standardDeduction);
      const { tax: computedTax, row } = taxFromRateTable(taxableIncome, period.taxRateTables[status]);
      const credit = allowanceAmount(period.exemptionAllowanceCredit, cert.allowances);
      tax = computedTax.minus(credit).floorZero().round(2);
      Object.assign(detail, {
        estimatedDeduction: money(estimatedDeduction),
        standardDeduction: money(standardDeduction),
        taxableIncome: money(taxableIncome),
        taxRateTable: period.sourceTables[status],
        bracketOver: row ? money(row.over) : money(0),
        bracketRate: row ? String(row.rate) : "0",
        bracketPlus: row ? money(row.base) : money(0),
        computedTax: money(computedTax),
        exemptionAllowanceCredit: money(credit),
      });
    }
  }

  // DE 4 line 2: additional amount each pay period. Never more than the wages paid.
  const additional = Dec.fromCents(cert.additionalWithholdingCents);
  const withholding = Dec.min(tax.plus(additional), wages);
  detail.taxBeforeAdditional = money(tax);
  detail.additionalWithholding = money(additional);
  detail.withholding = money(withholding);

  return result(withholding, detail, { assumptions, localComponents: [] });
}

module.exports = { compute, defaultCertificate };
