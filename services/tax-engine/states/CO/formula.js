"use strict";

// Colorado wage withholding: the Department of Revenue's "Colorado Withholding
// Worksheet for Employers" (form DR 1098), which "prescribes the method for
// calculating the required amount of withholding".
//
// The same code runs both published worksheets; every number lives in the
// rule pack:
//   2026 (DR 1098 rev. 10/21/25): one 4.40% rate on annual wages above the
//        withholding allowance (worksheet lines 1a-2f).
//   2027 (DR 1098 rev. 11/17/26): six-row Withholding Table (Columns A-E),
//        an $8,500 head-of-household allowance and a Tax Credit Allowance
//        line (worksheet lines 1a-3e).
//
// Worksheet steps (2027 line numbers; 2026 numbers in brackets):
//   1c       annual wages = wages this payroll period x pay periods per year
//   1d [2a]  allowance: DR 0004 Line 2, or the W-4 filing-status amount when
//            no DR 0004 was submitted or its Line 2 is blank
//   1e [2b]  adjusted annual wages = 1c - 1d, not below zero
//   2  [2c]  tentative withholding = Column D + (1e - Column B) x Column E
//            for the row where 1e is at least Column B (2026: 1e x 4.40%)
//   3a       Tax Credit Allowance (2027 DR 0004 Line 3 only)
//   3b       net withholding = line 2 - 3a, not below zero
//   3c [2d]  divide by pay periods per year
//   3d [2e]  additional withholding per pay period from DR 0004
//   3e [2f]  withholding per pay period = 3c + 3d
//
// Neither worksheet gives a rounding instruction, so the final per-period
// amount is rounded to the nearest cent, half up (CONTRACT.md default).

const {
  D,
  Dec,
  annualize,
  deannualize,
  normalizeInput,
  result,
  taxFromExcessTable,
} = require("../_lib");

const STATUS_LABEL = Object.freeze({
  single: "single",
  marriedJoint: "married filing jointly",
  marriedSeparate: "married filing separately",
  headOfHousehold: "head of household",
});

/** Dollar amount typed on a certificate -> Dec, or null when blank/invalid. */
function certificateDollars(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "number" && !Number.isFinite(value)) return null;
  let amount;
  try {
    amount = D(value);
  } catch (error) {
    return null;
  }
  return amount.isNegative() ? null : amount;
}

/** Whole cents typed on a certificate -> nonnegative integer (0 when blank/invalid). */
function certificateCents(value) {
  return Number.isSafeInteger(value) && value > 0 ? value : 0;
}

/**
 * Certificate values assumed when the wizard supplies only the three facts:
 * the employee gave the employer a federal Form W-4 and no Colorado form
 * DR 0004, so every DR 0004 line is blank.
 */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  void params;
  void filingStatus;
  void dependents;
  void age65OrBlindCount;
  return {
    // DR 0004 Line 2, Annual Withholding Allowance (dollars per year). null = no
    // DR 0004 or Line 2 blank -> the worksheet's W-4 filing-status amount is used.
    annualWithholdingAllowance: null,
    // 2027 DR 0004 Line 3, Tax Credit Allowance (dollars per year). Ignored by
    // rule packs whose worksheet has no such line (2026).
    taxCreditAllowance: null,
    // DR 0004 additional withholding per pay period, in cents.
    additionalWithholdingCents: 0,
    // W-4 claims exemption from withholding (DR 1098 rule 3).
    exempt: false,
  };
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const cert = { ...defaultCertificate(params, input), ...(input.certificate || {}) };
  const periods = input.payPeriodsPerYear;
  const assumptions = [];
  const explicit = input.certificate || {};

  if (cert.exempt === true) {
    assumptions.push(
      "Employee claims exemption from withholding on Form W-4: Colorado withholding is zero (DR 1098 rule 3)."
    );
    return result(0, { worksheet: params.worksheet, exempt: "true" }, { assumptions, localComponents: [] });
  }

  // Line 1c
  const annualWages = annualize(input.periodWagesCents, periods);

  // Line 1d (2026 line 2a)
  const defaultAllowance = D(params.defaultAnnualAllowance[input.filingStatus]);
  const certificateAllowance = certificateDollars(cert.annualWithholdingAllowance);
  const allowance = certificateAllowance === null ? defaultAllowance : certificateAllowance;
  if (certificateAllowance === null) {
    assumptions.push(
      `No Colorado form DR 0004 on file (or its Line 2 is blank): annual withholding allowance of $${defaultAllowance.toString()} ` +
        `for a federal Form W-4 filing status of ${STATUS_LABEL[input.filingStatus]} (${params.worksheet}).`
    );
    if (input.dependents > 0 || input.age65OrBlindCount > 0) {
      assumptions.push(
        "Dependents and age-65/blind counts do not change Colorado withholding unless the employee files form DR 0004."
      );
    }
  } else {
    assumptions.push(`DR 0004 Line 2 annual withholding allowance of $${allowance.toString()} used as entered.`);
  }

  // Line 1e (2026 line 2b)
  const adjustedAnnualWages = annualWages.minus(allowance).floorZero();

  // Line 2 (2026 line 2c)
  const tentativeAnnual = taxFromExcessTable(adjustedAnnualWages, params.withholdingTable);

  // Lines 3a-3b (2027 worksheet only)
  let taxCreditAllowance = Dec.zero();
  const suppliedCredit = certificateDollars(explicit.taxCreditAllowance);
  if (params.taxCreditAllowanceLine) {
    taxCreditAllowance = suppliedCredit || Dec.zero();
  } else if (suppliedCredit && !suppliedCredit.isZero()) {
    assumptions.push(
      `A Tax Credit Allowance was supplied but ${params.worksheet} has no such line; it was not applied.`
    );
  }
  const netAnnual = tentativeAnnual.minus(taxCreditAllowance).floorZero();

  // Line 3c (2026 line 2d)
  const perPeriod = deannualize(netAnnual, periods);

  // Lines 3d-3e (2026 lines 2e-2f)
  const additional = Dec.fromCents(certificateCents(cert.additionalWithholdingCents));
  const withholding = perPeriod.plus(additional).round(2, "half-up");

  assumptions.push(
    "DR 1098 gives no rounding instruction: the per-pay-period amount is rounded to the nearest cent."
  );

  return result(
    withholding,
    {
      worksheet: params.worksheet,
      payPeriodsPerYear: String(periods),
      annualWages: annualWages.toString(),
      annualWithholdingAllowance: allowance.toString(),
      adjustedAnnualWages: adjustedAnnualWages.toString(),
      tentativeAnnualWithholding: tentativeAnnual.toString(),
      taxCreditAllowance: taxCreditAllowance.toString(),
      netAnnualWithholding: netAnnual.toString(),
      perPeriodBeforeAdditional: perPeriod.toString(),
      additionalWithholding: additional.toString(),
      withholding: withholding.toString(),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
