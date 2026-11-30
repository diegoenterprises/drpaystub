"use strict";

// Arizona income tax withholding.
// Arizona Department of Revenue, Form A-4 "Employee's Arizona Withholding Election".
//
//   withholding = gross taxable wages for the pay period x elected percentage
//                 + any additional amount the employee asked for on Form A-4
//
// The employee elects one of the percentages printed on Form A-4 (box 1) or zero
// withholding (box 2). When no completed Form A-4 is on file the employer must withhold
// the percentage the Department prescribes (A.R.S. 43-401(E)); that default is in the
// rule pack. Filing status and dependents play no part in Arizona withholding.
//
// The year-specific numbers live in the rule packs (2026.js).

const { D, Dec, normalizeInput, requireNonNegativeInteger, result } = require("../_lib");

/** Certificate (Form A-4) values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params) {
  return {
    // Form A-4 box 1: elected percentage as a decimal fraction (0.02 = 2.0%).
    withholdingRate: params.defaultRate,
    // Form A-4 box 2: zero withholding election.
    zeroWithholdingElection: false,
    // Form A-4 box 1: extra amount per paycheck.
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

function validateCertificate(cert) {
  const rate = cert.withholdingRate;
  if (typeof rate !== "number" && typeof rate !== "string") {
    throw new TypeError(`certificate.withholdingRate must be a decimal fraction, got ${rate}`);
  }
  if (D(rate).isNegative()) {
    throw new TypeError(`certificate.withholdingRate must not be negative, got ${rate}`);
  }
  requireNonNegativeInteger(cert.additionalWithholdingCents, "certificate.additionalWithholdingCents");
}

function percentText(rate) {
  return `${D(rate).times(100).toFixed(1)}%`;
}

function money(value) {
  return D(value).toFixed(2);
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params), ...supplied };
  validateCertificate(cert);

  const assumptions = [];
  const wages = Dec.fromCents(input.periodWagesCents);
  const requestedRate = D(cert.withholdingRate);
  const zeroElected =
    params.zeroWithholdingElectionAllowed &&
    (cert.zeroWithholdingElection === true || requestedRate.isZero());
  const onForm = params.electionRates.some((allowed) => requestedRate.eq(allowed));

  let rate = requestedRate;
  let election;
  if (cert.exempt) {
    rate = Dec.zero();
    election = "exempt";
  } else if (zeroElected) {
    rate = Dec.zero();
    election = "zero withholding (Form A-4 box 2)";
  } else if (!Object.hasOwn(supplied, "withholdingRate")) {
    rate = D(params.defaultRate);
    election = "default (no Form A-4 on file)";
    assumptions.push(
      `No Form A-4 election supplied: withheld at ${percentText(params.defaultRate)}, the percentage Arizona requires an employer to use when the employee has not completed Form A-4.`
    );
  } else if (!onForm) {
    rate = D(params.defaultRate);
    election = "default (percentage not on Form A-4)";
    assumptions.push(
      `${percentText(requestedRate)} is not a percentage printed on Form A-4 (${params.electionRates.map(percentText).join(", ")}); withheld at the default ${percentText(params.defaultRate)}.`
    );
  } else {
    election = "Form A-4 box 1";
  }

  assumptions.push(
    "Arizona withholding does not depend on filing status, dependents or age 65 / blindness; those wizard facts do not change it."
  );
  if (
    !Object.hasOwn(supplied, "additionalWithholdingCents") &&
    !Object.hasOwn(supplied, "exempt")
  ) {
    assumptions.push("No additional withholding, not exempt, Arizona resident working in Arizona.");
  }

  // Percentage of the pay period's gross taxable wages, to the cent.
  const tax = wages.times(rate).round(2);
  // Additional amount per paycheck (box 1 only). Never more than the wages paid.
  const additional =
    cert.exempt || zeroElected ? Dec.zero() : Dec.fromCents(cert.additionalWithholdingCents);
  const withholding = Dec.min(tax.plus(additional), wages);

  const detail = {
    election,
    grossTaxableWages: money(wages),
    withholdingRate: rate.toString(),
    withholdingPercentage: percentText(rate),
    taxBeforeAdditional: money(tax),
    additionalWithholding: money(additional),
    withholding: money(withholding),
  };

  return result(withholding, detail, { assumptions, localComponents: [] });
}

module.exports = { compute, defaultCertificate };
