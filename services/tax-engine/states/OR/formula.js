"use strict";

// Oregon personal income tax withholding.
//
// Official method: Oregon Department of Revenue, "Oregon Withholding Tax Formulas"
// (150-206-436), computer formula:
//
//   BASE = annual wages
//          - federal tax withheld (annualized, not to exceed the limit / phase-out amount)
//          - standard deduction ([S] single with fewer than 3 allowances,
//                                [M] married, or single with 3 or more allowances)
//   WH   = constant + [(BASE - bracket floor) x rate] - (allowance credit x allowances)
//
// with one set of formulas for annual wages up to $50,000 and another for annual wages of
// $50,000 or higher (federal tax phase-out, allowances set to 0 above the wage limit).
// "For payroll periods of less than a year, figure the annual withholding divided by the
// number of pay periods."
//
// The statewide transit tax and Paid Leave Oregon are separate deductions computed elsewhere.
// Every number lives in the year pack (OR/2026.js). Nothing here is year-specific.

const {
  D,
  Dec,
  annualize,
  deannualize,
  normalizeInput,
  result,
  taxFromExcessTable,
} = require("../_lib");

const STATUS_LABEL = Object.freeze({
  single: "Single",
  married: "Married",
  marriedWithholdAtSingleRate: "Married, but withholding at the higher single rate",
});

/**
 * Form OR-W-4 Worksheet B, for an employee who does not itemize: the additional standard
 * deduction for age 65 or older / blindness goes on line B1, and line B4 divides it by the
 * deduction-per-allowance amount, rounded to the nearest whole number.
 */
function worksheetBAllowances(params, filingStatus, age65OrBlindCount) {
  const worksheet = params.worksheetB;
  if (!worksheet || age65OrBlindCount === 0) return 0;
  const isMarried = filingStatus === "marriedJoint" || filingStatus === "marriedSeparate";
  const each = isMarried
    ? worksheet.additionalStandardDeduction.married
    : worksheet.additionalStandardDeduction.other;
  return D(each)
    .times(age65OrBlindCount)
    .div(worksheet.deductionPerAllowance)
    .round(0, "half-up")
    .toNumber();
}

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  // Form OR-W-4 line 1: "Single" covers single, married filing separately and head of
  // household; "Married" covers married filing jointly and qualifying surviving spouse.
  const married = filingStatus === "marriedJoint";
  // Worksheet A: A1 yourself, A2 spouse (married filing jointly), A3 dependents.
  const personal = 1 + (married ? 1 : 0) + dependents;
  // Worksheet B: allowances for the age-65 / blind additional standard deduction.
  const deductions = worksheetBAllowances(params, filingStatus, age65OrBlindCount ?? 0);
  return {
    stateFilingStatus: married ? "married" : "single",
    allowances: personal + deductions, // Form OR-W-4 line 2
    additionalWithholdingCents: 0, // Form OR-W-4 line 3
    exempt: false, // Form OR-W-4 line 4
    // true only when the employee has given no withholding statement at all (flat 8%).
    noWithholdingStatement: false,
  };
}

/** Whole-dollar amount with thousands separators, for assumption text only. */
function dollars(value) {
  return `$${D(value).roundToDollar().toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",")}`;
}

function requireCount(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`certificate.${name} must be a nonnegative integer`);
  }
  return value;
}

