"use strict";

// New York State, New York City and Yonkers income tax withholding.
//
// Method implemented: the Department of Taxation and Finance's Method II,
// "Exact Calculation Method" (NYS-50-T-NYS, NYS-50-T-NYC, NYS-50-T-Y):
//
//   Step 1  net wages = wages - (deduction allowance + exemptions x exemption allowance)
//           using the amounts printed for the payroll period (Tables A / B / C)
//   Step 2  find the line of the payroll-period table that contains net wages
//   Step 3  subtract the line's column 3 amount from net wages
//   Step 4  multiply by the line's column 4 rate
//   Step 5  add the line's column 5 amount -> tax to withhold
//   Method III (New York State only): at or above the last line, multiply net
//           wages by the flat top-income rate for the annualized net wages.
//   Yonkers resident surcharge = New York State amount x surcharge rate.
//   Yonkers nonresident earnings tax = (annualized wages - exclusion) x rate.
//
// The Department prints payroll-period tables for daily, weekly, biweekly,
// semimonthly and monthly payrolls plus an annual tax rate schedule. Quarterly,
// semiannual and annual payrolls are computed on the annual schedule and divided
// by the number of pay periods.
//
// A schedule in the rule pack says how it is to be applied:
//   calculation: "payroll-period-tables"  New York State. Printed payroll-period
//       tables are used as printed. Where the pack has no printed table for a
//       filing status (the married tables), the table is derived from the annual
//       schedule with the Department's printing convention: bracket boundaries
//       to the nearest whole dollar, column 5 amounts to the nearest cent. Tests
//       prove the convention reproduces every printed Single table and every
//       married line quoted in the Department's worked examples.
//   calculation: "annualized"             New York City. Wages are annualized,
//       the annual deduction / exemption allowances and annual schedule are
//       applied, and the result is divided by the pay periods. This reproduces
//       the Department's New York City wage bracket tables (Method I).

const { D, Dec, deannualize, normalizeInput, result, taxFromExcessTable, localityKey } = require("../_lib");

/** Payroll periods per year for which Method II has its own printed table. */
const TABLE_PERIODS = Object.freeze([260, 52, 26, 24, 12]);

const STATUS_LABEL = Object.freeze({
  single: "Single or Head of household",
  married: "Married",
});

const NYC_NAMES = new Set([
  "new york",
  "nyc",
  "new york nyc",
  "new york new york",
  "manhattan",
  "brooklyn",
  "queens",
  "bronx",
  "staten island",
]);

/** Locality key with a trailing state name and leading "the"/"of" removed. */
function nyLocalityKey(name) {
  let key = localityKey(name);
  key = key.replace(/^(?:(?:the|of)\s+)+/, "");
  if (NYC_NAMES.has(key)) return key;
  key = key.replace(/\s+(?:new york state|new york|n y|ny)$/, "").trim();
  return key;
}

function isNewYorkCity(name) {
  return NYC_NAMES.has(nyLocalityKey(name));
}

function isYonkers(name) {
  return nyLocalityKey(name) === "yonkers";
}

/** Wizard filing status -> box on Form IT-2104. */
function stateFilingStatusFor(filingStatus) {
  return filingStatus === "marriedJoint" ? "married" : "single";
}

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus, dependents }) {
  const extra =
    filingStatus === "headOfHousehold" ? params.certificateDefaults.headOfHouseholdAllowances : 0;
  const allowances = (dependents || 0) + extra;
  return {
    stateFilingStatus: stateFilingStatusFor(filingStatus),
    // IT-2104 line 1 (New York State and Yonkers) and line 2 (New York City).
    allowances,
    nycAllowances: allowances,
    additionalWithholdingCents: 0,
    nycAdditionalWithholdingCents: 0,
    yonkersAdditionalWithholdingCents: 0,
    exempt: false,
  };
}

// ---------------------------------------------------------------------------
// Printing convention for per-period amounts
// ---------------------------------------------------------------------------

/** Payroll-period table from an annual schedule: whole-dollar bounds, cent bases. */
function derivePeriodTable(annualRows, periods) {
  return annualRows.map((row) => ({
    over: D(row.over).div(periods).round(0, "half-up"),
    base: D(row.base).div(periods).round(2, "half-up"),
    rate: row.rate,
  }));
}

/** Printed deduction / exemption allowance for the payroll period (Tables B and C). */
function periodAmount(table, periods) {
  if (table[periods] === undefined) {
    throw new RangeError(`Rule pack has no printed allowance for ${periods} pay periods`);
  }
  return D(table[periods]);
}

