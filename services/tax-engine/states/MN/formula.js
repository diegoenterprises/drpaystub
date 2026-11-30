"use strict";

// Minnesota income tax withholding.
//
// Official method: Minnesota Department of Revenue, Minnesota Income Tax Withholding
// Instruction Booklet and Tax Tables, "Computer Formula" (page 34 of the booklet):
//
//   1. Total wages for one payroll period.
//   2. Multiply by the number of payroll periods in a year -> annual wage.
//      The formula's own list is 360 for daily, 52 weekly, 26 every two weeks,
//      24 twice a month, 12 monthly (the booklet's "paid every day" tables are built
//      on 360 too), so a daily payroll period uses 360, not 260.
//   3. Multiply the number of withholding allowances (Form W-4MN) by the annual
//      allowance amount.
//   4. Subtract step 3 from step 2.
//   5. Apply the single or married chart: (step 4 - "subtract" amount) x rate + "add".
//   6. Divide by the number of payroll periods used in step 2. The formula says
//      "You may round the amount to the nearest dollar"; the booklet's wage-bracket
//      tables are whole dollars ("round total to the nearest whole dollar"). The
//      rule pack switches the rounding on, so results equal the published tables.
//
// Form W-4MN line 2 (additional withholding per pay period) is added afterwards.
//
// Year-independent: every number comes from the rule pack (params).

const { D, Dec, normalizeInput, result, taxFromExcessTable } = require("../_lib");

// Wizard filing status -> Form W-4MN marital status / chart.
//   marriedSeparate: W-4MN has no such box; "Married, but withhold at higher Single
//     rate" is used (single chart).
//   headOfHousehold: unmarried, so the "Single" box (single chart) plus line E.
const WIZARD_CHART = Object.freeze({
  single: "single",
  marriedJoint: "married",
  marriedSeparate: "single",
  headOfHousehold: "single",
});

function wholeNumber(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`MN certificate.${name} must be a nonnegative whole number, got ${value}`);
  }
  return value;
}

/**
 * Form W-4MN values assumed when the wizard supplies only the three facts
 * (Section 1 of the form, one job in the household):
 *   A  1  no one else can claim the employee as a dependent
 *   B  1  single with one job, or married with one job and a spouse who does not
 *         work (not claimed for marriedSeparate, whose spouse is presumed to have
 *         separate income)
 *   C  1  married (marriedJoint and marriedSeparate)
 *   D     number of dependents
 *   E  1  head of household
 *   F     total = line 1 "Minnesota Allowances"
 * Form W-4MN has no allowance for age 65 or over / blindness, so
 * age65OrBlindCount does not change the certificate.
 */
function defaultCertificate(params, { filingStatus, dependents }) {
  const a = 1;
  const b = filingStatus === "marriedSeparate" ? 0 : 1;
  const c = filingStatus === "marriedJoint" || filingStatus === "marriedSeparate" ? 1 : 0;
  const e = filingStatus === "headOfHousehold" ? 1 : 0;
  return {
    stateFilingStatus: WIZARD_CHART[filingStatus],
    allowances: a + b + c + dependents + e,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };
  const assumptions = [];

  const chart = params.charts[cert.stateFilingStatus];
  if (!chart) {
    throw new TypeError(
      `MN certificate.stateFilingStatus must be one of ${Object.keys(params.charts).join(", ")}`
    );
  }
  const allowances = wholeNumber(cert.allowances, "allowances");
  const additionalWithholdingCents = wholeNumber(
    cert.additionalWithholdingCents,
    "additionalWithholdingCents"
  );

  if (supplied.stateFilingStatus === undefined) {
    const box = {
      single: '"Single" (single chart)',
      marriedJoint: '"Married" (married chart)',
      marriedSeparate: '"Married, but withhold at higher Single rate" (single chart; Form W-4MN has no married-filing-separately box)',
      headOfHousehold: '"Single" with the head-of-household allowance on line E (single chart)',
    }[input.filingStatus];
    assumptions.push(`Form W-4MN marital status not supplied: ${input.filingStatus} mapped to ${box}.`);
  }
  if (supplied.allowances === undefined) {
    assumptions.push(
      `Form W-4MN allowances not supplied: used ${allowances} = Section 1 with one job in the household ` +
        "(A: 1 for the employee; B: 1 for a single job, not claimed when married filing separately; " +
        "C: 1 if married; D: 1 per dependent; E: 1 for head of household)."
    );
    if (input.age65OrBlindCount > 0) {
      assumptions.push(
        "Form W-4MN has no allowance for age 65 or over / blindness; those exemptions do not change Minnesota withholding " +
          "(the additional standard deduction can only add allowances through the form's optional worksheet)."
      );
    }
  }

  // Step 2: number of payroll periods (daily = 360 in the Minnesota formula and tables).
  const override = params.payrollPeriodsPerYear && params.payrollPeriodsPerYear[String(input.payPeriodsPerYear)];
  const payrollPeriods = override || input.payPeriodsPerYear;
  if (override) {
    assumptions.push(
      `Daily payroll period: the Minnesota computer formula and daily tables annualize with ${payrollPeriods} payroll periods a year.`
    );
  }

  const wages = Dec.fromCents(input.periodWagesCents);
  const annualWages = wages.times(payrollPeriods); // steps 1-2
  const allowanceTotal = D(params.allowanceAmount).times(allowances); // step 3
  const taxableAnnual = annualWages.minus(allowanceTotal).floorZero(); // step 4
  const annualTax = taxFromExcessTable(taxableAnnual, chart); // step 5
  const unroundedTax = annualTax.div(payrollPeriods); // step 6
  const tax = params.roundToWholeDollar
    ? unroundedTax.roundToDollar("half-up")
    : unroundedTax.round(2, "half-up");

  let withholding = tax;
  if (cert.exempt) {
    withholding = Dec.zero();
    assumptions.push("Employee claims exemption from Minnesota withholding on Form W-4MN Section 2: nothing withheld.");
  } else if (input.periodWagesCents > 0 && additionalWithholdingCents > 0) {
    // Form W-4MN line 2; never withhold more than the pay itself.
    withholding = Dec.min(tax.plus(Dec.fromCents(additionalWithholdingCents)), wages);
  }

  return result(
    withholding,
    {
      method: "Minnesota withholding computer formula (annualized)",
      wages: wages.toFixed(2),
      payrollPeriodsPerYear: String(payrollPeriods),
      annualWages: annualWages.toFixed(2),
      chart: cert.stateFilingStatus,
      allowances: String(allowances),
      allowanceAmount: D(params.allowanceAmount).toString(),
      allowanceTotal: allowanceTotal.toFixed(2),
      taxableAnnual: taxableAnnual.toFixed(2),
      annualTax: annualTax.toString(),
      unroundedTax: unroundedTax.toString(),
      rounding: params.roundToWholeDollar ? "nearest whole dollar" : "nearest cent",
      tax: tax.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalWithholdingCents).toFixed(2),
      exempt: String(Boolean(cert.exempt)),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
