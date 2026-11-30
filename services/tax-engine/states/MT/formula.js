"use strict";

// Montana wage withholding.
//
// Official method: "Montana Withholding Tax Formula" in the Montana Employer and
// Information Agent Guide with Montana Withholding Tax Tables:
//
//     W = A + (B x (G - C))
//
// G is the gross earnings for the payroll period and A, B, C come from the table
// printed for that payroll period and for the filing status the employee marked on
// Form MW-4 (box 1a / line 2, box 1b, or box 1c). The guide prints a separate table
// for every payroll period, with whole-dollar thresholds and base amounts, so the
// printed period table is used as-is whenever the guide prints one. Annualizing
// would not reproduce the printed base amounts.
//
// Every number lives in the year pack (MT/2026.js). Nothing here is year-specific.

const {
  D,
  Dec,
  annualize,
  deannualize,
  normalizeInput,
  result,
  taxFromExcessTable,
} = require("../_lib");

/** Wizard filing status -> Form MW-4 line 1 box. */
const MW4_BOX = Object.freeze({
  single: "single", // box 1a "Single or married filing separately"
  marriedSeparate: "single", // box 1a
  marriedJoint: "marriedJoint", // box 1b "Married filing jointly or qualifying surviving spouse"
  headOfHousehold: "headOfHousehold", // box 1c "Head of household"
});

const MW4_BOX_LABEL = Object.freeze({
  single: "1a (single or married filing separately)",
  marriedJoint: "1b (married filing jointly or qualifying surviving spouse)",
  headOfHousehold: "1c (head of household)",
});

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus }) {
  return {
    // Form MW-4 line 1: "single" (1a), "marriedJoint" (1b) or "headOfHousehold" (1c).
    stateFilingStatus: MW4_BOX[filingStatus],
    // Form MW-4 line 2, "Married Filing Jointly with Both Spouses Working".
    bothSpousesWorking: false,
    // Form MW-4 line 3, extra withholding each pay period.
    additionalWithholdingCents: 0,
    // Form MW-4 line 5, exemptions from income tax withholding.
    exempt: false,
  };
}

function requireCents(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`certificate.${name} must be a nonnegative integer number of cents`);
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

  if (!Object.prototype.hasOwnProperty.call(MW4_BOX_LABEL, cert.stateFilingStatus)) {
    throw new TypeError(
      'certificate.stateFilingStatus must be "single", "marriedJoint" or "headOfHousehold"'
    );
  }
  const additionalCents = requireCents(
    cert.additionalWithholdingCents ?? 0,
    "additionalWithholdingCents"
  );

  if (cert.exempt) {
    return result(
      0,
      { method: "exempt", payPeriodsPerYear: String(periods) },
      { assumptions: ["Form MW-4 line 5 exemption claimed: no Montana income tax is withheld."] }
    );
  }

  // The guide: "Use these tables if the employee marks the box on line 1a or line 2".
  const line2 = Boolean(cert.bothSpousesWorking);
  const group = line2 ? "single" : cert.stateFilingStatus;

  if (defaulted("stateFilingStatus")) {
    assumptions.push(
      `Form MW-4 box ${MW4_BOX_LABEL[cert.stateFilingStatus]} assumed from the filing status.`
    );
    if (input.filingStatus === "marriedJoint" && defaulted("bothSpousesWorking")) {
      assumptions.push(
        "Married filing jointly is treated as a one-earner household (box 1b). If both spouses work " +
          "and earn similar amounts, Form MW-4 line 2 applies and the single table is used instead."
      );
    }
  }
  if (input.dependents > 0 || input.age65OrBlindCount > 0) {
    assumptions.push(
      "Montana withholding no longer uses allowances: dependents and age-65/blind exemptions do " +
        "not change the amount (the 2026 Form MW-4 has no allowance entries)."
    );
  }
  if (line2) {
    assumptions.push(
      "Form MW-4 line 2 marked: the Single / Married Filing Separately table is used, as the guide directs."
    );
  }

  const gross = Dec.fromCents(input.periodWagesCents);
  const periodTable = params.periodTables[periods];
  let unrounded;
  let method;
  let rows;
  let taxableBasis;

  if (periodTable) {
    // W = A + (B x (G - C)) on the table printed for this payroll period.
    method = "period-table";
    rows = periodTable[group];
    taxableBasis = gross;
    unrounded = taxFromExcessTable(gross, rows);
  } else {
    // The guide prints no quarterly or semiannual table: annualize, use the annual
    // table, and divide by the number of payroll periods.
    method = "annualized";
    rows = params.periodTables[1][group];
    taxableBasis = annualize(input.periodWagesCents, periods);
    unrounded = deannualize(taxFromExcessTable(taxableBasis, rows), periods);
    assumptions.push(
      `The Montana guide prints no table for ${periods} payroll periods a year: wages were annualized, ` +
        "the annual table applied, and the result divided by the number of payroll periods."
    );
  }

  // Whole dollars, as every worked example in the guide shows (33.09 -> 33, 17.34 -> 17).
  const rounded = unrounded.floorZero().roundToDollar("half-up");
  const total = rounded.plus(Dec.fromCents(additionalCents));

  let selected = rows[0];
  for (const row of rows) {
    if (taxableBasis.gte(row.over)) selected = row;
  }

  return result(
    total,
    {
      method,
      payPeriodsPerYear: String(periods),
      table: group,
      mw4Line2BothSpousesWorking: String(line2),
      grossWages: gross.toString(),
      tableBasis: taxableBasis.toString(),
      bracketOver: D(selected.over).toString(),
      bracketBase: D(selected.base ?? 0).toString(),
      bracketRate: D(selected.rate).toString(),
      unroundedWithholding: unrounded.toString(),
      roundedWithholding: rounded.toString(),
      additionalWithholding: Dec.fromCents(additionalCents).toString(),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