function periodTable(schedule, status, periods) {
  const printedForStatus = schedule.periodTables && schedule.periodTables[status];
  const printedTable = printedForStatus && printedForStatus[periods];
  const top = schedule.topIncome ? schedule.topIncome[status] : null;
  if (printedTable) {
    return {
      rows: printedTable.rows,
      topIncomeFrom:
        printedTable.topIncomeFrom === undefined || printedTable.topIncomeFrom === null
          ? null
          : D(printedTable.topIncomeFrom),
      source: "printed",
    };
  }
  return {
    rows: derivePeriodTable(schedule.annualSchedule[status], periods),
    topIncomeFrom: top ? D(top.fromAnnual).div(periods).round(0, "half-up") : null,
    source: "derived",
  };
}

function topIncomeRate(top, annualizedNet) {
  let rate = top.rates[0].rate;
  for (const step of top.rates) {
    if (annualizedNet.gte(step.over)) rate = step.rate;
  }
  return rate;
}

function lineNumber(rows, net) {
  let line = 1;
  rows.forEach((row, index) => {
    if (net.gte(row.over)) line = index + 1;
  });
  return line;
}

/**
 * Method II / III for one schedule (New York State or New York City).
 * Returns the unrounded tax for the payroll period plus the working figures.
 */
function exactCalculation(schedule, status, exemptions, periodWages, periods) {
  const top = schedule.topIncome ? schedule.topIncome[status] : null;

  if (schedule.calculation === "payroll-period-tables" && TABLE_PERIODS.includes(periods)) {
    const deduction = periodAmount(schedule.deductionAllowance[status], periods);
    const exemption = periodAmount(schedule.exemptionAllowance, periods);
    const allowance = deduction.plus(exemption.times(exemptions));
    const net = periodWages.minus(allowance).floorZero();
    const table = periodTable(schedule, status, periods);
    const base = {
      basis: "payroll-period table",
      tableSource: table.source,
      deductionAllowance: deduction,
      exemptionAllowance: exemption,
      totalAllowance: allowance,
      netWages: net,
    };
    if (top && table.topIncomeFrom !== null && net.gte(table.topIncomeFrom)) {
      const rate = topIncomeRate(top, net.times(periods));
      return { ...base, method: "Method III top income rate", rate, line: null, tax: net.times(rate) };
    }
    const line = lineNumber(table.rows, net);
    return {
      ...base,
      method: "Method II exact calculation",
      rate: table.rows[line - 1].rate,
      line,
      tax: taxFromExcessTable(net, table.rows),
    };
  }

  // Annual tax rate schedule on annualized wages: quarterly, semiannual and
  // annual payrolls, and every payroll of an "annualized" schedule.
  const annualWages = periodWages.times(periods);
  const deduction = D(schedule.deductionAllowance[status][1]);
  const exemption = D(schedule.exemptionAllowance[1]);
  const allowance = deduction.plus(exemption.times(exemptions));
  const net = annualWages.minus(allowance).floorZero();
  const rows = schedule.annualSchedule[status];
  const base = {
    basis: "annual tax rate schedule on annualized wages",
    tableSource: "annual schedule",
    deductionAllowance: deduction,
    exemptionAllowance: exemption,
    totalAllowance: allowance,
    netWages: net,
  };
  if (top && net.gte(top.fromAnnual)) {
    const rate = topIncomeRate(top, net);
    return {
      ...base,
      method: "Method III top income rate",
      rate,
      line: null,
      tax: deannualize(net.times(rate), periods),
    };
  }
  const line = lineNumber(rows, net);
  return {
    ...base,
    method: "annual tax rate schedule",
    rate: rows[line - 1].rate,
    line,
    tax: deannualize(taxFromExcessTable(net, rows), periods),
  };
}

/** Yonkers nonresident earnings tax for the payroll period (unrounded). */
function yonkersNonresidentTax(rule, periodWages, periods) {
  const annualWages = periodWages.times(periods);
  let exclusion = Dec.zero();
  if (annualWages.gt(0)) {
    for (const row of rule.exclusions) {
      if (annualWages.lte(row.upTo)) {
        exclusion = D(row.exclusion);
        break;
      }
    }
  }
  const taxable = annualWages.minus(exclusion).floorZero();
  return {
    annualWages,
    exclusion,
    taxable,
    tax: deannualize(taxable.times(rule.rate), periods),
  };
}

