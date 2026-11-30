"use strict";

// Utah income tax withholding.
// Utah State Tax Commission, Publication 14 "Withholding Tax Guide", Utah Schedules 1-8.
//
// Each schedule (one per payroll period, columns Single and Married) has seven lines:
//   1. Utah taxable wages
//   2. Multiply line 1 by the rate
//   3. Base allowance
//   4. Line 1 minus the threshold (not less than 0)
//   5. Multiply line 4 by 1.3%
//   6. Line 3 minus line 5 (not less than 0)
//   7. Withholding tax: line 2 minus line 6 (not less than 0)
//
// Utah has no withholding certificate of its own. The schedule column follows the filing
// status on the federal Form W-4, and no allowances or dependents are subtracted.
// The publication's worked examples carry lines 2 and 5 in whole dollars (400.50 -> 401),
// so this module does the same; the result is a whole-dollar amount.
//
// The year-specific numbers live in the rule packs (2026.js).

const { D, Dec, normalizeInput, requireNonNegativeInteger, result } = require("../_lib");

/** Wizard filing status -> column of the Utah schedules. */
const UTAH_COLUMN_BY_WIZARD = Object.freeze({
  single: "single",
  marriedJoint: "married",
  marriedSeparate: "single",
  headOfHousehold: "single",
});

const COLUMNS = Object.freeze(["single", "married"]);

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus }) {
  return {
    // Column of the Utah schedule: "single" or "married".
    utahFilingStatus: UTAH_COLUMN_BY_WIZARD[filingStatus],
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

function validateCertificate(cert) {
  if (!COLUMNS.includes(cert.utahFilingStatus)) {
    throw new TypeError(
      `certificate.utahFilingStatus must be "single" or "married", got ${cert.utahFilingStatus}`
    );
  }
  requireNonNegativeInteger(cert.additionalWithholdingCents, "certificate.additionalWithholdingCents");
}

function money(value) {
  return D(value).toFixed(2);
}

function buildAssumptions(input, cert) {
  const supplied = input.certificate || {};
  const assumptions = [];
  if (!Object.hasOwn(supplied, "utahFilingStatus")) {
    const reason = {
      single: "federal Form W-4 status single",
      marriedJoint: "federal Form W-4 status married filing jointly",
      marriedSeparate:
        "federal Form W-4 box \"Single or Married filing separately\" uses the Single column",
      headOfHousehold:
        "Publication 14 says to use the Single column for head of household",
    }[input.filingStatus];
    assumptions.push(
      `Utah schedule column assumed "${cert.utahFilingStatus === "married" ? "Married" : "Single"}" (${reason}).`
    );
  }
  assumptions.push(
    "Utah subtracts no allowances for dependents or for age 65 / blindness; those wizard facts do not change Utah withholding."
  );
  if (
    !Object.hasOwn(supplied, "additionalWithholdingCents") &&
    !Object.hasOwn(supplied, "exempt")
  ) {
    assumptions.push("No additional withholding, not exempt, Utah resident working in Utah.");
  }
  assumptions.push(
    "Schedule lines 2 and 5 are rounded to whole dollars, as in the Publication 14 examples."
  );
  return assumptions;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const cert = { ...defaultCertificate(params, input), ...(input.certificate || {}) };
  validateCertificate(cert);

  const schedule = params.schedules[input.payPeriodsPerYear];
  if (!schedule) {
    throw new RangeError(`no Utah schedule for ${input.payPeriodsPerYear} pay periods a year`);
  }
  const column = cert.utahFilingStatus;
  const assumptions = buildAssumptions(input, cert);
  const wholeDollars = (value) => (params.roundLinesToWholeDollars ? value.roundToDollar() : value);

  // Line 1: Utah taxable wages for the pay period.
  const line1 = Dec.fromCents(input.periodWagesCents);
  // Line 2: wages x rate.
  const line2 = wholeDollars(line1.times(params.rate));
  // Line 3: base allowance.
  const line3 = D(schedule.baseAllowance[column]);
  // Line 4: wages minus the threshold, not less than 0.
  const line4 = line1.minus(schedule.threshold[column]).floorZero();
  // Line 5: line 4 x 1.3%.
  const line5 = wholeDollars(line4.times(params.phaseOutRate));
  // Line 6: base allowance minus line 5, not less than 0.
  const line6 = line3.minus(line5).floorZero();
  // Line 7: withholding tax, not less than 0.
  const line7 = line2.minus(line6).floorZero();

  const detail = {
    utahSchedule: `Utah Schedule ${schedule.schedule} (${schedule.name})`,
    utahFilingStatus: column,
    line1TaxableWages: money(line1),
    line2WagesTimesRate: money(line2),
    rate: String(params.rate),
    line3BaseAllowance: money(line3),
    threshold: money(schedule.threshold[column]),
    line4WagesOverThreshold: money(line4),
    line5PhaseOut: money(line5),
    phaseOutRate: String(params.phaseOutRate),
    line6AllowanceAfterPhaseOut: money(line6),
    line7WithholdingTax: money(line7),
  };

  if (cert.exempt) {
    detail.exempt = "true";
    detail.withholding = money(0);
    return result(Dec.zero(), detail, { assumptions, localComponents: [] });
  }

  // Additional amount requested by the employee. Never more than the wages paid.
  const additional = Dec.fromCents(cert.additionalWithholdingCents);
  const withholding = Dec.min(line7.plus(additional), line1);
  detail.additionalWithholding = money(additional);
  detail.withholding = money(withholding);

  return result(withholding, detail, { assumptions, localComponents: [] });
}

module.exports = { compute, defaultCertificate };
