"use strict";

// Arkansas state income tax withholding: the Department of Finance and
// Administration's "Withholding Tax Formula Method".
//
//   1. Annual gross pay = period pay x pay periods per year.
//   2. Net taxable income = annual gross pay - standard deduction.
//      Below $100,001 the income is looked up at the $50 midrange of its $100
//      bracket ($23,054 -> $23,050); at $100,001 and over the exact figure is used.
//   3. Annual gross tax = income x bracket percent - bracket "minus" amount,
//      rounded to the nearest whole dollar ($495.73 -> $496).
//   4. Annual personal tax credits = exemptions on Form AR4EC x credit amount.
//   5. Annual net tax = annual gross tax - personal credits.
//   6. Withholding = annual net tax / pay periods per year.
//
// Every number (standard deduction, credit, midrange limit, bracket table) lives in
// the rule pack. The separate Low Income Tax Tables (Form AR4EC line 5) exist only as
// wage-bracket tables and are not applied here.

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
 * Form AR4EC line 1: (a) yourself = 1, (b) yourself and spouse = 2, (c) head of
 * household = 2; line 2: one per child or dependent; line 3: total exemptions.
 * The form has no age-65 / blind exemption.
 */
function defaultCertificate(params, { filingStatus, dependents }) {
  const line1 = filingStatus === "marriedJoint" || filingStatus === "headOfHousehold" ? 2 : 1;
  return {
    exemptions: line1 + dependents,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** Step 2 lookup figure: $50 midrange of the $100 bracket below the limit, exact figure at and above it. */
function lookupIncome(netTaxableIncome, params) {
  if (netTaxableIncome.gte(params.exactIncomeFrom)) return netTaxableIncome;
  const step = D(params.midrangeStep);
  return netTaxableIncome.div(step).round(0, "down").times(step).plus(step.div(2));
}

/** Row of the formula bracket table whose range holds the lookup income. */
function selectRow(income, brackets) {
  let selected = null;
  for (const row of brackets) {
    if (income.gte(row.from)) selected = row;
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
    const line1 = {
      single: "1 for the employee (line 1a)",
      marriedJoint: "2 for the employee and spouse (line 1b)",
      marriedSeparate: "1 for the employee (line 1a, spouse files separately)",
      headOfHousehold: "2 for head of household (line 1c)",
    }[input.filingStatus];
    assumptions.push(
      `Form AR4EC exemptions defaulted to ${exemptions}: ${line1} and ${input.dependents} for dependents (line 2).`
    );
  }
  if (input.age65OrBlindCount > 0) {
    assumptions.push(
      "Form AR4EC has no age-65 or blind exemption, so those exemptions do not change Arkansas withholding."
    );
  }
  assumptions.push(
    "Arkansas regular formula method used. The Low Income Tax Tables (Form AR4EC line 5) are not applied."
  );
  assumptions.push(
    "The Arkansas formula rounds the annual gross tax to the nearest whole dollar. The per-period amount is rounded to the nearest cent."
  );

  const periods = input.payPeriodsPerYear;
  const annualGrossPay = annualize(input.periodWagesCents, periods);

  if (cert.exempt === true) {
    assumptions.push("Employee is exempt from Arkansas withholding, so nothing is withheld.");
    return result(
      Dec.zero(),
      {
        method: "Arkansas formula method",
        payPeriodsPerYear: String(periods),
        annualGrossPay: annualGrossPay.toString(),
        exempt: "true",
      },
      { assumptions, localComponents: [] }
    );
  }

  const netTaxableIncome = annualGrossPay.minus(params.standardDeduction);
  let incomeUsed = Dec.zero();
  let row = null;
  let grossTaxUnrounded = Dec.zero();
  if (netTaxableIncome.gt(0)) {
    incomeUsed = lookupIncome(netTaxableIncome, params);
    row = selectRow(incomeUsed, params.brackets);
    if (row) grossTaxUnrounded = incomeUsed.times(row.rate).minus(row.minus).floorZero();
  }
  const annualGrossTax = grossTaxUnrounded.roundToDollar("half-up");
  const personalCredits = D(params.personalCreditPerExemption).times(exemptions);
  const annualNetTax = annualGrossTax.minus(personalCredits).floorZero();
  const perPeriod = deannualize(annualNetTax, periods).round(2, "half-up");
  const total = perPeriod.plus(Dec.fromCents(additionalCents));

  return result(
    total,
    {
      method: "Arkansas formula method",
      payPeriodsPerYear: String(periods),
      annualGrossPay: annualGrossPay.toString(),
      standardDeduction: String(params.standardDeduction),
      netTaxableIncome: netTaxableIncome.toString(),
      incomeUsedForTax: incomeUsed.toString(),
      bracketFrom: row ? String(row.from) : "0",
      bracketRate: row ? String(row.rate) : "0",
      bracketMinus: row ? String(row.minus) : "0",
      annualGrossTaxBeforeRounding: grossTaxUnrounded.toString(),
      annualGrossTax: annualGrossTax.toString(),
      exemptions: String(exemptions),
      personalCredits: personalCredits.toString(),
      annualNetTax: annualNetTax.toString(),
      perPeriodWithholding: perPeriod.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