/** Last row whose `key` is <= value (rows ascend by `key`); the first row otherwise. */
function lastRowAtOrBelow(rows, key, value) {
  let selected = rows[0];
  for (const row of rows) {
    if (value.gte(row[key])) selected = row;
  }
  return selected;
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
  const allowancesClaimed = requireCount(cert.allowances ?? 0, "allowances");
  const additionalCents = requireCount(
    cert.additionalWithholdingCents ?? 0,
    "additionalWithholdingCents"
  );
  const additional = Dec.fromCents(additionalCents);
  const wages = Dec.fromCents(input.periodWagesCents);

  if (cert.exempt) {
    return result(
      0,
      { method: "exempt", payPeriodsPerYear: String(periods) },
      { assumptions: ["Form OR-W-4 exemption claimed: no Oregon income tax is withheld."] }
    );
  }

  if (cert.noWithholdingStatement) {
    // No withholding statement or exemption certificate on file: 8 percent of wages.
    const flat = wages.times(params.noStatementFlatRate).round(2, "half-up");
    return result(
      flat.plus(additional),
      {
        method: "flat-rate-no-withholding-statement",
        payPeriodsPerYear: String(periods),
        grossWages: wages.toString(),
        rate: D(params.noStatementFlatRate).toString(),
        withholding: flat.toString(),
      },
      {
        assumptions: [
          "No Form OR-W-4 (or earlier withholding statement) on file: Oregon requires withholding " +
            "at 8 percent of wages until the employee submits one.",
        ],
      }
    );
  }

  const marriedBox = cert.stateFilingStatus === "married";
  // "Only use married phase-out amounts for employees who check the 'Married' box."
  const phaseOutStatus = marriedBox ? "married" : "single";
  // [M] formulas: married, or single with 3 or more allowances.
  const schedule =
    marriedBox || allowancesClaimed >= params.marriedScheduleMinimumAllowances
      ? "married"
      : "single";

  const annualWages = annualize(input.periodWagesCents, periods);
  const annualFederal = annualize(input.federalWithholdingCents, periods);
  const highWage = annualWages.gte(params.highWageThreshold);

  // Federal tax subtraction: flat limit under the threshold, phase-out table at or above it.
  const federalLimit = highWage
    ? D(lastRowAtOrBelow(params.federalTaxPhaseOut[phaseOutStatus], "wagesAtLeast", annualWages).limit)
    : D(params.federalTaxSubtractionLimit);
  const federalSubtraction = Dec.min(annualFederal, federalLimit);

  const standardDeduction = D(params.standardDeduction[schedule]);
  const base = annualWages.minus(federalSubtraction).minus(standardDeduction);

  // "If single and wages are greater than $100,000 then allowances = 0."
  // "If married and wages are greater than $200,000 then allowances = 0."
  let allowancesUsed = allowancesClaimed;
  const allowanceWageLimit = D(params.allowanceWageLimit[phaseOutStatus]);
  if (highWage && annualWages.gt(allowanceWageLimit)) allowancesUsed = 0;

  let taxBeforeCredit;
  let formulaRow;
  if (highWage) {
    formulaRow = lastRowAtOrBelow(params.highWageFormulas[schedule], "baseAtLeast", base);
    taxBeforeCredit = D(formulaRow.base).plus(base.minus(formulaRow.over).times(formulaRow.rate));
  } else if (base.isNegative()) {
    // The printed rows start at a BASE of 0. A BASE below zero falls under no row:
    // nothing to withhold.
    formulaRow = { base: 0, over: 0, rate: 0 };
    taxBeforeCredit = Dec.zero();
  } else {
    formulaRow = lastRowAtOrBelow(params.lowWageFormulas[schedule], "over", base);
    taxBeforeCredit = taxFromExcessTable(base, params.lowWageFormulas[schedule]);
  }

  const credit = D(params.allowanceCredit).times(allowancesUsed);
  // "If the withholding amount is negative, what do I use? Zero".
  const annualWithholding = taxBeforeCredit.minus(credit).floorZero();
  const unrounded = deannualize(annualWithholding, periods);
  // "the tax for the pay period may be rounded to the nearest dollar"
  const rounded = params.roundToWholeDollar
    ? unrounded.roundToDollar("half-up")
    : unrounded.round(2, "half-up");

  if (defaulted("stateFilingStatus")) {
    assumptions.push(
      `Form OR-W-4 line 1 "${STATUS_LABEL[cert.stateFilingStatus]}" box assumed from the filing status.`
    );
    if (input.filingStatus === "headOfHousehold" || input.filingStatus === "marriedSeparate") {
      assumptions.push(
        "Form OR-W-4 has no separate box for this filing status: its instructions direct head of " +
          'household and married filing separately filers to mark "Single".'
      );
    }
  }
  if (defaulted("allowances")) {
    assumptions.push(
      `Form OR-W-4 line 2 assumed: ${allowancesClaimed} allowance(s). Worksheet A gives 1 for the ` +
        "employee, 1 for the spouse when married filing jointly with one job in the household, " +
        "and 1 per dependent."
    );
    if (input.age65OrBlindCount > 0 && params.worksheetB) {
      const fromWorksheetB = worksheetBAllowances(
        params,
        input.filingStatus,
        input.age65OrBlindCount
      );
      assumptions.push(
        "Form OR-W-4 has no allowance for age 65 or blindness itself. Worksheet B converts the " +
          "additional standard deduction (not itemizing) into allowances by dividing by " +
          `${dollars(params.worksheetB.deductionPerAllowance)} and rounding to the nearest whole number: ` +
          `${fromWorksheetB} allowance(s) included for ${input.age65OrBlindCount} age-65/blind exemption(s).`
      );
    } else if (input.age65OrBlindCount > 0) {
      assumptions.push("Form OR-W-4 has no allowance for age 65 or blindness: none applied.");
    }
  }
  if (schedule === "married" && !marriedBox) {
    assumptions.push(
      "Single with 3 or more allowances: the Oregon formula for 'single with 3 or more allowances, or married' applies."
    );
  }
  if (input.federalWithholdingCents === 0) {
    assumptions.push(
      "No federal income tax withholding was supplied for this pay period, so no federal tax is subtracted in the Oregon formula."
    );
  }
  if (allowancesUsed !== allowancesClaimed) {
    assumptions.push(
      `Annual wages exceed ${dollars(allowanceWageLimit)}: the Oregon formula sets allowances to 0.`
    );
  }
  if (params.roundToWholeDollar) {
    assumptions.push(
      "Rounded to the nearest whole dollar, as the Oregon formulas publication permits and its worked examples show."
    );
  }

  return result(
    rounded.plus(additional),
    {
      method: highWage ? "annual-wages-50000-or-higher" : "annual-wages-up-to-50000",
      payPeriodsPerYear: String(periods),
      formulaSchedule: schedule,
      federalPhaseOutStatus: phaseOutStatus,
      annualWages: annualWages.toString(),
      annualFederalWithholding: annualFederal.toString(),
      federalTaxSubtractionLimit: federalLimit.toString(),
      federalTaxSubtraction: federalSubtraction.toString(),
      standardDeduction: standardDeduction.toString(),
      base: base.toString(),
      formulaConstant: D(formulaRow.base).toString(),
      formulaBracketFloor: D(formulaRow.over).toString(),
      formulaRate: D(formulaRow.rate).toString(),
      taxBeforeAllowanceCredit: taxBeforeCredit.toString(),
      allowancesClaimed: String(allowancesClaimed),
      allowancesUsed: String(allowancesUsed),
      allowanceCredit: credit.toString(),
      annualWithholding: annualWithholding.toString(),
      unroundedWithholding: unrounded.toString(),
      roundedWithholding: rounded.toString(),
      additionalWithholding: additional.toString(),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
