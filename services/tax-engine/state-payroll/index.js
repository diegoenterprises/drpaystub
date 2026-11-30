"use strict";

// Employee-paid state payroll contributions (disability, paid family and
// medical leave, employee unemployment, long-term care, transit).
// rules.js is data only; this file applies it to one pay period.

const { Dec } = require("../decimal");
const RULES = require("./rules");

// Programmes whose first deduction date is recent enough to matter when a
// stub is dated before the first rule version on file.
const PROGRAM_START = Object.freeze({
  "MD-FAMLI": "2027-01-01",
  "MN-PFML": "2026-01-01",
  "ME-PFML": "2025-01-01",
  "DE-PFML": "2025-01-01",
  "VT-CCC": "2024-07-01",
  "WA-CARES": "2023-07-01",
  "OR-PFML": "2023-01-01",
  "CO-FAMLI": "2023-01-01",
});

const TAXES_BY_STATE = new Map();
for (const tax of RULES.taxes) {
  if (!TAXES_BY_STATE.has(tax.stateCode)) TAXES_BY_STATE.set(tax.stateCode, []);
  TAXES_BY_STATE.get(tax.stateCode).push(tax);
}

function selectVersion(tax, paymentDate) {
  const start = PROGRAM_START[tax.code];
  if (start && paymentDate < start) return null;
  const versions = tax.versions;
  for (const version of versions) {
    if (version.effectiveFrom <= paymentDate && (version.effectiveTo === null || paymentDate <= version.effectiveTo)) {
      return { version, status: version.status || "official" };
    }
  }
  const first = versions[0];
  const last = versions[versions.length - 1];
  if (paymentDate < first.effectiveFrom) return { version: first, status: "carried-back" };
  // Past the last announced period: the agency has not published a newer
  // rate, so the last announced one stays applied and is reported as such.
  return { version: last, status: "carried-forward" };
}

/**
 * @param {object} input
 *   stateCode, paymentDate (YYYY-MM-DD), payPeriodsPerYear,
 *   periodWagesCents, priorYtd: { [code]: { wagesCents, amountCents } }
 * @returns {Array<{code,label,name,withholdingCents,taxableWagesCents,rate,status}>}
 */
function computeStatePayrollTaxes(input) {
  const { stateCode, paymentDate, payPeriodsPerYear, periodWagesCents } = input;
  const priorYtd = input.priorYtd || {};
  const results = [];
  for (const tax of TAXES_BY_STATE.get(stateCode) || []) {
    const selected = selectVersion(tax, paymentDate);
    if (!selected) continue;
    const { version, status } = selected;
    const prior = priorYtd[tax.code] || { wagesCents: 0, amountCents: 0 };

    let taxableWagesCents = periodWagesCents;
    if (version.annualWageBase !== null && version.annualWageBase !== undefined) {
      const baseCents = Dec.from(version.annualWageBase).toCents();
      const remaining = Math.max(0, baseCents - prior.wagesCents);
      taxableWagesCents = Math.min(periodWagesCents, remaining);
    }

    let amountCents = Dec.fromCents(taxableWagesCents).times(version.employeeRate).toCents();

    if (version.maxWeeklyEmployeeAmount !== null && version.maxWeeklyEmployeeAmount !== undefined) {
      const periodCap = Dec.from(version.maxWeeklyEmployeeAmount).times(52).div(payPeriodsPerYear).toCents();
      amountCents = Math.min(amountCents, periodCap);
    }
    if (version.maxAnnualEmployeeAmount !== null && version.maxAnnualEmployeeAmount !== undefined) {
      const annualCap = Dec.from(version.maxAnnualEmployeeAmount).toCents();
      amountCents = Math.max(0, Math.min(amountCents, annualCap - prior.amountCents));
    }

    results.push({
      code: tax.code,
      label: tax.label,
      name: tax.name,
      withholdingCents: amountCents,
      taxableWagesCents,
      periodWagesCents,
      rate: version.employeeRate,
      status,
      effectiveFrom: version.effectiveFrom,
    });
  }
  return results;
}

function listStatePayrollCoverage(paymentDate) {
  return RULES.taxes.map((tax) => {
    const selected = selectVersion(tax, paymentDate);
    return {
      code: tax.code,
      stateCode: tax.stateCode,
      label: tax.label,
      applies: Boolean(selected),
      status: selected ? selected.status : "not-in-force",
      rate: selected ? selected.version.employeeRate : null,
      annualWageBase: selected ? selected.version.annualWageBase : null,
    };
  });
}

module.exports = { computeStatePayrollTaxes, listStatePayrollCoverage, selectVersion };
