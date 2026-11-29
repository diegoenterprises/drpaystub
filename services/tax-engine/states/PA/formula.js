"use strict";

// Pennsylvania personal income tax withholding.
//
// Official method (PA Department of Revenue, REV-415 "Employer Withholding
// Information Guide", section "Calculation of Withholding"): for each payroll
// period multiply the compensation subject to withholding by the current
// percentage rate. There are no allowances, exemptions, standard deduction or
// filing-status differences, so the formula is identical for every pay
// frequency and nothing is annualized.
//
// Local earned income tax (Act 32) and the local services tax are NOT part of
// this module; they are handled by the local-tax data set.

const { D, Dec, normalizeInput, result } = require("../_lib");

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(/* params, facts */) {
  return {
    // REV-419 (Employee's Nonwithholding Application Certificate) on file:
    // reciprocal-state resident, tax-forgiveness or military-spouse exemption.
    exempt: false,
    // Extra flat amount per pay period the employee asked for, in cents.
    additionalWithholdingCents: 0,
  };
}

function nonNegativeCents(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const cert = { ...defaultCertificate(params, input), ...(input.certificate || {}) };
  const rate = D(params.rate);
  const wages = Dec.fromCents(input.periodWagesCents);

  const assumptions = [
    `Pennsylvania withholds a flat ${rate.times(100).toString()}% of compensation each pay period; ` +
      "there are no allowances, exemptions, standard deduction or filing-status differences, " +
      "so filing status, dependents and age/blind counts do not change the amount.",
    "Wages passed in are treated as Pennsylvania-taxable compensation. Pennsylvania does not " +
      "exclude employee elective retirement deferrals (for example 401(k) salary reductions) " +
      "from compensation, so the Pennsylvania wage base can be higher than federal taxable wages.",
    "Local earned income tax and local services tax are not included in this figure.",
  ];

  if (cert.exempt === true) {
    assumptions.push(
      "Certificate marks the employee exempt (REV-419 nonwithholding application on file): no Pennsylvania income tax withheld."
    );
    return result(
      Dec.zero(),
      { method: "flat-rate", rate: rate.toString(), periodWages: wages.toFixed(2), exempt: true },
      { assumptions, localComponents: [] }
    );
  }

  const computed = wages.times(rate);
  // REV-415 gives no rounding instruction: round the per-period amount to the
  // nearest cent, half up (contract default).
  const rounded = computed.round(2, "half-up");
  const additional = Dec.fromCents(nonNegativeCents(cert.additionalWithholdingCents));
  const total = rounded.plus(additional);

  if (!additional.isZero()) {
    assumptions.push(
      `Includes ${additional.toFixed(2)} additional withholding per pay period requested on the certificate.`
    );
  } else {
    assumptions.push("No additional withholding; employee is not exempt (no REV-419 on file).");
  }

  return result(
    total,
    {
      method: "flat-rate",
      rate: rate.toString(),
      periodWages: wages.toFixed(2),
      computedTax: computed.toString(),
      roundedTax: rounded.toFixed(2),
      additionalWithholding: additional.toFixed(2),
      rounding: "nearest cent, half up (publication is silent)",
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
