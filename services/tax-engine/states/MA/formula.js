"use strict";

// Massachusetts income tax withholding.
// Official method: DOR Circular M, "How to use the percentage method" (p. 12), steps 1-7.
// Every number lives in the year rule pack; this file only applies the steps.

const { D, Dec, deannualize, normalizeInput, result } = require("../_lib");

const PERIOD_NAMES = Object.freeze({
  1: "annual",
  2: "semiannual",
  4: "quarterly",
  12: "monthly",
  24: "semimonthly",
  26: "biweekly",
  52: "weekly",
  260: "daily",
});

/**
 * Certificate values assumed when the wizard supplies only the three facts.
 * Mirrors Form M-4: line 1 personal exemption ("1", or "2" if age 65 or over),
 * line 2 spouse ("4", or "5" if the spouse is age 65 or over), line 3 dependents,
 * line 4 total; box A head of household; boxes B/C blindness.
 */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  const lines = defaultFormLines(params, { filingStatus, dependents, age65OrBlindCount });
  return {
    exemptions: lines.line1 + lines.line2 + lines.line3, // Form M-4 line 4
    headOfHousehold: filingStatus === "headOfHousehold", // Form M-4 box A
    blindCount: lines.blindCount, // Form M-4 boxes B and C (number of blind persons)
    additionalWithholdingCents: 0, // Form M-4 line 5, per pay period
    exempt: false, // Form M-4 box D (student, income not over $8,000): do not withhold
    // Optional actual Step 1 amounts (integer cents). When absent they are estimated
    // from wages at the Social Security and Medicare rates:
    //   retirementDeductionCents     this period's FICA/Medicare/retirement deduction
    //   ytdRetirementDeductionCents  total already subtracted in earlier periods this year
  };
}

/** Form M-4 lines 1-3 and the blindness boxes implied by the wizard facts. */
function defaultFormLines(params, { filingStatus, dependents = 0, age65OrBlindCount = 0 }) {
  const claimsSpouse = filingStatus === "marriedJoint";
  const persons = claimsSpouse ? 2 : 1;
  // The wizard gives one combined "age 65+ / blind" count. Each person can be age 65
  // (one more exemption on line 1 or 2) and can be blind (box B or C). The count is read
  // as age-65 exemptions first, one per person, and any remainder as blindness.
  const age65Count = Math.min(age65OrBlindCount, persons);
  const blindCount = Math.min(age65OrBlindCount - age65Count, persons);
  return {
    line1: 1 + (age65Count >= 1 ? 1 : 0), // personal exemption, 2 if age 65 or over
    line2: claimsSpouse ? params.spouseExemptions + (age65Count >= 2 ? 1 : 0) : 0, // spouse
    line3: dependents, // qualified dependents
    blindCount,
  };
}

function nonNegativeInteger(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`certificate.${name} must be a nonnegative integer, got ${value}`);
  }
  return value;
}

