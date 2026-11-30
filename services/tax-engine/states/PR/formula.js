"use strict";

// Puerto Rico income tax withholding on wages (Departamento de Hacienda).
//
// Official method: the percentage method of the employer's guide "Withholding of
// Income Tax at Source on Wages - Employer's Guide" (Retención en el origen de la
// contribución sobre ingresos en el caso de salarios - Instrucciones a los patronos):
//
//   1. Withholding exemption for the payroll period (Appendix 1) =
//        personal exemption claimed on Form 499 R-4.1 Part A (complete / half / none)
//      + additional exemption for veterans, if claimed
//      + number of dependents x amount for each dependent (Part B)
//      + number of dependents under joint custody / optional computation / married
//        filing separately x the half amount
//      + number of allowances based on deductions x amount for each allowance (Part C)
//   2. "Amount of wages" = wages of the payroll period - withholding exemption.
//   3. Tax = percentage of the Appendix 2 table for that payroll period x amount of
//      wages, less the amount printed in the same row ("Less (Appendix 2)").
//   4. Add any additional withholding elected in Part D.
//
// The guide prints a separate exemption row and percentage table for each payroll
// period (weekly, biweekly, semimonthly, monthly, quarterly, semiannual, annual, daily
// or miscellaneous), so nothing is annualized: each pay frequency uses its own row.
//
// Year-independent: every number comes from the rule pack (params).

const { D, Dec, normalizeInput, result } = require("../_lib");

const PERSONAL_EXEMPTIONS = Object.freeze([
  "individualComplete",
  "marriedComplete",
  "marriedHalf",
  "none",
]);

const PERSONAL_EXEMPTION_LABELS = Object.freeze({
  individualComplete: "individual taxpayer, complete personal exemption",
  marriedComplete: "married filing jointly, complete personal exemption",
  marriedHalf: "married, half of the personal exemption",
  none: "no personal exemption",
});

function wholeNumber(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`PR certificate.${name} must be a nonnegative whole number, got ${value}`);
  }
  return value;
}

/**
 * Form 499 R-4.1 values assumed when the wizard supplies only the three facts.
 *
 *   Part A (personal exemption)
 *     single, headOfHousehold -> "individualComplete": Puerto Rico has no head-of-household
 *       status; an unmarried person is an "individual taxpayer" and claims the complete
 *       personal exemption.
 *     marriedJoint            -> "marriedComplete": one job in the household, so this spouse
 *       claims the couple's complete personal exemption (the other spouse would mark "None").
 *     marriedSeparate         -> "marriedHalf": the couple has one personal exemption; a spouse
 *       filing a separate return takes half of it.
 *   Part B (dependents)
 *     One exemption per dependent at the full amount, except marriedSeparate, where
 *     Appendix 1 gives the half amount ("optional computation, joint custody or married
 *     filing separately").
 *   Part C (allowances based on deductions): 0. Part D (additional withholding): none.
 *   No veteran exemption, no age 16-26 exemption, no Military Spouses Residency Relief Act
 *   election. The certificate has no age-65 / blind exemption, so that count is not used.
 */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  void params;
  void age65OrBlindCount;
  let personalExemption = "individualComplete";
  if (filingStatus === "marriedJoint") personalExemption = "marriedComplete";
  else if (filingStatus === "marriedSeparate") personalExemption = "marriedHalf";
  const halfDependents = filingStatus === "marriedSeparate";
  return {
    personalExemption,
    veteran: false,
    dependents: halfDependents ? 0 : dependents,
    dependentsHalf: halfDependents ? dependents : 0,
    allowances: 0,
    additionalWithholdingCents: 0,
    youthExemption: false,
    exempt: false,
  };
}

