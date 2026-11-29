"use strict";

// Iowa individual income tax withholding.
//
// Official method: Iowa Department of Revenue, "Iowa Individual Income Tax
// Withholding Formula" (one edition per calendar year):
//
//   Step 1  T1 = G - D      G = gross taxable wages for the pay period
//                           D = deduction for the pay period (Step 1A / 1B table)
//   Step 2  T2 = T1 x R     R = withholding rate
//   Step 3  T3 = T2 - W / P W = total allowance amount in DOLLARS from the IA W-4
//                           P = pay periods per year
//   Step 4  T4 = T3 + A     A = additional withholding per pay period (IA W-4)
//
// "Pay period not provided" (the table lists daily, weekly, biweekly, semimonthly,
// monthly and annual only): annualize the wages, run Steps 1-3 with the annual
// deduction, divide the annual T3 by the number of pay periods, then add A.
//
// The deduction table prints each pay period's amount as the annual amount divided
// by P and rounded to the cent (for 2026: 13,000 / 24 = 541.67, 26,000 / 12 =
// 2,166.67). The rule pack therefore stores the annual amounts; this module derives
// the per-period amount the same way and the tests pin every printed cell.
//
// The formula text gives no rounding rule; its worked examples and the published
// tables are in cents ("rounded to the nearest cent" in the table instructions), so
// the final per-period amount is rounded to the nearest cent, half up. Intermediate
// values are carried unrounded. A negative result withholds zero.
//
// Year-independent: every number comes from the rule pack (params).

const { D, Dec, normalizeInput, result } = require("../_lib");

// Wizard filing status -> IA W-4 (2024 or later) Step 1 status / deduction column.
const WIZARD_STATUS = Object.freeze({
  single: "other",
  marriedSeparate: "other",
  headOfHousehold: "headOfHousehold",
  marriedJoint: "marriedJointOneEarner",
});

// Accepted certificate.stateFilingStatus values -> deduction column in the rule pack.
//   other                  Step 1A column (A): "Other"; married filing jointly / QSS
//                          whose spouse HAS earned income; no status reported.
//   headOfHousehold        Step 1A column (B).
//   marriedJointOneEarner  Step 1A column (C): married filing jointly / QSS whose
//                          spouse has NO earned income.
//   single / married       Step 1B (IA W-4 from 2023 or earlier): same dollar amounts
//                          as columns (A) and (C).
const STATUS_COLUMN = Object.freeze({
  other: "other",
  marriedJointTwoEarners: "other",
  headOfHousehold: "headOfHousehold",
  marriedJointOneEarner: "marriedJointOneEarner",
  single: "other",
  married: "marriedJointOneEarner",
});

function wholeNumber(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`IA certificate.${name} must be a nonnegative whole number, got ${value}`);
  }
  return value;
}

function dollars(value, name) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    throw new TypeError(`IA certificate.${name} must be a nonnegative dollar amount, got ${value}`);
  }
  return D(value);
}

