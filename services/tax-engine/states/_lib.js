"use strict";

// Shared helpers for state income-tax withholding formulas.
// Every state module is a pure function of (params, input); nothing here reads
// the clock, the network, or the database.

const { D, Dec } = require("../decimal");

const FILING_STATUSES = Object.freeze([
  "single",
  "marriedJoint",
  "marriedSeparate",
  "headOfHousehold",
]);

const PAY_PERIODS = Object.freeze([1, 2, 4, 12, 24, 26, 52, 260]);

function requireNonNegativeInteger(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`${name} must be a nonnegative safe integer, got ${value}`);
  }
  return value;
}

/**
 * Validates and normalizes the common input contract (see CONTRACT.md).
 * Returns a frozen copy with defaults applied.
 */
function normalizeInput(input) {
  if (!input || typeof input !== "object") throw new TypeError("input must be an object");
  const periodWagesCents = requireNonNegativeInteger(input.periodWagesCents, "periodWagesCents");
  const payPeriodsPerYear = input.payPeriodsPerYear;
  if (!PAY_PERIODS.includes(payPeriodsPerYear)) {
    throw new TypeError(`payPeriodsPerYear must be one of ${PAY_PERIODS.join(", ")}`);
  }
  const filingStatus = input.filingStatus;
  if (!FILING_STATUSES.includes(filingStatus)) {
    throw new TypeError(`filingStatus must be one of ${FILING_STATUSES.join(", ")}`);
  }
  return Object.freeze({
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus,
    dependents: requireNonNegativeInteger(input.dependents ?? 0, "dependents"),
    age65OrBlindCount: requireNonNegativeInteger(
      input.age65OrBlindCount ?? 0,
      "age65OrBlindCount"
    ),
    federalWithholdingCents: requireNonNegativeInteger(
      input.federalWithholdingCents ?? 0,
      "federalWithholdingCents"
    ),
    ytdWagesCents: requireNonNegativeInteger(input.ytdWagesCents ?? 0, "ytdWagesCents"),
    residentLocality: String(input.residentLocality ?? "").trim(),
    workLocality: String(input.workLocality ?? "").trim(),
    certificate:
      input.certificate && typeof input.certificate === "object"
        ? Object.freeze({ ...input.certificate })
        : null,
  });
}

/** Period wages (integer cents) -> annual wages in dollars (Dec). */
function annualize(periodWagesCents, payPeriodsPerYear) {
  return Dec.fromCents(periodWagesCents).times(payPeriodsPerYear);
}

/** Annual amount (Dec dollars) -> per-period amount (Dec dollars, unrounded). */
function deannualize(annualAmount, payPeriodsPerYear) {
  return D(annualAmount).div(payPeriodsPerYear);
}

/**
 * "Of excess over" table, the layout most withholding guides print:
 *   rows: [{ over, base, rate }] sorted ascending by `over`
 *   tax = base + rate * (amount - over) for the last row whose `over` <= amount
 * `rate` is a decimal fraction (0.0495), `over`/`base` are dollars.
 * Amounts below the first row's `over` yield zero.
 */
function taxFromExcessTable(amount, rows) {
  const value = D(amount);
  let selected = null;
  for (const row of rows) {
    if (value.gte(row.over)) selected = row;
    else break;
  }
  if (!selected) return Dec.zero();
  return D(selected.base ?? 0).plus(value.minus(selected.over).times(selected.rate));
}

/**
 * Marginal brackets given only as upper bounds and rates:
 *   brackets: [{ upTo, rate }], last row has upTo: null (no limit)
 * Computes the cumulative marginal tax on `amount` (dollars).
 */
function taxFromMarginalBrackets(amount, brackets) {
  const value = D(amount);
  let lower = Dec.zero();
  let tax = Dec.zero();
  for (const bracket of brackets) {
    if (value.lte(lower)) break;
    const upper = bracket.upTo === null || bracket.upTo === undefined ? null : D(bracket.upTo);
    const top = upper === null ? value : Dec.min(value, upper);
    if (top.gt(lower)) tax = tax.plus(top.minus(lower).times(bracket.rate));
    if (upper === null) break;
    lower = upper;
  }
  return tax;
}

/** Case- and punctuation-insensitive locality key ("St. Louis" -> "st louis"). */
function localityKey(name) {
  return String(name ?? "")
    .toLowerCase()
    .replace(/\bsaint\b/g, "st")
    .replace(/\bcounty\b|\bcity of\b|\bcity\b|\btownship\b|\bborough\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Standard result object. `withholding` is Dec dollars or integer cents. */
function result(withholding, detail = {}, extras = {}) {
  const withholdingCents =
    withholding instanceof Dec ? withholding.floorZero().toCents() : withholding;
  if (!Number.isSafeInteger(withholdingCents) || withholdingCents < 0) {
    throw new TypeError(`withholdingCents must be a nonnegative integer, got ${withholdingCents}`);
  }
  return {
    withholdingCents,
    localComponents: extras.localComponents ?? [],
    assumptions: extras.assumptions ?? [],
    detail,
  };
}

module.exports = {
  D,
  Dec,
  FILING_STATUSES,
  PAY_PERIODS,
  annualize,
  deannualize,
  localityKey,
  normalizeInput,
  requireNonNegativeInteger,
  result,
  taxFromExcessTable,
  taxFromMarginalBrackets,
};
