"use strict";

// Federal rule-pack registry.
//
// Withholding and FICA follow the date wages are PAID, not the period in which
// they were earned (IRS Publication 15, "wages are subject to tax when paid").
// A check dated January 2, 2027 for work done in December 2026 therefore uses
// the 2027 tables and the 2027 Social Security wage base. `resolveFederal`
// implements exactly that switch.

const { createFederalCore } = require("./federal-core");
const { ERROR_CODES, fail } = require("./errors");

const PACKS = [
  require("./rules/us-federal-2024"),
  require("./rules/us-federal-2025"),
  require("./rules/us-federal-2026"),
  require("./rules/us-federal-2027"),
].sort((a, b) => a.taxYear - b.taxYear);

const CORES = new Map(PACKS.map((pack) => [pack.taxYear, createFederalCore(pack)]));
const FIRST_YEAR = PACKS[0].taxYear;
const LAST_YEAR = PACKS[PACKS.length - 1].taxYear;

function parseIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    fail(ERROR_CODES.PAYMENT_DATE_INVALID, "paymentDate must use YYYY-MM-DD");
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== value) {
    fail(ERROR_CODES.PAYMENT_DATE_INVALID, "paymentDate must be a real calendar date");
  }
  return parsed;
}

/**
 * @param {string} paymentDate YYYY-MM-DD, the date the wages are paid
 * @returns {{core: object, pack: object, resolution: object}}
 *   resolution.exact is false only when the payment year lies outside the
 *   loaded packs; the nearest pack is then applied and the reason recorded.
 */
function resolveFederal(paymentDate) {
  const requestedYear = parseIsoDate(paymentDate).getUTCFullYear();
  const appliedYear = Math.min(Math.max(requestedYear, FIRST_YEAR), LAST_YEAR);
  const core = CORES.get(appliedYear);
  const exact = appliedYear === requestedYear;
  return {
    core,
    pack: core.RULE_PACK,
    resolution: {
      jurisdiction: "US-FED",
      paymentDate,
      requestedYear,
      appliedYear,
      exact,
      status: exact ? core.RULE_PACK.certificationStatus : requestedYear < FIRST_YEAR ? "carried-back" : "carried-forward",
      note: exact
        ? core.RULE_PACK.statusNote || null
        : `No federal rule pack is loaded for ${requestedYear}; the ${appliedYear} rules were applied.`,
    },
  };
}

function listFederalPacks() {
  return PACKS.map((pack) => ({
    taxYear: pack.taxYear,
    version: pack.version,
    certificationStatus: pack.certificationStatus,
    socialSecurityWageBaseCents: pack.fica.socialSecurityWageBaseCents,
    statusNote: pack.statusNote || null,
  }));
}

module.exports = {
  FIRST_YEAR,
  LAST_YEAR,
  listFederalPacks,
  parseIsoDate,
  resolveFederal,
};
