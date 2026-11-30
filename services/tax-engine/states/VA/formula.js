"use strict";

// Virginia employer income tax withholding.
//
// Official formula: Virginia Tax, "Formula for Computing Tax to be Withheld" (printed in
// the Income Tax Withholding Guide for Employers, Form 2614086, and on every edition of
// the Employer Withholding Tables):
//
//   G  = gross pay for pay period          P  = number of pay periods per year
//   A  = annualized gross pay (G x P)      T  = annualized taxable income
//   E1 = personal and dependent exemptions (Form VA-4 line 1(a))
//   E2 = age 65 and over & blind exemptions (Form VA-4 line 1(b))
//   W  = annualized tax to be withheld     W/H = tax to be withheld for pay period
//
//   1. (G)P - [standard deduction + (E1 x personal exemption) + (E2 x age/blind exemption)] = T
//   2. W = rate schedule applied to T
//   3. W / P = W/H
//
// P comes from the official "Pay Period Conversion Table (P)": Annual 1, Semiannual 2,
// Quarterly 4, Monthly 12, Semi-monthly 24, Bi-weekly 26, Weekly 52, Daily 300.
// Virginia does not distinguish filing statuses in its withholding formula.
//
// Rounding: the formula text has no rounding step. Virginia's own Daily and Weekly
// withholding tables are printed to the cent and equal W / P computed without any
// intermediate rounding, so the pay-period amount is rounded once, to the nearest cent.
// (The guide's worked example shows W in whole dollars; a rule pack can reproduce that
// presentation with roundAnnualTaxToDollar, which is off in the published packs.)

const {
  D,
  Dec,
  normalizeInput,
  requireNonNegativeInteger,
  result,
  taxFromExcessTable,
} = require("../_lib");

/** Certificate values assumed when the wizard supplies only the three facts (Form VA-4). */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    // Form VA-4 line 1(a): yourself, your spouse (when the spouse does not claim the
    // exemption on a certificate of his or her own) and your dependents.
    personalExemptions: 1 + spouse + (dependents || 0),
    // Form VA-4 line 1(b): age 65 or over and blindness exemptions.
    age65BlindExemptions: age65OrBlindCount || 0,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };
  const e1 = requireNonNegativeInteger(cert.personalExemptions, "certificate.personalExemptions");
  const e2 = requireNonNegativeInteger(
    cert.age65BlindExemptions,
    "certificate.age65BlindExemptions"
  );
  const additionalCents = requireNonNegativeInteger(
    cert.additionalWithholdingCents ?? 0,
    "certificate.additionalWithholdingCents"
  );

  // Pay Period Conversion Table (P): the engine's daily frequency (260) is P = 300.
  const conversion = params.payPeriodConversion || {};
  const periods = conversion[input.payPeriodsPerYear] ?? input.payPeriodsPerYear;

  const assumptions = [];
  if (supplied.personalExemptions === undefined) {
    assumptions.push(
      input.filingStatus === "marriedJoint"
        ? `Form VA-4 line 1(a) assumed: ${e1} personal exemptions (employee, spouse with no certificate of his or her own, and ${input.dependents} dependent(s)).`
        : `Form VA-4 line 1(a) assumed: ${e1} personal exemption(s) (employee and ${input.dependents} dependent(s)).`
    );
  }
  if (supplied.age65BlindExemptions === undefined && e2 > 0) {
    assumptions.push(
      `Form VA-4 line 1(b) assumed: ${e2} age 65 or over / blind exemption(s).`
    );
  }
  assumptions.push(
    "Virginia's withholding formula has no filing-status tables: the same standard deduction and rate schedule apply to every filing status."
  );
  if (periods !== input.payPeriodsPerYear) {
    assumptions.push(
      `Virginia's Pay Period Conversion Table sets P = ${periods} for this pay period, so wages are annualized and the tax is divided by ${periods}.`
    );
  }

  if (cert.exempt === true) {
    return result(
      0,
      { exempt: "true", payPeriodsUsed: String(periods) },
      {
        assumptions: [
          "Employee certified exemption from Virginia withholding on Form VA-4; nothing is withheld.",
        ],
        localComponents: [],
      }
    );
  }

  // Step 1: annualized taxable income.
  const annualGross = Dec.fromCents(input.periodWagesCents).times(periods);
  const exemptionAllowance = D(params.personalExemption)
    .times(e1)
    .plus(D(params.age65BlindExemption).times(e2));
  const totalDeductions = D(params.standardDeduction).plus(exemptionAllowance);
  const taxableIncome = annualGross.minus(totalDeductions).floorZero();

  // Step 2: annualized tax.
  const annualTaxExact = taxFromExcessTable(taxableIncome, params.rateSchedule);
  const annualTax = params.roundAnnualTaxToDollar ? annualTaxExact.roundToDollar() : annualTaxExact;

  // Step 3: tax for the pay period, rounded once to the cent.
  const periodTax = annualTax.div(periods).round(2);
  const withholding = periodTax.plus(Dec.fromCents(additionalCents));

  if (additionalCents > 0) {
    assumptions.push("Additional withholding requested on Form VA-4 is added to the formula amount.");
  }

  return result(
    withholding,
    {
      payPeriodsUsed: String(periods),
      annualGrossPay: annualGross.toString(),
      standardDeduction: D(params.standardDeduction).toString(),
      personalExemptions: String(e1),
      age65BlindExemptions: String(e2),
      exemptionAllowance: exemptionAllowance.toString(),
      annualTaxableIncome: taxableIncome.toString(),
      annualTax: annualTax.toString(),
      periodTax: periodTax.toString(),
      additionalWithholding: Dec.fromCents(additionalCents).toString(),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
