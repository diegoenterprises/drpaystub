"use strict";

// Connecticut income tax withholding.
// Official method: DRS TPG-211 "Withholding Calculation Rules" (Steps 1-16, Tables A-E).
// DRS: "There is no percentage method available to determine Connecticut wage withholding."
// Every number lives in the year rule pack; this file only applies the steps.

const {
  D,
  Dec,
  annualize,
  deannualize,
  normalizeInput,
  result,
  taxFromExcessTable,
} = require("../_lib");

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus }) {
  return {
    // Form CT-W4 Line 1. The form has no line for dependents or for age 65 / blindness.
    withholdingCode: params.defaultCodeByFilingStatus[filingStatus],
    additionalWithholdingCents: 0, // Form CT-W4 Line 2, per pay period
    reducedWithholdingCents: 0, // Form CT-W4 Line 3, per pay period
    noCertificateOnFile: false, // true -> flat 6.99% without exemption (IP 2026(1))
    exempt: false, // true -> treated like Withholding Code E
  };
}

/**
 * Printed step tables: a value belongs to the row where it is "more than" `over`
 * and "less than or equal to" `upTo` (`upTo: null` means "and up").
 * Values at or below the first row's `over` use the first row; that only happens in
 * Table E for salaries not above the personal exemption, where the tax is already zero.
 */
function lookupRow(rows, amount) {
  for (const row of rows) {
    if (row.upTo === null || row.upTo === undefined || amount.lte(row.upTo)) return row;
  }
  return rows[rows.length - 1];
}

function nonNegativeCents(value, name) {
  if (value === undefined || value === null) return 0;
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`certificate.${name} must be a nonnegative integer number of cents`);
  }
  return value;
}

