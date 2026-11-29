"use strict";

// Hawaii income tax withholding: the "annualized" formula of Hawaii
// Administrative Rules §18-235-61-06, Appendix, Part 1 (reprinted as the
// Appendix to Booklet A, Employer's Tax Guide):
//
//   1. annual wage = wage for the payroll period x payroll periods in a year
//   2. less: number of withholding allowances x value of one regular allowance
//   3. less: the extra lump sum withholding allowance
//   4. annual tax on the balance from the Single or Married annual rate schedule
//   5. prorate the annual tax back to the payroll period actually used
//
// Year-specific numbers live in the rule packs (2026.js, ...).

const { D, Dec, annualize, normalizeInput, result } = require("../_lib");

const STATUS_NAMES = Object.freeze({ S: "Single", M: "Married" });
const MONTHS_PER_YEAR = 12;
const DAILY = 260;
// Booklet A, section 15(d): quarterly, semiannual and annual payroll periods.
const LONG_PERIOD_MONTHS = Object.freeze({ 1: 12, 2: 6, 4: 3 });

function requireCount(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`certificate.${name} must be a nonnegative integer, got ${value}`);
  }
  return value;
}

/** Certificate values assumed when the wizard supplies only the three facts (Form HW-4). */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  const rules = params.certificateDefaults;
  const joint = filingStatus === "marriedJoint";
  const ageAllowances =
    Math.min(age65OrBlindCount, rules.maxAge65Allowances[filingStatus]) * rules.perAge65Allowances;
  return {
    // HW-4 line 3: "Married" only for a joint filer; a separate filer is withheld
    // at the higher Single rate and an unmarried head of household is "Single".
    stateFilingStatus: joint ? "M" : "S",
    allowances:
      rules.selfAllowances +
      (joint ? rules.spouseAllowances : 0) +
      dependents * rules.perDependentAllowances +
      (filingStatus === "headOfHousehold" ? rules.headOfHouseholdAllowances : 0) +
      ageAllowances,
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

/**
 * Hawaii's schedules read "over X but not over Y": an amount exactly on a
 * boundary still belongs to the lower row.
 */
function taxFromOverButNotOverTable(amount, rows) {
  if (!amount.gt(0)) return Dec.zero();
  let selected = rows[0];
  for (const row of rows) {
    if (amount.gt(row.over)) selected = row;
    else break;
  }
  return D(selected.base).plus(amount.minus(selected.over).times(selected.rate));
}

function describeDefaults(input, cert, params) {
  const rules = params.certificateDefaults;
  const notes = [];
  const { filingStatus, dependents, age65OrBlindCount } = input;
  const supplied = input.certificate || {};
  if (supplied.stateFilingStatus === undefined) {
    const why = {
      single: "filing status single",
      marriedJoint: "filing status married filing jointly",
      marriedSeparate:
        "filing status married filing separately, withheld as \"Married, but withhold at higher Single rate\"",
      headOfHousehold:
        "filing status head of household, which Hawaii treats as Single for withholding (Booklet A section 15(b))",
    }[filingStatus];
    notes.push(
      `Form HW-4 marital status assumed "${STATUS_NAMES[cert.stateFilingStatus]}" from ${why}.`
    );
  }
  if (supplied.allowances === undefined) {
    const parts = [`${rules.selfAllowances} for the employee (worksheet line A)`];
    if (filingStatus === "marriedJoint") {
      parts.push(
        `${rules.spouseAllowances} for the spouse (line C, one job in the household and no allowance claimed by the spouse elsewhere)`
      );
    }
    if (dependents > 0) {
      parts.push(`${dependents * rules.perDependentAllowances} for dependents (line E)`);
    }
    if (filingStatus === "headOfHousehold") {
      parts.push(`${rules.headOfHouseholdAllowances} for head of household (line F)`);
    }
    const ageCount = Math.min(age65OrBlindCount, rules.maxAge65Allowances[filingStatus]);
    if (ageCount > 0) {
      parts.push(`${ageCount * rules.perAge65Allowances} for age 65 or older (line D)`);
    }
    notes.push(
      `Form HW-4 line 4 assumed ${cert.allowances} withholding allowance(s): ${parts.join(", ")}. ` +
        "Worksheet lines B (single job), G (tax credits) and H (itemized deductions) are not assumed."
    );
    if (age65OrBlindCount > rules.maxAge65Allowances[filingStatus]) {
      notes.push(
        `Form HW-4 grants an age allowance only for the employee${
          filingStatus === "marriedJoint" ? " and spouse" : ""
        } being 65 or older (at most ${rules.maxAge65Allowances[filingStatus]}) and has no allowance for blindness. ` +
          `Age/blind exemptions entered beyond that limit were ignored (${
            age65OrBlindCount - rules.maxAge65Allowances[filingStatus]
          }).`
      );
    } else if (age65OrBlindCount > 0) {
      notes.push(
        "The age 65 / blind exemptions entered were treated as age-65 allowances. Form HW-4 has no allowance for blindness."
      );
    }
  }
  if (supplied.additionalWithholdingCents === undefined && supplied.exempt === undefined) {
    notes.push(
      "No additional withholding (HW-4 line 5). The employee is subject to withholding (not a certified disabled person or nonresident military spouse)."
    );
  }
  return notes;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const cert = { ...defaultCertificate(params, input), ...(input.certificate || {}) };
  if (!Object.hasOwn(params.rateSchedules, cert.stateFilingStatus)) {
    throw new TypeError(`certificate.stateFilingStatus must be "S" or "M", got ${cert.stateFilingStatus}`);
  }
  const allowances = requireCount(cert.allowances, "allowances");
  const additionalCents = requireCount(cert.additionalWithholdingCents, "additionalWithholdingCents");
  const assumptions = describeDefaults(input, cert, params);
  const periods = input.payPeriodsPerYear;
  const wages = Dec.fromCents(input.periodWagesCents);

  if (cert.exempt) {
    return result(
      Dec.zero(),
      {
        method: "Form HW-4 status not subject to withholding",
        stateFilingStatus: cert.stateFilingStatus,
        periodWages: wages.toFixed(2),
      },
      { assumptions, localComponents: [] }
    );
  }

  // Step 1: annual wage. A daily payroll period is prorated on Hawaii's own
  // daily basis; every other period uses the number of periods in the year.
  const annualizationFactor = periods === DAILY ? params.dailyPeriodsPerYear : periods;
  if (periods === DAILY && annualizationFactor !== periods) {
    assumptions.push(
      `Daily payroll period prorated over ${annualizationFactor} days, the basis of the Department's daily or miscellaneous payroll period tables.`
    );
  }
  const annualWages = annualize(input.periodWagesCents, annualizationFactor);

  // Steps 2-3: regular allowances and the extra lump sum allowance.
  const allowanceAmount = D(params.allowanceValue).times(allowances);
  const lumpSum = D(params.extraLumpSumAllowance);
  const taxable = annualWages.minus(allowanceAmount).minus(lumpSum).floorZero();

  // Step 4: annual tax from the annual payroll period rate schedule.
  const annualTax = taxFromOverButNotOverTable(taxable, params.rateSchedules[cert.stateFilingStatus]);

  // Step 5: prorate to the payroll period, to the cent (the Appendix example
  // divides $497.99 by 52 and withholds $9.58).
  let formulaTax;
  let monthlyTax = null;
  const months = LONG_PERIOD_MONTHS[periods];
  if (months) {
    // Booklet A section 15(d): compute the withholding for the average wage
    // for one month and multiply by the number of months in the period.
    monthlyTax = annualTax.div(MONTHS_PER_YEAR).round(2);
    formulaTax = monthlyTax.times(months);
    assumptions.push(
      `Payroll period longer than a month: withholding computed on the average monthly wage and multiplied by ${months} months (Booklet A section 15(d)).`
    );
  } else {
    formulaTax = annualTax.div(annualizationFactor).round(2);
  }

  // HW-4 line 5 additional amount; never more than the wages actually paid.
  const total = Dec.min(formulaTax.plus(Dec.fromCents(additionalCents)), wages);

  const detail = {
    method: "HAR 18-235-61-06 Appendix, Part 1 annualized income tax withholding",
    stateFilingStatus: cert.stateFilingStatus,
    allowances: String(allowances),
    periodWages: wages.toFixed(2),
    payPeriodsPerYear: String(periods),
    annualizationFactor: String(annualizationFactor),
    annualWages: annualWages.toFixed(2),
    allowanceAmount: allowanceAmount.toFixed(2),
    extraLumpSumAllowance: lumpSum.toFixed(2),
    annualTaxableWages: taxable.toFixed(2),
    annualTax: annualTax.toFixed(2),
  };
  if (monthlyTax !== null) {
    detail.monthlyTax = monthlyTax.toFixed(2);
    detail.monthsInPeriod = String(months);
  }
  detail.formulaWithholding = formulaTax.toFixed(2);
  detail.additionalWithholding = Dec.fromCents(additionalCents).toFixed(2);
  detail.withholding = total.toFixed(2);

  return result(total, detail, { assumptions, localComponents: [] });
}

module.exports = { compute, defaultCertificate };