function wholeNumber(value, fallback) {
  return Number.isSafeInteger(value) && value >= 0 ? value : fallback;
}

function describe(calc) {
  return {
    method: calc.method,
    basis: calc.basis,
    tableSource: calc.tableSource,
    // Amounts are per payroll period for "payroll-period table" and per year
    // for "annual tax rate schedule on annualized wages" (see `basis`).
    deductionAllowance: calc.deductionAllowance.toFixed(2),
    exemptionAllowance: calc.exemptionAllowance.toFixed(2),
    totalAllowance: calc.totalAllowance.toFixed(2),
    netWages: calc.netWages.toFixed(2),
    line: calc.line === null ? "top income" : String(calc.line),
    rate: D(calc.rate).toString(),
    taxBeforeRounding: calc.tax.toString(),
  };
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const defaults = defaultCertificate(params, input);
  const explicit = input.certificate || {};
  const cert = { ...defaults, ...explicit };
  const periods = input.payPeriodsPerYear;
  const wages = Dec.fromCents(input.periodWagesCents);

  const status = Object.prototype.hasOwnProperty.call(STATUS_LABEL, cert.stateFilingStatus)
    ? cert.stateFilingStatus
    : defaults.stateFilingStatus;
  const allowances = wholeNumber(cert.allowances, defaults.allowances);
  const nycAllowances =
    explicit.nycAllowances === undefined && explicit.allowances !== undefined
      ? allowances
      : wholeNumber(cert.nycAllowances, defaults.nycAllowances);

  const nycResident =
    typeof explicit.nycResident === "boolean" ? explicit.nycResident : isNewYorkCity(input.residentLocality);
  const yonkersResident =
    typeof explicit.yonkersResident === "boolean"
      ? explicit.yonkersResident
      : !nycResident && isYonkers(input.residentLocality);
  const yonkersNonresident =
    typeof explicit.yonkersNonresidentEarningsTax === "boolean"
      ? explicit.yonkersNonresidentEarningsTax
      : !yonkersResident && isYonkers(input.workLocality);
  const exempt = cert.exempt === true;

  const assumptions = [];
  if (explicit.stateFilingStatus === undefined) {
    const why =
      input.filingStatus === "marriedSeparate"
        ? ' (married filing separately is withheld with the IT-2104 box "Married, but withhold at higher single rate")'
        : input.filingStatus === "headOfHousehold"
          ? " (Form IT-2104 has one box for single and head of household)"
          : "";
    assumptions.push(`Filing status "${input.filingStatus}" uses the New York "${STATUS_LABEL[status]}" tables${why}.`);
  }
  if (explicit.allowances === undefined) {
    const hoh =
      input.filingStatus === "headOfHousehold"
        ? ` plus ${params.certificateDefaults.headOfHouseholdAllowances} for head of household with one job (IT-2104 worksheet line 15)`
        : "";
    assumptions.push(
      `Form IT-2104 allowances assumed: ${allowances} = ${input.dependents} dependent(s)${hoh}. ` +
        "New York gives no allowance for the employee or a spouse, and no credit-based allowances are assumed."
    );
  }
  if (input.age65OrBlindCount > 0) {
    assumptions.push("Form IT-2104 has no allowance for age 65 or blindness; that count is ignored.");
  }
  if (!TABLE_PERIODS.includes(periods)) {
    assumptions.push(
      "This pay frequency has no payroll-period table in the publication; the New York State tax is computed on the annual tax rate schedule and divided by the number of pay periods."
    );
  }
  if (explicit.additionalWithholdingCents === undefined && explicit.exempt === undefined) {
    assumptions.push("No additional withholding; employee is not exempt; resident employee working in New York.");
  }

  // --- New York State -------------------------------------------------------
  const stateCalc = exactCalculation(params.state, status, allowances, wages, periods);
  const stateTax = exempt ? Dec.zero() : stateCalc.tax.round(2, "half-up");
  const stateAdditional = Dec.fromCents(wholeNumber(cert.additionalWithholdingCents, 0));
  const stateTotal = stateTax.plus(stateAdditional);

  const detail = {
    payPeriodsPerYear: String(periods),
    periodWages: wages.toFixed(2),
    stateFilingStatus: status,
    allowances: String(allowances),
    exempt: String(exempt),
    state: {
      ...describe(stateCalc),
      tax: stateTax.toFixed(2),
      additionalWithholding: stateAdditional.toFixed(2),
    },
  };
  if (exempt) {
    assumptions.push(
      "Certificate claims exemption from withholding (Form IT-2104-E): no New York State, New York City or Yonkers resident tax withheld."
    );
  }

  const localComponents = [];

  // --- New York City resident tax --------------------------------------------
  if (nycResident) {
    const nycCalc = exactCalculation(params.nyc, status, nycAllowances, wages, periods);
    const nycTax = exempt ? Dec.zero() : nycCalc.tax.round(2, "half-up");
    const nycAdditional = Dec.fromCents(wholeNumber(cert.nycAdditionalWithholdingCents, 0));
    localComponents.push({
      code: "NY-NYC",
      label: "New York City Resident Tax",
      withholdingCents: nycTax.plus(nycAdditional).toCents(),
    });
    detail.nyc = {
      ...describe(nycCalc),
      allowances: String(nycAllowances),
      tax: nycTax.toFixed(2),
      additionalWithholding: nycAdditional.toFixed(2),
    };
    if (typeof explicit.nycResident !== "boolean") {
      assumptions.push(
        `Home locality "${input.residentLocality}" is treated as New York City: New York City resident tax is withheld as a separate line.`
      );
    }
    if (explicit.nycAllowances === undefined && explicit.allowances === undefined) {
      assumptions.push(
        `New York City allowances (IT-2104 line 2) assumed: ${nycAllowances}; the New York City school tax credit allowances (worksheet line 13) are not assumed.`
      );
    }
    assumptions.push(
      "New York City resident tax is computed on annualized wages with the annual rate schedule and divided by the pay periods."
    );
  }

  // --- Yonkers ---------------------------------------------------------------
  if (yonkersResident) {
    const surcharge = exempt
      ? Dec.zero()
      : stateCalc.tax.times(params.yonkers.residentSurchargeRate).round(2, "half-up");
    const yonkersAdditional = Dec.fromCents(wholeNumber(cert.yonkersAdditionalWithholdingCents, 0));
    localComponents.push({
      code: "NY-YONKERS",
      label: "Yonkers Resident Tax Surcharge",
      withholdingCents: surcharge.plus(yonkersAdditional).toCents(),
    });
    detail.yonkers = {
      kind: "resident surcharge",
      rate: D(params.yonkers.residentSurchargeRate).toString(),
      stateTaxBeforeRounding: stateCalc.tax.toString(),
      tax: surcharge.toFixed(2),
      additionalWithholding: yonkersAdditional.toFixed(2),
    };
    if (typeof explicit.yonkersResident !== "boolean") {
      assumptions.push(
        `Home locality "${input.residentLocality}" is treated as Yonkers: the Yonkers resident income tax surcharge is withheld as a separate line.`
      );
    }
  } else if (yonkersNonresident) {
    const rule = params.yonkers.nonresidentEarningsTax;
    const calc = yonkersNonresidentTax(rule, wages, periods);
    const tax = calc.tax.round(2, "half-up");
    const yonkersAdditional = Dec.fromCents(wholeNumber(cert.yonkersAdditionalWithholdingCents, 0));
    localComponents.push({
      code: "NY-YONKERS",
      label: "Yonkers Nonresident Earnings Tax",
      withholdingCents: tax.plus(yonkersAdditional).toCents(),
    });
    detail.yonkers = {
      kind: "nonresident earnings tax",
      rate: D(rule.rate).toString(),
      annualizedWages: calc.annualWages.toFixed(2),
      annualExclusion: calc.exclusion.toFixed(2),
      annualTaxableWages: calc.taxable.toFixed(2),
      taxBeforeRounding: calc.tax.toString(),
      tax: tax.toFixed(2),
      additionalWithholding: yonkersAdditional.toFixed(2),
    };
    if (typeof explicit.yonkersNonresidentEarningsTax !== "boolean") {
      assumptions.push(
        `Work locality "${input.workLocality}" is Yonkers and the employee does not live there: the Yonkers nonresident earnings tax is withheld on all wages of this job ` +
          "(annualized wages less the exclusion, times the rate, divided by the pay periods)."
      );
    }
    if (exempt) {
      assumptions.push("The Form IT-2104-E exemption is not applied to the Yonkers nonresident earnings tax.");
    }
  }

  return result(stateTotal, detail, { assumptions, localComponents });
}

module.exports = {
  compute,
  defaultCertificate,
  // exported for tests and reviewers
  derivePeriodTable,
  exactCalculation,
  isNewYorkCity,
  isYonkers,
  stateFilingStatusFor,
  TABLE_PERIODS,
};
