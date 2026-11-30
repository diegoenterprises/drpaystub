"use strict";

// Missouri employer withholding: the Department of Revenue's annualized
// "Missouri Withholding Tax Formula" (Employer's Tax Guide, Form 4282).
//
//   1. Annual gross taxable income = period wages x pay periods in the year.
//   2. Missouri taxable income = annual gross - annual standard deduction for the
//      Form MO W-4 filing status.
//   3. Annual withholding = rate table applied to Missouri taxable income
//      (lowest bracket first; the full lower brackets are whole-dollar amounts
//      in the Department's own table).
//   4. Period withholding = annual withholding / pay periods, rounded to the
//      nearest whole dollar (1-49 cents down, 50-99 cents up).
//
// Missouri has no withholding allowances (Form MO W-4 has no allowance line),
// so dependents and age-65/blind counts do not enter the computation.
// Kansas City and St. Louis earnings taxes are city taxes administered by the
// cities, not by the Department of Revenue; they are not computed here.

const { D, Dec, annualize, deannualize, normalizeInput, result, taxFromExcessTable } = require("../_lib");

/** Form MO W-4 line 1 box that each wizard filing status maps to. */
const DEFAULT_STATUS = Object.freeze({
  single: "single",
  marriedJoint: "marriedSpouseDoesNotWork",
  marriedSeparate: "marriedFilingSeparate",
  headOfHousehold: "headOfHousehold",
});

const STATUS_LABEL = Object.freeze({
  single: "Single",
  marriedSpouseWorks: "Married (Spouse works)",
  marriedFilingSeparate: "Married Filing Separate",
  marriedSpouseDoesNotWork: "Married (Spouse does not work)",
  headOfHousehold: "Head of Household",
});

/** 32200 -> "32,200" (display only). */
function withThousands(amount) {
  return String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus }) {
  return {
    // Form MO W-4 line 1. One of the keys of params.standardDeduction:
    // "single", "marriedSpouseWorks", "marriedFilingSeparate",
    // "marriedSpouseDoesNotWork", "headOfHousehold".
    stateFilingStatus: DEFAULT_STATUS[filingStatus],
    additionalWithholdingCents: 0, // Form MO W-4 line 2
    reducedWithholdingCents: null, // Form MO W-4 line 3 (replaces the standard calculation)
    exempt: false, // Form MO W-4 line 4
  };
}

function nonNegativeCents(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`MO certificate ${name} must be a nonnegative integer number of cents, got ${value}`);
  }
  return value;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };

  const status = cert.stateFilingStatus;
  if (!Object.prototype.hasOwnProperty.call(params.standardDeduction, status)) {
    throw new TypeError(
      `MO certificate stateFilingStatus must be one of ${Object.keys(params.standardDeduction).join(", ")}, got ${status}`
    );
  }
  const additionalCents = nonNegativeCents(cert.additionalWithholdingCents ?? 0, "additionalWithholdingCents");
  const reducedCents =
    cert.reducedWithholdingCents === null || cert.reducedWithholdingCents === undefined
      ? null
      : nonNegativeCents(cert.reducedWithholdingCents, "reducedWithholdingCents");

  const assumptions = [];
  if (supplied.stateFilingStatus === undefined) {
    if (input.filingStatus === "marriedJoint") {
      assumptions.push(
        `Married filing jointly is treated as Form MO W-4 "Married (Spouse does not work)" (one job in the household), ` +
          `annual standard deduction $${withThousands(params.standardDeduction.marriedSpouseDoesNotWork)}. If the spouse also works, ` +
          `the MO W-4 box is "Single or Married Spouse Works or Married Filing Separate" ` +
          `($${withThousands(params.standardDeduction.marriedSpouseWorks)}) and withholding is higher.`
      );
    } else {
      assumptions.push(`Form MO W-4 filing status assumed from the wizard status: ${STATUS_LABEL[status]}.`);
    }
  }
  if (input.dependents > 0 || input.age65OrBlindCount > 0) {
    assumptions.push(
      "Missouri withholding has no allowances: dependents and age-65/blind counts do not change the Missouri amount."
    );
  }
  if (supplied.additionalWithholdingCents === undefined && supplied.reducedWithholdingCents === undefined && supplied.exempt === undefined) {
    assumptions.push("No additional or reduced withholding (Form MO W-4 lines 2-3) and no exemption claimed (line 4).");
  }

  const periods = input.payPeriodsPerYear;
  const wages = Dec.fromCents(input.periodWagesCents);
  const annualWages = annualize(input.periodWagesCents, periods);
  const standardDeduction = D(params.standardDeduction[status]);
  const taxableIncome = annualWages.minus(standardDeduction).floorZero();
  const annualTax = taxFromExcessTable(taxableIncome, params.annualTaxTable);
  const perPeriodUnrounded = deannualize(annualTax, periods);
  const perPeriodFormula = perPeriodUnrounded.roundToDollar("half-up");

  let withholding;
  let basis;
  if (cert.exempt === true) {
    withholding = Dec.zero();
    basis = "exempt (Form MO W-4 line 4)";
  } else if (reducedCents !== null) {
    // Line 3: the employer withholds the amount the employee indicates instead
    // of the standard calculation.
    withholding = Dec.fromCents(reducedCents).roundToDollar("half-up");
    basis = "reduced withholding amount (Form MO W-4 line 3)";
  } else {
    withholding = perPeriodFormula.plus(Dec.fromCents(additionalCents)).roundToDollar("half-up");
    basis = additionalCents > 0 ? "formula plus additional withholding (Form MO W-4 line 2)" : "formula";
  }
  // Withholding can never exceed the wages it is taken from.
  withholding = Dec.min(withholding, wages).floorZero();

  return result(
    withholding,
    {
      method: "Missouri Withholding Tax Formula (annualized)",
      stateFilingStatus: status,
      payPeriodsPerYear: String(periods),
      periodWages: wages.toFixed(2),
      annualWages: annualWages.toFixed(2),
      standardDeduction: standardDeduction.toFixed(2),
      taxableIncome: taxableIncome.toFixed(2),
      annualTax: annualTax.toString(),
      perPeriodTaxUnrounded: perPeriodUnrounded.toString(),
      perPeriodTaxRounded: perPeriodFormula.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
      reducedWithholding: reducedCents === null ? null : Dec.fromCents(reducedCents).toFixed(2),
      exempt: String(cert.exempt === true),
      basis,
      rounding: "nearest whole dollar (1-49 cents down, 50-99 cents up)",
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
