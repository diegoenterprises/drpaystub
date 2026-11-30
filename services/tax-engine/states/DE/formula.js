"use strict";

// Delaware personal income tax withholding.
//
// Official method: Division of Revenue, "Withholding of Delaware Income Tax,
// Regulations, Employer's Duties, and Withholding Tables", Section 17
// "Computing Withholding Taxes" (the approved annualized formula):
//
//   1. Annualize the gross pay: daily gross x 300, weekly x 52, bi-weekly x 26,
//      semi-monthly x 24, monthly x 12.
//   2. Subtract the standard deduction for the employee's status
//      (single, married filing jointly, married filing separately).
//   3. The result is taxable income.
//   4. Compute the tax on taxable income from the Tax Computation Table.
//   5. Multiply the number of personal exemptions (allowances) by the
//      personal credit.
//   6. Subtract the credits from the tax: annual tax liability.
//   7. Divide by the number of pay periods used in step 1.
//
// Section 17 names only daily, weekly, bi-weekly, semi-monthly and monthly
// periods. Quarterly, semiannual and annual pay is annualized with its own
// number of pay periods (4, 2, 1); daily pay uses 300, as Section 17 says.
//
// Rounding: the regulations state no rule; all twelve official per-period
// results in Section 17 are the annual liability divided by the pay periods and
// rounded to the nearest cent, half up ($339.00 / 24 = $14.125 prints $14.13).
//
// Year-independent: every number comes from the rule pack (params).

const { D, Dec, normalizeInput, requireNonNegativeInteger, result, taxFromExcessTable } = require("../_lib");

const WITHHOLDING_STATUS_LABEL = Object.freeze({
  single: "single",
  marriedJoint: "married filing jointly",
  marriedSeparate: "married filing separately",
});

/**
 * Form DE-W4 values assumed when the wizard supplies only the three facts.
 *   Line 3 marital status has two boxes, Single and Married. Section 17 gives a
 *   married employee the joint standard deduction when filing jointly and the
 *   single amount when filing separately; an unmarried head of household checks
 *   Single.
 *   Line 4 (allowances, DE-W4R worksheet line G): line A 1 for the employee,
 *   line B 1 for the spouse when married filing jointly (one job in the
 *   household), line D 1 per dependent, lines E/F 1 per age-65-or-over / blind
 *   exemption.
 *   Line 5: no additional withholding.
 */
function defaultCertificate(params, { filingStatus, dependents = 0, age65OrBlindCount = 0 }) {
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    withholdingStatus: params.withholdingStatusByFilingStatus[filingStatus],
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

  const withholdingStatus = cert.withholdingStatus;
  if (!Object.prototype.hasOwnProperty.call(params.standardDeduction, withholdingStatus)) {
    throw new TypeError(
      `DE certificate.withholdingStatus must be one of ${Object.keys(params.standardDeduction).join(", ")}, ` +
        `got ${withholdingStatus}`
    );
  }
  const allowances = requireNonNegativeInteger(cert.allowances, "DE certificate.allowances");
  const additionalCents = requireNonNegativeInteger(
    cert.additionalWithholdingCents ?? 0,
    "DE certificate.additionalWithholdingCents"
  );

  const periods = input.payPeriodsPerYear;
  const annualizationFactor = params.annualizationFactors[periods] ?? periods;

  const assumptions = [];
  if (supplied.withholdingStatus === undefined) {
    assumptions.push(
      input.filingStatus === "headOfHousehold"
        ? "Form DE-W4 has only Single and Married boxes: head of household is withheld as Single " +
            `(standard deduction $${params.standardDeduction.single}).`
        : `Withheld as ${WITHHOLDING_STATUS_LABEL[withholdingStatus]} ` +
            `(standard deduction $${params.standardDeduction[withholdingStatus]}).`
    );
  }
  if (supplied.allowances === undefined) {
    assumptions.push(
      `Form DE-W4 Line 4 taken as ${allowances} allowance(s): 1 for the employee, 1 for the spouse when ` +
        "married filing jointly (one job in the household), 1 per dependent and 1 per age-65-or-over / blind " +
        "exemption. The second allowance the DE-W4 worksheet gives a person aged 60 or over is not assumed."
    );
  }
  if (annualizationFactor !== periods) {
    assumptions.push(
      `Daily pay is annualized by ${annualizationFactor} and the annual tax divided by ${annualizationFactor}, ` +
        "as Section 17 of the Delaware withholding regulations directs."
    );
  }
  if (!params.listedPayPeriods.includes(periods)) {
    assumptions.push(
      `Section 17 does not list this pay period: wages were annualized with ${annualizationFactor} pay period(s) a year.`
    );
  }
  assumptions.push(
    "Resident employee working in Delaware. The City of Wilmington earned income tax is separate and is not part of this figure."
  );

  // Step 1: annualized gross wages.
  const wages = Dec.fromCents(input.periodWagesCents);
  const annualWages = wages.times(annualizationFactor);
  // Steps 2-3: taxable income.
  const standardDeduction = D(params.standardDeduction[withholdingStatus]);
  const taxableIncome = annualWages.minus(standardDeduction).floorZero();
  // Step 4: tax from the Tax Computation Table.
  const annualTax = taxFromExcessTable(taxableIncome, params.taxTable);
  // Steps 5-6: personal credits.
  const personalCredits = D(params.personalCredit).times(allowances);
  const annualLiability = annualTax.minus(personalCredits).floorZero();
  // Step 7: amount for the pay period, to the cent.
  const perPeriodUnrounded = annualLiability.div(annualizationFactor);
  const tax = perPeriodUnrounded.round(2, "half-up");

  const detail = {
    method: "Delaware withholding regulations Section 17 annualized formula",
    payPeriodsPerYear: String(periods),
    annualizationFactor: String(annualizationFactor),
    withholdingStatus,
    wages: wages.toFixed(2),
    annualWages: annualWages.toFixed(2),
    standardDeduction: standardDeduction.toFixed(2),
    taxableIncome: taxableIncome.toFixed(2),
    annualTax: annualTax.toString(),
    allowances: String(allowances),
    personalCredits: personalCredits.toFixed(2),
    annualLiability: annualLiability.toString(),
    perPeriodTaxUnrounded: perPeriodUnrounded.toString(),
    tax: tax.toFixed(2),
    additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
    exempt: cert.exempt === true ? "true" : "false",
  };

  if (cert.exempt === true) {
    assumptions.push("Employee is exempt from Delaware withholding: nothing withheld.");
    return result(Dec.zero(), detail, { assumptions, localComponents: [] });
  }

  let withholding = tax;
  if (input.periodWagesCents > 0 && additionalCents > 0) {
    // Form DE-W4 Line 5 is added after the formula; never withhold more than the pay itself.
    assumptions.push("Additional amount from Form DE-W4 Line 5 is added to the formula amount.");
    withholding = Dec.min(tax.plus(Dec.fromCents(additionalCents)), wages);
  }
  return result(withholding, detail, { assumptions, localComponents: [] });
}

module.exports = { compute, defaultCertificate };