/** Steps 14-16: add Line 2, subtract Line 3, never below zero. */
function applyCertificateLines(perPeriod, additionalCents, reducedCents) {
  return perPeriod
    .plus(Dec.fromCents(additionalCents))
    .minus(Dec.fromCents(reducedCents))
    .floorZero();
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const cert = { ...defaultCertificate(params, input), ...(input.certificate || {}) };
  const usedDefaultCode = !(input.certificate && input.certificate.withholdingCode !== undefined);

  const code = String(cert.withholdingCode ?? "").trim().toUpperCase();
  if (!params.validCodes.includes(code)) {
    throw new TypeError(`Connecticut withholding code must be one of ${params.validCodes.join(", ")}, got ${cert.withholdingCode}`);
  }
  const additionalCents = nonNegativeCents(cert.additionalWithholdingCents, "additionalWithholdingCents");
  const reducedCents = nonNegativeCents(cert.reducedWithholdingCents, "reducedWithholdingCents");

  const periods = input.payPeriodsPerYear;
  const periodWages = Dec.fromCents(input.periodWagesCents);
  const annualSalary = annualize(input.periodWagesCents, periods); // Steps 1-3

  const noCertificateOnFile = cert.noCertificateOnFile === true;

  const assumptions = [];
  if (usedDefaultCode && !noCertificateOnFile) {
    assumptions.push(
      `Form CT-W4 withholding code ${code} is assumed: ${params.codeDescriptions[code]}.`
    );
    if (input.filingStatus === "marriedJoint") {
      assumptions.push(
        "Married filing jointly is treated as a one-earner household. A two-earner couple chooses code A or code D on Form CT-W4 and has more withheld."
      );
    }
  }
  if (input.dependents > 0 || input.age65OrBlindCount > 0) {
    assumptions.push(
      "Form CT-W4 has no allowance for dependents or for age 65 / blindness, so those wizard facts do not change Connecticut withholding."
    );
  }
  assumptions.push("Resident employee working in Connecticut.");
  assumptions.push(
    "TPG-211 gives no rounding rule. The per-period amount is rounded to the nearest cent, as in the DRS withholding tables."
  );

  const detail = {
    method: params.method,
    withholdingCode: noCertificateOnFile ? "none (no Form CT-W4 on file)" : code,
    payPeriodsPerYear: String(periods),
    periodWages: periodWages.toFixed(2),
    annualizedSalary: annualSalary.toFixed(2),
  };

  // No Form CT-W4 on file: flat highest marginal rate, no exemption (IP 2026(1)).
  if (noCertificateOnFile) {
    const flat = periodWages.times(params.noCertificateFlatRate).round(2);
    const total = applyCertificateLines(flat, additionalCents, reducedCents);
    assumptions.push(
      `No Form CT-W4 on file: withheld at the flat ${D(params.noCertificateFlatRate).times(100).toString()}% rate without allowance for exemption.`
    );
    return result(
      total.round(2),
      { ...detail, flatRate: String(params.noCertificateFlatRate), perPeriodBeforeLines2And3: flat.toFixed(2) },
      { assumptions, localComponents: [] }
    );
  }

  // Code E (or an exempt certificate): no withholding is necessary.
  if (code === "E" || cert.exempt === true) {
    const total = applyCertificateLines(Dec.zero(), additionalCents, reducedCents);
    return result(
      total.round(2),
      { ...detail, annualWithholding: "0.00", perPeriodBeforeLines2And3: "0.00" },
      { assumptions, localComponents: [] }
    );
  }

  // Step 5: personal exemption (Table A, by annualized salary and code).
  const exemption = D(lookupRow(params.tableA[code], annualSalary).exemption);
  // Step 6: annualized taxable income.
  const taxableIncome = annualSalary.minus(exemption);

  let initialTax = Dec.zero();
  let addBack = Dec.zero();
  let recapture = Dec.zero();
  let creditDecimal = Dec.zero();
  let annualWithholding = Dec.zero();

  if (taxableIncome.gt(0)) {
    // Step 7: initial tax (Table B, by taxable income).
    initialTax = taxFromExcessTable(taxableIncome, params.tableB[params.tableBGroupByCode[code]]);
    // Step 8: 2% tax rate phase-out add-back (Table C, by annualized salary).
    addBack = D(lookupRow(params.tableC[params.tableCGroupByCode[code]], annualSalary).amount);
    // Step 9: tax recapture (Table D, by annualized salary).
    recapture = D(lookupRow(params.tableD[params.tableDGroupByCode[code]], annualSalary).amount);
    // Step 11: personal tax credit decimal (Table E, by annualized salary).
    creditDecimal = D(lookupRow(params.tableE[code], annualSalary).decimal);
    // Steps 10 and 12: (initial tax + add-back + recapture) x (1.00 - decimal).
    annualWithholding = initialTax.plus(addBack).plus(recapture).times(D(1).minus(creditDecimal));
  }

  // Step 13: divide by the number of pay periods; rounded to the cent.
  const perPeriod = deannualize(annualWithholding, periods).round(2);
  // Steps 14-16: CT-W4 Line 2 added, Line 3 subtracted, not less than zero.
  const total = applyCertificateLines(perPeriod, additionalCents, reducedCents);

  return result(
    total.round(2),
    {
      ...detail,
      personalExemption: exemption.toFixed(2),
      annualizedTaxableIncome: taxableIncome.floorZero().toFixed(2),
      initialTax: initialTax.toFixed(2),
      phaseOutAddBack: addBack.toFixed(2),
      taxRecapture: recapture.toFixed(2),
      personalTaxCreditDecimal: creditDecimal.toFixed(2),
      annualWithholding: annualWithholding.toFixed(2),
      perPeriodBeforeLines2And3: perPeriod.toFixed(2),
      additionalWithholding: Dec.fromCents(additionalCents).toFixed(2),
      reducedWithholding: Dec.fromCents(reducedCents).toFixed(2),
    },
    { assumptions, localComponents: [] }
  );
}

module.exports = { compute, defaultCertificate };