function selectRow(table, amountOfWages) {
  for (const row of table) {
    if (row.upTo === null || row.upTo === undefined || amountOfWages.lte(row.upTo)) return row;
  }
  return table[table.length - 1];
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };

  if (!PERSONAL_EXEMPTIONS.includes(cert.personalExemption)) {
    throw new TypeError(
      `PR certificate.personalExemption must be one of ${PERSONAL_EXEMPTIONS.join(", ")}, got ${cert.personalExemption}`
    );
  }
  const dependents = wholeNumber(cert.dependents, "dependents");
  const dependentsHalf = wholeNumber(cert.dependentsHalf, "dependentsHalf");
  const allowances = wholeNumber(cert.allowances, "allowances");
  const additionalWithholdingCents = wholeNumber(
    cert.additionalWithholdingCents,
    "additionalWithholdingCents"
  );

  const period = params.payrollPeriods[input.payPeriodsPerYear];
  const exemptionRow = params.exemptions[period];
  const table = params.percentageTables[period];
  if (!period || !exemptionRow || !table) {
    throw new TypeError(`PR rule pack has no tables for ${input.payPeriodsPerYear} pay periods a year`);
  }

  const assumptions = [];
  const defaulted = ["personalExemption", "dependents", "dependentsHalf", "allowances"].filter(
    (key) => supplied[key] === undefined
  );
  if (defaulted.length > 0) {
    assumptions.push(
      `Form 499 R-4.1 not supplied in full (defaulted: ${defaulted.join(", ")}): used Part A = ` +
        `${PERSONAL_EXEMPTION_LABELS[cert.personalExemption]}; Part B = ${dependents} dependent(s) at the full ` +
        `amount and ${dependentsHalf} at the half amount; Part C = ${allowances} allowance(s) based on deductions.`
    );
  }
  if (supplied.personalExemption === undefined) {
    if (input.filingStatus === "headOfHousehold") {
      assumptions.push(
        "Puerto Rico has no head-of-household status: the employee is treated as an individual taxpayer."
      );
    }
    if (input.filingStatus === "marriedJoint") {
      assumptions.push(
        "Married filing jointly with one job in the household: this spouse claims the couple's complete personal exemption."
      );
    }
    if (input.filingStatus === "marriedSeparate") {
      assumptions.push(
        "Married filing separately: half of the couple's personal exemption and the half amount for each dependent (Appendix 1)."
      );
    }
  }
  if (input.age65OrBlindCount > 0) {
    assumptions.push(
      "Form 499 R-4.1 has no age-65 or blind exemption: that count does not change Puerto Rico withholding."
    );
  }
  if (period === "daily") {
    assumptions.push(
      "Daily pay period: used the guide's \"Daily or Miscellaneous\" row and table, for one day of wages."
    );
  }

  const wages = Dec.fromCents(input.periodWagesCents);

  // Wages of a resident aged 16 to 26 are exempt up to the yearly limit when the employee
  // completes that part of the certificate; only the wages above the limit are subject.
  let youthExemptWages = Dec.zero();
  if (cert.youthExemption) {
    const remaining = D(params.youthExemptWagesPerYear)
      .minus(Dec.fromCents(input.ytdWagesCents))
      .floorZero();
    youthExemptWages = Dec.min(wages, remaining);
    assumptions.push(
      `Age 16 to 26 exemption claimed on Form 499 R-4.1: the first $${params.youthExemptWagesPerYear} of ` +
        "wages in the year (all employers together) is not subject to withholding."
    );
  }
  const wagesSubject = wages.minus(youthExemptWages);

  const personalExemption =
    cert.personalExemption === "none" ? Dec.zero() : D(exemptionRow[cert.personalExemption]);
  const veteranExemption = cert.veteran ? D(exemptionRow.veteran) : Dec.zero();
  const dependentsExemption = D(exemptionRow.dependent)
    .times(dependents)
    .plus(D(exemptionRow.dependentHalf).times(dependentsHalf));
  const allowanceExemption = D(exemptionRow.allowance).times(allowances);
  const withholdingExemption = personalExemption
    .plus(veteranExemption)
    .plus(dependentsExemption)
    .plus(allowanceExemption);

  const amountOfWages = wagesSubject.minus(withholdingExemption).floorZero();
  const row = selectRow(table, amountOfWages);
  const rounding = params.percentageProductRounding;
  const percentageProduct = amountOfWages.times(row.rate).round(rounding.places, rounding.mode);
  const tax = percentageProduct.minus(row.minus).floorZero();

  let withholding = tax;
  if (cert.exempt) {
    withholding = Dec.zero();
    assumptions.push(
      "Employee elected the Military Spouses Residency Relief Act on Form 499 R-4.1: no Puerto Rico income tax withheld."
    );
  } else if (input.periodWagesCents > 0 && additionalWithholdingCents > 0) {
    // Part D amount is withheld on top of the table tax; never more than the pay itself.
    withholding = Dec.min(tax.plus(Dec.fromCents(additionalWithholdingCents)), wages);
  }

  return result(
    withholding,
    {
      method: "Hacienda Employer's Guide percentage method (Appendix 1 and Appendix 2)",
      payrollPeriod: period,
      wages: wages.toFixed(2),
      youthExemptWages: youthExemptWages.toFixed(2),
      wagesSubjectToWithholding: wagesSubject.toFixed(2),
      personalExemptionClaimed: cert.personalExemption,
      personalExemption: personalExemption.toFixed(2),
      veteranExemption: veteranExemption.toFixed(2),
      dependents: String(dependents),
      dependentsHalf: String(dependentsHalf),
      dependentsExemption: dependentsExemption.toFixed(2),
      allowances: String(allowances),
      allowanceExemption: allowanceExemption.toFixed(2),
      withholdingExemption: withholdingExemption.toFixed(2),
      amountOfWages: amountOfWages.toFixed(2),
      percentage: D(row.rate).toString(),
      percentageProduct: percentageProduct.toFixed(2),
      lessAppendix2: D(row.minus).toFixed(2),
      tax: tax.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalWithholdingCents).toFixed(2),
      exempt: String(Boolean(cert.exempt)),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