/** Employee Social Security plus Medicare on `wages`, each rounded to the cent. */
function estimateFica(wages, deductionParams) {
  return wages
    .times(deductionParams.socialSecurityRate)
    .round(2)
    .plus(wages.times(deductionParams.medicareRate).round(2));
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };

  const exemptions = nonNegativeInteger(cert.exemptions, "exemptions");
  const blindCount = nonNegativeInteger(cert.blindCount ?? 0, "blindCount");
  const additionalCents = nonNegativeInteger(cert.additionalWithholdingCents ?? 0, "additionalWithholdingCents");
  const headOfHousehold = cert.headOfHousehold === true;

  const periods = input.payPeriodsPerYear;
  const periodName = PERIOD_NAMES[periods];
  const wages = Dec.fromCents(input.periodWagesCents);
  const additional = Dec.fromCents(additionalCents);

  const assumptions = [];
  if (supplied.exemptions === undefined) {
    const lines = defaultFormLines(params, input);
    assumptions.push(
      `Form M-4 exemptions assumed: ${exemptions} (line 1 personal ${lines.line1}, line 2 spouse ${lines.line2}, line 3 dependents ${lines.line3}).`
    );
    if (input.filingStatus === "marriedJoint") {
      assumptions.push("The spouse is claimed on line 2 because the household is treated as one-earner.");
    }
    if (input.age65OrBlindCount > 0) {
      assumptions.push(
        "The combined age 65 / blind count is read as age-65 exemptions first, one per person. Any remainder is read as blindness."
      );
    }
    if (input.filingStatus === "marriedSeparate") {
      assumptions.push("Married filing separately claims no spouse exemption on Form M-4.");
    }
  }
  if (supplied.headOfHousehold === undefined && headOfHousehold) {
    assumptions.push("Head of household box (Form M-4 box A) assumed checked from the filing status.");
  }
  if (params.periodsNotPrintedForWages.includes(periods)) {
    assumptions.push(
      `Circular M p. 12 prints no ${periodName} amounts for wages. The ${periodName} exemption factor is the one printed for periodic payments on p. 13. The head of household, blindness and minimum-wage amounts are the printed annual amounts divided by ${periods}.`
    );
  }
  if (periods === 260) {
    assumptions.push(
      `Daily payroll period: Circular M's printed daily amounts are used. Wages are annualized over ${periods} pay days only to test the surtax threshold.`
    );
  }

  const detail = {
    method: params.method,
    payPeriodsPerYear: String(periods),
    periodWages: wages.toFixed(2),
    exemptionsClaimed: String(exemptions),
    headOfHousehold: String(headOfHousehold),
    blindCount: String(blindCount),
  };

  const finish = (perPeriodTax, extraDetail) =>
    result(
      perPeriodTax.floorZero().round(2).plus(additional),
      { ...detail, ...extraDetail, additionalWithholding: additional.toFixed(2) },
      { assumptions, localComponents: [] }
    );

  // Form M-4 box D: employer does not withhold.
  if (cert.exempt === true) {
    assumptions.push("Form M-4 box D or an exempt certificate: no withholding.");
    return finish(Dec.zero(), { reason: "exempt certificate" });
  }

  // "Do not withhold from employees who claim one or more exemptions if their wages
  // are less than" the printed amount for the payroll period.
  const minimumWages = D(params.noWithholdingBelowWages[periods]);
  if (exemptions >= 1 && wages.lt(minimumWages)) {
    return finish(Dec.zero(), {
      reason: `wages below the ${periodName} no-withholding amount`,
      noWithholdingBelowWages: minimumWages.toFixed(2),
    });
  }

  // Step 1: FICA / Medicare / retirement deduction, limited to $2,000 for the year.
  const maximum = D(params.retirementDeduction.annualMaximum);
  let priorYtdDeduction;
  if (supplied.ytdRetirementDeductionCents !== undefined) {
    priorYtdDeduction = Dec.fromCents(
      nonNegativeInteger(supplied.ytdRetirementDeductionCents, "ytdRetirementDeductionCents")
    );
  } else {
    priorYtdDeduction = estimateFica(Dec.fromCents(input.ytdWagesCents), params.retirementDeduction);
  }
  const remainingAllowance = maximum.minus(Dec.min(priorYtdDeduction, maximum));
  let currentDeduction;
  if (supplied.retirementDeductionCents !== undefined) {
    currentDeduction = Dec.fromCents(
      nonNegativeInteger(supplied.retirementDeductionCents, "retirementDeductionCents")
    );
  } else {
    currentDeduction = estimateFica(wages, params.retirementDeduction);
    const percent = (rate) => `${D(rate).times(100).toString()}%`;
    assumptions.push(
      `Step 1 deduction estimated as employee Social Security (${percent(params.retirementDeduction.socialSecurityRate)}) plus Medicare (${percent(params.retirementDeduction.medicareRate)}) on this period's wages` +
        (supplied.ytdRetirementDeductionCents === undefined ? " and on prior year-to-date wages" : "") +
        `. It stops when the year's total reaches ${maximum.toFixed(0)} dollars.`
    );
  }
  const step1Deduction = Dec.min(currentDeduction, remainingAllowance, wages);

  // Step 2: exemption factor for the payroll period ("0" exemptions: skip).
  const factors = params.exemptionFactors[periods];
  let exemptionFactor = Dec.zero();
  if (exemptions === 1) exemptionFactor = D(factors.one);
  else if (exemptions > 1) exemptionFactor = D(factors.perExemption).times(exemptions).plus(factors.plus);

  // Step 3: multiply by the number of periods in the year.
  const periodTaxable = wages.minus(step1Deduction).minus(exemptionFactor).floorZero();
  const annualTaxable = periodTaxable.times(periods);

  // Step 4: 9% on the portion over the surtax threshold, 5% on the rest.
  const threshold = D(params.surtaxThreshold);
  const overThreshold = annualTaxable.minus(threshold).floorZero();
  const upToThreshold = annualTaxable.minus(overThreshold);
  const annualTax = upToThreshold
    .times(params.rate)
    .plus(overThreshold.times(params.rateAboveSurtaxThreshold));

  // Step 5: divide by the number of pay periods.
  const step5 = deannualize(annualTax, periods);

  // Step 6: head of household tax value. Step 7: blindness tax value per blind person.
  const headOfHouseholdValue = headOfHousehold ? D(params.headOfHouseholdTaxValue[periods]) : Dec.zero();
  const blindnessValue = D(params.blindnessTaxValue[periods]).times(blindCount);
  const perPeriodTax = step5.minus(headOfHouseholdValue).minus(blindnessValue);

  return finish(perPeriodTax, {
    priorYtdRetirementDeduction: Dec.min(priorYtdDeduction, maximum).toFixed(2),
    step1RetirementDeduction: step1Deduction.toFixed(2),
    step2ExemptionFactor: exemptionFactor.toFixed(2),
    periodTaxable: periodTaxable.toFixed(2),
    step3AnnualTaxable: annualTaxable.toFixed(2),
    surtaxThreshold: threshold.toFixed(2),
    amountOverSurtaxThreshold: overThreshold.toFixed(2),
    step4AnnualTax: annualTax.toFixed(2),
    step5PerPeriod: step5.toFixed(4),
    step6HeadOfHouseholdTaxValue: headOfHouseholdValue.toFixed(2),
    step7BlindnessTaxValue: blindnessValue.toFixed(2),
    perPeriodTax: perPeriodTax.floorZero().toFixed(2),
  });
}

module.exports = { compute, defaultCertificate };
