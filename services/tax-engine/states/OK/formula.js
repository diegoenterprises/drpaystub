"use strict";

// Oklahoma state income tax withholding: the "Percentage Formula" of Oklahoma Tax
// Commission Packet OW-2 (Oklahoma Income Tax Withholding Tables).
//
//   1. Multiply the withholding allowance amount for the payroll frequency by the
//      number of allowances claimed on Form OK-W-4.
//   2. Subtract that from the gross payment for the period (net payment amount).
//   3. Apply the percentage table for the payroll frequency and marital status:
//      base amount + rate x (net payment - "over" amount).
//   4. Round to the nearest whole dollar (under 50 cents down, 50 cents and over up).
//
// Packet OW-2 prints a separate table and allowance amount for every payroll
// frequency (weekly, bi-weekly, semi-monthly, monthly, quarterly, semi-annual,
// annual, daily). The formula is therefore applied to the period wages directly,
// with the packet's own per-period numbers, and not by annualizing.

const { D, Dec, normalizeInput, requireNonNegativeInteger, result } = require("../_lib");

const TABLE_NAMES = Object.freeze(["single", "married"]);

/**
 * Form OK-W-4 has three boxes (Single / Married / Married, but withhold at higher
 * Single rate) and allowance lines for yourself, your spouse (only if the spouse
 * does not work), dependents and additional allowances. It has no head-of-household
 * box and no age-65 / blind allowance.
 */
function defaultCertificate(params, { filingStatus, dependents }) {
  const married = filingStatus === "marriedJoint";
  return {
    withholdingTable: married ? "married" : "single",
    allowances: 1 + (married ? 1 : 0) + dependents,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/** Table rows read "Over X but less than Y": the row applies when the wage is more than `over`. */
function selectRow(netWages, rows) {
  let selected = null;
  for (const row of rows) {
    if (netWages.gt(row.over)) selected = row;
    else break;
  }
  return selected;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };

  const tableName = String(cert.withholdingTable).toLowerCase();
  if (!TABLE_NAMES.includes(tableName)) {
    throw new TypeError(
      `certificate.withholdingTable must be "single" or "married", got ${cert.withholdingTable}`
    );
  }
  const allowances = requireNonNegativeInteger(cert.allowances, "certificate.allowances");
  const additionalCents = requireNonNegativeInteger(
    cert.additionalWithholdingCents ?? 0,
    "certificate.additionalWithholdingCents"
  );
  const period = params.periods[String(input.payPeriodsPerYear)];
  if (!period) {
    throw new Error(`Oklahoma rule pack has no table for ${input.payPeriodsPerYear} pay periods per year`);
  }

  const assumptions = [];
  if (supplied.withholdingTable === undefined) {
    const reason = {
      single: "Single box on Form OK-W-4",
      marriedJoint: "Married box on Form OK-W-4",
      marriedSeparate:
        'married filing separately is withheld with the "Married, but withhold at higher Single rate" box, which uses the Single table',
      headOfHousehold:
        "Form OK-W-4 has no head-of-household box, so an unmarried head of household uses the Single table",
    }[input.filingStatus];
    assumptions.push(`Oklahoma ${tableName === "married" ? "Married" : "Single"} withholding table used: ${reason}.`);
  }
  if (supplied.allowances === undefined) {
    assumptions.push(
      `Form OK-W-4 allowances defaulted to ${allowances}: 1 for the employee` +
        (input.filingStatus === "marriedJoint"
          ? ", 1 for the spouse (assumes the spouse does not work, as with an unchecked federal W-4 Step 2)"
          : "") +
        ` and ${input.dependents} for dependents.`
    );
  }
  if (input.age65OrBlindCount > 0) {
    assumptions.push(
      "Form OK-W-4 has no age-65 or blind allowance, so those exemptions do not change Oklahoma withholding."
    );
  }
  assumptions.push(
    "Oklahoma withholding is rounded to the nearest whole dollar, as Packet OW-2 instructs."
  );

  const grossWages = Dec.fromCents(input.periodWagesCents);
  const allowanceTotal = D(period.allowance).times(allowances);
  const netWages = grossWages.minus(allowanceTotal).floorZero();

  if (cert.exempt === true) {
    assumptions.push("Employee claims exemption from Oklahoma withholding on Form OK-W-4, so nothing is withheld.");
    return result(
      Dec.zero(),
      {
        method: "Oklahoma Packet OW-2 percentage formula",
        payrollFrequency: period.name,
        grossWages: grossWages.toFixed(2),
        exempt: "true",
      },
      { assumptions, localComponents: [] }
    );
  }

  const row = selectRow(netWages, period[tableName]);
  const unrounded = row
    ? D(row.base).plus(netWages.minus(row.over).times(row.rate))
    : Dec.zero();
  const rounded = unrounded.roundToDollar("half-up");
  const total = rounded.plus(Dec.fromCents(additionalCents));

  return result(
    total,
    {
      method: "Oklahoma Packet OW-2 percentage formula",
      payrollFrequency: period.name,
      table: tableName,
      grossWages: grossWages.toFixed(2),
      allowances: String(allowances),
      allowanceAmount: String(period.allowance),
      allowanceTotal: allowanceTotal.toFixed(2),
      netWages: netWages.toFixed(2),
      bracketOver: row ? String(row.over) : "0",
      bracketBase: row ? String(row.base) : "0",
      bracketRate: row ? String(row.rate) : "0",
      withholdingBeforeRounding: unrounded.toString(),
      withholdingRounded: rounded.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
