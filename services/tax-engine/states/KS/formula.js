"use strict";

// Kansas employer withholding: the "Percentage Formula" of the Kansas
// Withholding Tax Guide (KW-100), using the per-payroll-period percentage rate
// tables the Department of Revenue publishes (Tables 1-8).
//
//   Step 1  Withholding allowance amount = the employee's total Kansas personal
//           exemption amount / number of payroll periods in the year.
//             Single allowance rate: first allowance $9,160, each further one $2,320.
//             Joint allowance rate:  first and second allowance $9,160 each,
//                                    each further one $2,320.
//   Step 2  Net amount = gross payment for the period - Step 1; apply the
//           percentage rate table for the payroll period and allowance rate
//           (Single, which includes head of household, or Married).
//   Step 3  The result may be rounded to the nearest whole dollar (under 50
//           cents dropped, 50-99 cents raised). The guide's worked example and
//           all of its wage-bracket tables use the rounded amount, so this
//           module rounds.

const { D, Dec, deannualize, normalizeInput, result, taxFromExcessTable } = require("../_lib");

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus, dependents }) {
  // Form K-4 Personal Allowance Worksheet:
  //   A  allowance rate: "Single" (single filers, and married with a spouse who
  //      has income) or "Joint" (married, spouse has no income)
  //   B  1 for yourself
  //   C  1 if married with one job and the spouse does not work
  //   D  2 if you will file as head of household
  //   E  number of dependents
  //   F  total (line 4 of the certificate)
  let allowanceRate = "single";
  let allowances = 1 + dependents; // lines B + E
  if (filingStatus === "marriedJoint") {
    allowanceRate = "joint";
    allowances += 1; // line C
  } else if (filingStatus === "headOfHousehold") {
    allowances += 2; // line D
  }
  return {
    allowanceRate, // Form K-4 line 3: "single" | "joint"
    allowances, // Form K-4 line 4
    additionalWithholdingCents: 0, // Form K-4 line 5
    exempt: false, // Form K-4 line 6
  };
}

function nonNegativeInteger(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`KS certificate ${name} must be a nonnegative integer, got ${value}`);
  }
  return value;
}

/** Annual allowance amount for a K-4 allowance rate and total allowance count. */
function annualAllowanceAmount(params, allowanceRate, allowances) {
  const personalSlots = allowanceRate === "joint" ? 2 : 1;
  const personalCount = allowances < personalSlots ? allowances : personalSlots;
  const additionalCount = allowances - personalCount;
  return D(params.personalAllowance)
    .times(personalCount)
    .plus(D(params.additionalAllowance).times(additionalCount));
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };

  const allowanceRate = cert.allowanceRate;
  if (allowanceRate !== "single" && allowanceRate !== "joint") {
    throw new TypeError(`KS certificate allowanceRate must be "single" or "joint", got ${allowanceRate}`);
  }
  const allowances = nonNegativeInteger(cert.allowances, "allowances");
  const additionalCents = nonNegativeInteger(cert.additionalWithholdingCents ?? 0, "additionalWithholdingCents");

  const assumptions = [];
  if (supplied.allowanceRate === undefined && supplied.allowances === undefined) {
    const parts = {
      single: `Form K-4 assumed: "Single" allowance rate, 1 allowance for the employee`,
      marriedJoint:
        `Married filing jointly is treated as one job in the household: Form K-4 "Joint" allowance rate with 2 allowances ` +
        `(employee and non-working spouse)`,
      marriedSeparate: `Married filing separately uses the Form K-4 "Single" allowance rate, 1 allowance for the employee`,
      headOfHousehold:
        `Head of household uses the Form K-4 "Single" allowance rate: 1 allowance for the employee plus the 2 allowances ` +
        `worksheet line D gives a head of household`,
    };
    assumptions.push(
      `${parts[input.filingStatus]}${input.dependents > 0 ? `, plus ${input.dependents} for dependents` : ""} ` +
        `(K-4 total ${cert.allowances}).` +
        (input.filingStatus === "marriedJoint"
          ? ` If the spouse has income the K-4 rate is "Single" and withholding is higher.`
          : "")
    );
  } else if (supplied.allowanceRate === undefined) {
    assumptions.push(`Form K-4 allowance rate assumed from the wizard status: "${allowanceRate === "joint" ? "Joint" : "Single"}".`);
  } else if (supplied.allowances === undefined) {
    assumptions.push(`Form K-4 total allowances assumed from the wizard facts: ${allowances}.`);
  }
  if (input.age65OrBlindCount > 0) {
    assumptions.push("Form K-4 has no allowance for age 65 or blindness, so that count does not change Kansas withholding.");
  }
  if (supplied.additionalWithholdingCents === undefined && supplied.exempt === undefined) {
    assumptions.push("No additional withholding (Form K-4 line 5) and no exemption claimed (line 6).");
  }
  assumptions.push(
    "Kansas withholding is rounded to the nearest whole dollar, as the KW-100 percentage formula permits and its wage-bracket tables do."
  );

  const periods = input.payPeriodsPerYear;
  const tables = params.percentageTables[periods];
  if (!tables) throw new TypeError(`KS rule pack has no percentage table for ${periods} pay periods`);
  const table = allowanceRate === "joint" ? tables.married : tables.single;

  const wages = Dec.fromCents(input.periodWagesCents);
  const annualAllowance = annualAllowanceAmount(params, allowanceRate, allowances);
  // Step 1: annual exemption amount / payroll periods, to the cent (the guide's
  // allowance table prints the same quotient to the cent).
  const periodAllowance = deannualize(annualAllowance, periods).round(2, "half-up");
  // Step 2
  const netWages = wages.minus(periodAllowance).floorZero();
  const taxUnrounded = taxFromExcessTable(netWages, table);
  // Step 3
  const taxRounded = taxUnrounded.roundToDollar("half-up");

  let withholding;
  if (cert.exempt === true) {
    withholding = Dec.zero();
  } else {
    withholding = taxRounded.plus(Dec.fromCents(additionalCents));
  }
  // Withholding can never exceed the wages it is taken from.
  withholding = Dec.min(withholding, wages).floorZero();

  return result(
    withholding,
    {
      method: "KW-100 percentage formula (per-payroll-period tables)",
      allowanceRate,
      table: allowanceRate === "joint" ? "Married" : "Single (includes head of household)",
      allowances: String(allowances),
      payPeriodsPerYear: String(periods),
      periodWages: wages.toFixed(2),
      annualAllowanceAmount: annualAllowance.toFixed(2),
      periodAllowanceAmount: periodAllowance.toFixed(2),
      netWages: netWages.toFixed(2),
      perPeriodTaxUnrounded: taxUnrounded.toString(),
      perPeriodTaxRounded: taxRounded.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
      exempt: String(cert.exempt === true),
      rounding: "nearest whole dollar (under 50 cents dropped, 50-99 cents raised)",
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