/**
 * IA W-4 values assumed when the wizard supplies only the three facts. The IA W-4
 * takes DOLLAR amounts, so the default is the form's own standard amounts:
 *   Step 1 filing status: single / married filing separately -> "Other";
 *     head of household -> "Head of household"; married filing jointly -> "Married
 *     filing jointly", spouse has no earned income (one job in the household).
 *   Line 1 personal allowances: personal amount for the employee (head-of-household
 *     amount when unmarried and eligible for that status), the spouse amount when
 *     married filing jointly, plus the age-65 / blind amount per exemption claimed.
 *   Line 2: the dependent amount per dependent.
 *   Lines 3-6 (itemized deductions, adjustments, child care credit, federal personal
 *     exemption for seniors): zero.  Line 8: no additional withholding.
 */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  const a = params.certificateAllowances;
  const personal = filingStatus === "headOfHousehold" ? a.headOfHousehold : a.personal;
  const spouse = filingStatus === "marriedJoint" ? a.spouse : 0;
  const total = D(personal)
    .plus(spouse)
    .plus(D(a.age65OrBlind).times(age65OrBlindCount))
    .plus(D(a.dependent).times(dependents));
  return {
    stateFilingStatus: WIZARD_STATUS[filingStatus],
    totalAllowanceAmount: total.toNumber(), // IA W-4 line 7, dollars
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const defaults = defaultCertificate(params, input);
  const cert = { ...defaults, ...supplied };
  const assumptions = [];

  const column = STATUS_COLUMN[cert.stateFilingStatus];
  if (!column) {
    throw new TypeError(
      `IA certificate.stateFilingStatus must be one of ${Object.keys(STATUS_COLUMN).join(", ")}`
    );
  }

  // W: IA W-4 total allowance amount in dollars. A 2023-or-earlier IA W-4 states a
  // NUMBER of allowances; the formula converts it at a fixed amount per allowance.
  let allowanceAmount;
  if (supplied.legacyAllowances !== undefined) {
    const count = wholeNumber(supplied.legacyAllowances, "legacyAllowances");
    allowanceAmount = D(params.legacyAllowanceAmount).times(count);
    assumptions.push(
      `IA W-4 from 2023 or earlier: ${count} allowance(s) x $${params.legacyAllowanceAmount} = ` +
        `$${allowanceAmount.toFixed(2)} total allowance amount (formula Step 3).`
    );
  } else {
    allowanceAmount = dollars(cert.totalAllowanceAmount, "totalAllowanceAmount");
  }
  const additionalWithholdingCents = wholeNumber(
    cert.additionalWithholdingCents,
    "additionalWithholdingCents"
  );

  if (supplied.stateFilingStatus === undefined) {
    const label = {
      other: '"Other" (deduction column A)',
      headOfHousehold: '"Head of household" (deduction column B)',
      marriedJointOneEarner:
        '"Married filing jointly", spouse has no earned income (deduction column C; one job in the household)',
    }[cert.stateFilingStatus];
    assumptions.push(
      `IA W-4 filing status not supplied: ${input.filingStatus} mapped to ${label}. ` +
        "A married-filing-jointly employee whose spouse also has earned income checks \"Yes\" on the IA W-4 and is withheld on column A."
    );
  }
  if (supplied.totalAllowanceAmount === undefined && supplied.legacyAllowances === undefined) {
    const a = params.certificateAllowances;
    assumptions.push(
      `IA W-4 allowance amount not supplied: used $${allowanceAmount.toFixed(0)} = line 1 personal allowance ` +
        `($${a.personal} for the employee, $${a.headOfHousehold} when head of household, $${a.spouse} for the spouse when ` +
        `married filing jointly, $${a.age65OrBlind} per age-65 / blind exemption) plus line 2 $${a.dependent} per dependent; ` +
        "lines 3-6 (itemized deductions, adjustments, child care credit, federal personal exemption for seniors) taken as zero."
    );
  }

  // A rule pack may flag a deduction column whose printed value could not be read
  // from the official document; say so on every computation that uses it.
  const unverified = params.unverifiedDeductionColumns && params.unverifiedDeductionColumns[column];
  if (unverified) assumptions.push(unverified);

  const periodName = params.payPeriodNames[String(input.payPeriodsPerYear)];
  const wages = Dec.fromCents(input.periodWagesCents);
  const annualDeduction = D(params.annualDeductions[column]);
  const rate = D(params.rate);

  let grossForFormula; // G as used in Step 1
  let deduction; // D as used in Step 1
  let formulaPeriods; // P as used in Step 3
  let divisor; // annual T3 is divided by this for pay periods not in the table
  if (periodName) {
    grossForFormula = wages;
    formulaPeriods = input.payPeriodsPerYear;
    // The printed table amount: annual amount / P, rounded to the cent.
    deduction = annualDeduction.div(formulaPeriods).round(2, "half-up");
    divisor = 1;
  } else {
    // "Pay period not provided": annualize, compute on the annual table, divide back.
    grossForFormula = wages.times(input.payPeriodsPerYear);
    formulaPeriods = 1;
    deduction = annualDeduction;
    divisor = input.payPeriodsPerYear;
    assumptions.push(
      `Pay period with ${input.payPeriodsPerYear} periods a year is not in the Iowa deduction table: wages were annualized, ` +
        "Steps 1-3 used the annual deduction, and the annual result was divided by the number of pay periods."
    );
  }

  const t1 = grossForFormula.minus(deduction).floorZero();
  const t2 = t1.times(rate);
  const allowancePerPeriod = allowanceAmount.div(formulaPeriods);
  const t3Formula = t2.minus(allowancePerPeriod).floorZero();
  const t3 = t3Formula.div(divisor);
  const tax = t3.round(2, "half-up");

  let withholding = tax;
  if (cert.exempt) {
    withholding = Dec.zero();
    assumptions.push('Employee entered "EXEMPT" on the IA W-4: no Iowa income tax withheld.');
  } else if (input.periodWagesCents > 0 && additionalWithholdingCents > 0) {
    // Step 4: T4 = T3 + A; never withhold more than the pay itself.
    withholding = Dec.min(tax.plus(Dec.fromCents(additionalWithholdingCents)), wages);
  }

  return result(
    withholding,
    {
      method: "Iowa Individual Income Tax Withholding Formula (T1 = G - D; T2 = T1 x R; T3 = T2 - W/P; T4 = T3 + A)",
      wages: wages.toFixed(2),
      payPeriodsPerYear: String(input.payPeriodsPerYear),
      payPeriodInTable: periodName || "not listed (annualized)",
      stateFilingStatus: cert.stateFilingStatus,
      deductionColumn: column,
      annualDeduction: annualDeduction.toString(),
      G: grossForFormula.toFixed(2),
      D: deduction.toFixed(2),
      T1: t1.toFixed(2),
      R: rate.toString(),
      T2: t2.toString(),
      W: allowanceAmount.toFixed(2),
      P: String(formulaPeriods),
      allowancePerPeriod: allowancePerPeriod.toString(),
      T3: t3.toString(),
      A: Dec.fromCents(additionalWithholdingCents).toFixed(2),
      T4: withholding.toFixed(2),
      exempt: String(Boolean(cert.exempt)),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
