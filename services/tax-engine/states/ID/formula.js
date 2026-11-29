"use strict";

// Idaho income tax withholding.
//
// The Idaho State Tax Commission publishes three equivalent methods (tax.idaho.gov,
// "Computing Withholding"): Percentage Computation (EPB00744), Annualized Wage, and Wage
// Bracket (EPB00745). This module uses:
//
//   1. Percentage Computation with the chart printed for the payroll period:
//        wages - (allowances x one allowance from the ICTCAT for that period)
//        tax   = rate x (amount over the chart threshold for the withholding status)
//   2. Annualized Wage where the percentage charts cannot be applied as printed
//      (no chart for the payroll period, or allowances are claimed and the pack
//      carries only the annual allowance amount):
//        annual wages - (allowances x one annual allowance)
//        tax = rate x (amount over the annual threshold), divided by the pay periods
//
// Both round to the nearest whole dollar ("Round to the nearest whole dollar").
// Every number lives in the year pack (ID/2026.js). Nothing here is year-specific.

const { D, Dec, annualize, deannualize, normalizeInput, result } = require("../_lib");

const STATUS_LABEL = Object.freeze({
  single: "A (Single)",
  married: "B (Married)",
  marriedWithholdAtSingleRate: "C (Married, but withhold at Single rate)",
});

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus, dependents }) {
  // Form ID W-4 withholding status:
  //   A Single: single, and head of household
  //   B Married: married filing jointly with one job (spouse does not work)
  //   C Married, but withhold at Single rate: both spouses work, and married filing separately
  let stateFilingStatus = "single";
  if (filingStatus === "marriedJoint") stateFilingStatus = "married";
  else if (filingStatus === "marriedSeparate") stateFilingStatus = "marriedWithholdAtSingleRate";

  // Form ID W-4 line 1: number of qualifying children; head of household adds 2;
  // no allowance for the employee or the spouse.
  const allowances = dependents + (filingStatus === "headOfHousehold" ? 2 : 0);

  return {
    stateFilingStatus,
    allowances,
    additionalWithholdingCents: 0, // Form ID W-4 line 2
    exempt: false, // "Exempt" written on line 1
  };
}

function requireCount(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`certificate.${name} must be a nonnegative integer`);
  }
  return value;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const defaulted = (key) => supplied[key] === undefined || supplied[key] === null;
  const cert = { ...defaultCertificate(params, input) };
  for (const key of Object.keys(supplied)) {
    if (!defaulted(key)) cert[key] = supplied[key];
  }
  const periods = input.payPeriodsPerYear;
  const assumptions = [];

  if (!Object.prototype.hasOwnProperty.call(STATUS_LABEL, cert.stateFilingStatus)) {
    throw new TypeError(
      'certificate.stateFilingStatus must be "single", "married" or "marriedWithholdAtSingleRate"'
    );
  }
  const allowances = requireCount(cert.allowances ?? 0, "allowances");
  const additionalCents = requireCount(
    cert.additionalWithholdingCents ?? 0,
    "additionalWithholdingCents"
  );

  if (cert.exempt) {
    return result(
      0,
      { method: "exempt", payPeriodsPerYear: String(periods) },
      { assumptions: ['Form ID W-4 marked "Exempt": no Idaho income tax is withheld.'] }
    );
  }

  // Charts are printed for "Single persons (including head of household)" and "Married persons".
  const chartStatus = cert.stateFilingStatus === "married" ? "married" : "single";
  const annualAllowance = D(params.annualAllowance);
  const allowancesHaveValue = !annualAllowance.isZero();

  if (defaulted("stateFilingStatus")) {
    assumptions.push(
      `Form ID W-4 withholding status ${STATUS_LABEL[cert.stateFilingStatus]} assumed from the filing status.`
    );
    if (input.filingStatus === "marriedJoint") {
      assumptions.push(
        "Married filing jointly is treated as a one-job household (status B). If both spouses work, " +
          "Form ID W-4 status C applies and the single chart is used."
      );
    }
  }
  if (defaulted("allowances")) {
    if (allowancesHaveValue) {
      assumptions.push(
        `Form ID W-4 line 1 allowances assumed: ${allowances} ` +
          "(one per dependent, counted as a qualifying child age 16 or under, plus 2 for head of household; " +
          "none for the employee or spouse)."
      );
    }
    if (input.age65OrBlindCount > 0) {
      assumptions.push("Form ID W-4 has no allowance for age 65 or blindness: none applied.");
    }
  }
  if (!allowancesHaveValue) {
    assumptions.push(
      "Idaho withholding allowances are worth $0: the Idaho Child Tax Credit sunsetted " +
        "(Idaho Code section 63-3029L), so allowances do not change the amount."
    );
  }

  const gross = Dec.fromCents(input.periodWagesCents);
  const rate = D(params.rate);
  const chart = params.percentageCharts[periods];
  const perPeriodAllowance =
    params.allowancePerPeriod && params.allowancePerPeriod[periods] !== undefined
      ? D(params.allowancePerPeriod[periods])
      : null;

  let method;
  let threshold;
  let allowanceTotal;
  let subject;
  let unrounded;

  if (chart && (allowances === 0 || perPeriodAllowance !== null)) {
    // Percentage Computation method, chart for this payroll period.
    method = "percentage-computation";
    threshold = D(chart[chartStatus]);
    allowanceTotal = (perPeriodAllowance || Dec.zero()).times(allowances);
    subject = gross.minus(allowanceTotal).floorZero();
    unrounded = subject.minus(threshold).floorZero().times(rate);
  } else {
    // Annualized Wage method.
    method = "annualized-wage";
    threshold = D(params.percentageCharts[1][chartStatus]);
    allowanceTotal = annualAllowance.times(allowances);
    subject = annualize(input.periodWagesCents, periods).minus(allowanceTotal).floorZero();
    unrounded = deannualize(subject.minus(threshold).floorZero().times(rate), periods);
    assumptions.push(
      chart
        ? "Annualized Wage method used because allowances are claimed: only the annual value of " +
            "one Idaho withholding allowance is available for these tables."
        : `Annualized Wage method used: Idaho prints no percentage chart for ${periods} payroll periods a year.`
    );
  }

  const rounded = unrounded.roundToDollar("half-up");
  const total = rounded.plus(Dec.fromCents(additionalCents));

  return result(
    total,
    {
      method,
      payPeriodsPerYear: String(periods),
      chart: chartStatus,
      grossWages: gross.toString(),
      allowances: String(allowances),
      allowanceTotal: allowanceTotal.toString(),
      amountSubjectToWithholding: subject.toString(),
      threshold: threshold.toString(),
      rate: rate.toString(),
      unroundedWithholding: unrounded.toString(),
      roundedWithholding: rounded.toString(),
      additionalWithholding: Dec.fromCents(additionalCents).toString(),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
