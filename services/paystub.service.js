"use strict";

// Paystub service: turns the wizard's stored answers into the figures printed
// on each stub. All tax arithmetic lives in services/tax-engine; this file only
// adapts the wizard's fields to the engine and the engine's cents back into the
// shape the PDF renderer expects.

const moment = require("moment");
const { ToWords } = require("to-words");
const STATE_TAX = require("../config/state-tax.json");
const { calculateLedger, PAY_FREQUENCIES } = require("./tax-engine/paystub-calculator");
const { normalizeStateKey, STATE_NAMES } = require("./tax-engine/states");

const toWords = new ToWords({
  localeCode: "en-US",
  converterOptions: {
    currency: true,
    ignoreDecimal: false,
    ignoreZeroCurrency: false,
    doNotAddOnly: true,
  },
});

const EMPLOYMENT_STATUS = {
  Hourly: "Hourly",
  Salary: "Salary",
};

// Calendar-day spans used by the routes for period start dates. These are date
// spans only; they are never used to annualize pay or tax.
const PAY_FREQUENCY = {
  Daily: 1,
  Weekly: 7,
  "Bi-Weekly": 14,
  "Semi-Monthly": 15,
  Monthly: 30.4166666667,
  Quaterly: 91.25,
  "Semi-Anually": 182.5,
  Annually: 365,
};

// Wizard pay-frequency names -> engine names (pay periods per year: 260, 52,
// 26, 24, 12, 4, 2, 1 as in IRS Publication 15-T).
const ENGINE_FREQUENCY = {
  Daily: "daily",
  Weekly: "weekly",
  "Bi-Weekly": "biweekly",
  "Semi-Monthly": "semimonthly",
  Monthly: "monthly",
  Quaterly: "quarterly",
  "Semi-Anually": "semiannual",
  Annually: "annual",
};

const MARITAL_STATUS = {
  "Single Taxpayers": "single",
  "Married Jointly & Surviving Spouses": "marriedJoint",
  "Married Filing Separately": "marriedSeparate",
  "Head of Household": "headOfHousehold",
};

const FILING_STATUS_LABEL = {
  single: "Single",
  marriedJoint: "Married filing jointly",
  marriedSeparate: "Married filing separately",
  headOfHousehold: "Head of household",
};

const MAX_LABEL_LENGTH = 26;

function formatNumber(number) {
  return Number(number).toFixed(2);
}

function centsToString(cents) {
  return (cents / 100).toFixed(2);
}

function toCents(value) {
  const parsed = typeof value === "number" ? value : parseFloat(String(value ?? "").replace(/[$,\s]/g, ""));
  if (!Number.isFinite(parsed)) return 0;
  return Math.round(parsed * 100 + (parsed >= 0 ? 1e-7 : -1e-7));
}

function areDatesEqual(a, b) {
  return (
    moment(a).isSame(b, "year") &&
    moment(a).isSame(b, "month") &&
    moment(a).isSame(b, "day")
  );
}

function convertDate(date) {
  const [day, month, year] = (date || "").split("/");
  if (!day || !month || !year) return null;
  return moment()
    .year(parseInt(year, 10))
    .month(parseInt(month, 10) - 1)
    .date(parseInt(day, 10))
    .toDate();
}

/** "DD/MM/YYYY" (wizard storage format) -> "YYYY-MM-DD", or null. */
function dmyToIso(value) {
  if (typeof value !== "string") return null;
  const match = /^\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(value);
  if (!match) return null;
  const iso = `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}`;
  const parsed = new Date(`${iso}T00:00:00.000Z`);
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== iso) return null;
  return iso;
}

function dateToIso(date) {
  if (!date) return null;
  const m = moment(date);
  return m.isValid() ? m.format("YYYY-MM-DD") : null;
}

function isoToDisplay(iso) {
  return `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}`;
}

function addDays(iso, days) {
  const date = new Date(`${iso}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function lastDayOfMonth(year, monthIndex) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function addMonths(iso, months) {
  const year = Number(iso.slice(0, 4));
  const monthIndex = Number(iso.slice(5, 7)) - 1 + months;
  const day = Number(iso.slice(8, 10));
  const targetYear = year + Math.floor(monthIndex / 12);
  const targetMonth = ((monthIndex % 12) + 12) % 12;
  const targetDay = Math.min(day, lastDayOfMonth(targetYear, targetMonth));
  return new Date(Date.UTC(targetYear, targetMonth, targetDay)).toISOString().slice(0, 10);
}

/** The pay date one period before `iso` for the given pay frequency. */
function previousPayDate(iso, frequency) {
  switch (frequency) {
    case "daily": {
      let previous = addDays(iso, -1);
      while ([0, 6].includes(new Date(`${previous}T00:00:00.000Z`).getUTCDay())) {
        previous = addDays(previous, -1);
      }
      return previous;
    }
    case "weekly":
      return addDays(iso, -7);
    case "biweekly":
      return addDays(iso, -14);
    case "semimonthly": {
      const year = Number(iso.slice(0, 4));
      const monthIndex = Number(iso.slice(5, 7)) - 1;
      const day = Number(iso.slice(8, 10));
      if (day > 15) {
        return new Date(Date.UTC(year, monthIndex, day - 15)).toISOString().slice(0, 10);
      }
      const previousYear = monthIndex === 0 ? year - 1 : year;
      const previousMonth = monthIndex === 0 ? 11 : monthIndex - 1;
      const previousDay = Math.min(day + 15, lastDayOfMonth(previousYear, previousMonth));
      return new Date(Date.UTC(previousYear, previousMonth, previousDay)).toISOString().slice(0, 10);
    }
    case "monthly":
      return addMonths(iso, -1);
    case "quarterly":
      return addMonths(iso, -3);
    case "semiannual":
      return addMonths(iso, -6);
    case "annual":
      return addMonths(iso, -12);
    default:
      throw new Error("Invalid Pay Frequency");
  }
}

function getPaystubDTO({ employee_state, maritial_status, employment_status, employee_name }) {
  if (!Object.keys(STATE_TAX).includes(employee_state) || !normalizeStateKey(employee_state)) {
    return "Invalid State";
  }
  if (!Object.keys(MARITAL_STATUS).includes(maritial_status)) {
    return "Invalid Marital Status";
  }
  if (!Object.keys(EMPLOYMENT_STATUS).includes(employment_status)) {
    return "Invalid Employement Status";
  }
  if (!employee_name) {
    return "No Employee Name";
  }
  return {};
}

function shortLabel(label) {
  let text = String(label || "")
    .replace(/Occupational License Fee/i, "Occ. License Fee")
    .replace(/Occupational Privilege Tax/i, "Occ. Privilege Tax")
    .replace(/Occupational Tax/i, "Occ. Tax")
    .replace(/City Income Tax/i, "City Tax")
    .replace(/City Service Fee/i, "Service Fee")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length > MAX_LABEL_LENGTH) text = `${text.slice(0, MAX_LABEL_LENGTH - 1).trimEnd()}.`;
  return text;
}

function stateIncomeTaxLabel(stateCode) {
  if (stateCode === "DC") return "DC Income Tax";
  if (stateCode === "PR") return "PR Income Tax";
  return `${stateCode} State Income Tax`;
}

/** County recorded by the address lookup ("Montgomery County"), if any. */
function verifiedCounty(value) {
  if (!value) return "";
  try {
    const parsed = typeof value === "string" ? JSON.parse(value) : value;
    return parsed && typeof parsed.county === "string" ? parsed.county.trim() : "";
  } catch (error) {
    return "";
  }
}

/**
 * The short lines printed under "Exemptions/Allowances": the federal
 * withholding basis, Form W-4 credits and extra withholding when present, the
 * state, and the rule year, exactly as computed.
 */
function withholdingLines(result, filingStatus, stateCode) {
  if (result.isContractor) {
    return ["Independent contractor (Form 1099-NEC)", "No tax withheld from this payment"];
  }
  const w4 = result.w4 || {};
  const dollars = (cents, digits) =>
    (cents / 100).toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const federalParts = [FILING_STATUS_LABEL[filingStatus]];
  if (w4.step2Checked) federalParts.push("two jobs");
  // Form W-4 Step 3 credits and Step 4(c) extra withholding get their own line
  // so nothing is cut off in the narrow header column.
  const w4Parts = [];
  if (w4.step3CreditsCents > 0) w4Parts.push(`credits $${dollars(w4.step3CreditsCents, 0)}`);
  if (w4.step4AdditionalWithholdingCents > 0) {
    w4Parts.push(`extra $${dollars(w4.step4AdditionalWithholdingCents, 2)} per period`);
  }
  const stateName = STATE_NAMES[stateCode] || stateCode;
  const titleCase = stateName === "WASHINGTON DC"
    ? "District of Columbia"
    : stateName.toLowerCase().replace(/\b[a-z]/g, (letter) => letter.toUpperCase()).replace(/\bUs\b/, "US");
  const stateLine = result.rules.state.appliedTaxYear === null && !result.taxes.territorialIncomeTaxLabel
    ? `State: ${titleCase} (no wage income tax)`
    : `State: ${titleCase}`;
  const lines = [`Federal: ${federalParts.join(", ")}`];
  if (w4Parts.length > 0) lines.push(`Form W-4: ${w4Parts.join(", ")}`);
  lines.push(stateLine, `Tax rules: ${result.rules.federal.taxYear}`);
  return lines;
}

function itemKey(text) {
  return String(text || "").trim().toLowerCase();
}

/**
 * Year-to-date amounts for user-entered lines (additions, deductions).
 * Each row may carry a "YTD Amount" typed by the user for the first stub it
 * appears on; later stubs in the same batch add their own current amounts.
 * A line with no typed YTD that appears on every stub of the batch is treated
 * as recurring and assumed to have been paid in the earlier periods too.
 */
function buildItemHistory(stubs, field, priorPeriodCount, honorTypedYtd) {
  const totalsByKey = new Map();
  for (const stub of stubs) {
    for (const row of stub[field]) {
      const key = itemKey(row.label);
      if (!totalsByKey.has(key)) {
        totalsByKey.set(key, {
          occurrences: 0,
          firstAmountCents: row.amountCents,
          // A typed year-to-date amount describes the year of the first stub
          // only; a later calendar year starts again from zero.
          typedYtdCents: honorTypedYtd ? row.ytdCents : 0,
          running: 0,
        });
      }
      totalsByKey.get(key).occurrences += 1;
    }
  }
  const priorByKey = new Map();
  for (const [key, info] of totalsByKey) {
    let priorTotalCents = 0;
    if (info.typedYtdCents > info.firstAmountCents) {
      priorTotalCents = info.typedYtdCents - info.firstAmountCents;
    } else if (info.typedYtdCents === 0 && info.occurrences === stubs.length) {
      priorTotalCents = info.firstAmountCents * priorPeriodCount;
    }
    priorByKey.set(key, priorTotalCents);
  }
  return priorByKey;
}

/**
 * Computes every stub of a stored paystub request.
 * @param {object} stored the wizard's saved answers (Paystub.params)
 * @returns {Array<object>} one params object per pay date, in the stored order
 */
function buildPaystubSeries(stored) {
  const frequency = ENGINE_FREQUENCY[stored.pay_frequency];
  if (!frequency) throw new Error("Invalid Pay Frequency");
  const periodsPerYear = PAY_FREQUENCIES[frequency];
  const filingStatus = MARITAL_STATUS[stored.maritial_status];
  if (!filingStatus) throw new Error("Invalid Marital Status");
  const stateCode = normalizeStateKey(stored.employee_state);
  if (!stateCode) throw new Error("Invalid State");
  const payDates = Array.isArray(stored.pay_dates) ? stored.pay_dates : [];
  if (payDates.length === 0) throw new Error("No pay dates were provided");

  const rowsFor = (rows, payDate) =>
    (rows || []).filter((row) => {
      const a = dmyToIso(row.payDate);
      const b = dmyToIso(payDate);
      return a && b && a === b;
    });

  // 1. One record per requested stub.
  const stubs = payDates.map((payDate, index) => {
    const periodEnd = dmyToIso(payDate);
    if (!periodEnd) throw new Error("Invalid pay date");
    const paymentDate = dmyToIso((stored.actual_pay_dates || [])[index]) || periodEnd;
    let regularCents;
    if (stored.employment_status === EMPLOYMENT_STATUS.Salary) {
      regularCents = Math.round(toCents(stored.annual_salary) / periodsPerYear);
    } else if (stored.employment_status === EMPLOYMENT_STATUS.Hourly) {
      const hours = parseFloat((stored.hours_worked || [])[index]);
      const rate = parseFloat(stored.hourly_rate);
      regularCents = Number.isFinite(hours) && Number.isFinite(rate) ? Math.round(rate * hours * 100 + 1e-7) : 0;
    } else {
      throw new Error("Invalid Employment Status");
    }
    const additions = rowsFor(stored.additions, payDate).map((row) => ({
      label: row.description || "Additional Earnings",
      amountCents: Math.max(0, toCents(row.amount)),
      ytdCents: Math.max(0, toCents(row.ytdAmount)),
    }));
    const deductions = rowsFor(stored.deductions, payDate).map((row) => ({
      label: row.description || "Deduction",
      amountCents: Math.max(0, toCents(row.amount)),
      ytdCents: Math.max(0, toCents(row.ytdAmount)),
    }));
    const benefits = rowsFor(stored.otherBenefits, payDate).map((row) => ({
      label: row.title || "",
      amount: row.amount,
    }));
    const grossCents = Math.max(0, regularCents) + additions.reduce((sum, row) => sum + row.amountCents, 0);
    return { index, payDate, periodEnd, paymentDate, regularCents: Math.max(0, regularCents), additions, deductions, benefits, grossCents };
  });

  const isContractor = String(stored.worker_type || "").trim().toLowerCase() === "contractor";
  const profile = {
    state: stateCode,
    workState: normalizeStateKey(stored.company_state) || stateCode,
    workerType: isContractor ? "contractor" : "employee",
    filingStatus,
    payFrequency: frequency,
    dependents: stored.noOfDependants,
    otherDependents: stored.w4_other_dependents,
    age65OrBlindCount: stored.blindExemptions,
    w4Step2Checked: stored.w4_multiple_jobs === true || stored.w4_multiple_jobs === "true",
    extraFederalWithholdingCents: Math.max(0, toCents(stored.w4_extra_withholding)),
    homeLocality: stored.employee_city || "",
    workLocality: stored.company_city || "",
    homeCounty: stored.employee_county || verifiedCounty(stored.employee_address_verified),
    workCounty: stored.company_county || verifiedCounty(stored.company_address_verified),
  };

  // 2. Rebuild each calendar year's ledger: the pay periods that came before
  //    the first requested stub (from January 1, or from the hire date when
  //    the employee was hired during the year), then the requested stubs.
  const hireIso = stored.EmployeeHiredIn2021 ? dmyToIso(stored.hire_date) : null;
  const years = [...new Set(stubs.map((stub) => stub.paymentDate.slice(0, 4)))].sort();
  const outputs = new Array(stubs.length);

  for (const year of years) {
    const yearStubs = stubs
      .filter((stub) => stub.paymentDate.slice(0, 4) === year)
      .sort((a, b) => (a.paymentDate < b.paymentDate ? -1 : a.paymentDate > b.paymentDate ? 1 : a.index - b.index));
    const first = yearStubs[0];
    let boundary = `${year}-01-01`;
    if (hireIso) {
      const hireThisYear = `${year}-${hireIso.slice(5)}`;
      const valid = !Number.isNaN(new Date(`${hireThisYear}T00:00:00.000Z`).valueOf());
      if (valid && hireThisYear > boundary) boundary = hireThisYear;
    }
    const priorDates = [];
    let cursor = previousPayDate(first.paymentDate, frequency);
    while (cursor >= boundary && priorDates.length < 400) {
      priorDates.unshift(cursor);
      cursor = previousPayDate(cursor, frequency);
    }

    const honorTypedYtd = year === years[0];
    const priorAdditions = buildItemHistory(yearStubs, "additions", priorDates.length, honorTypedYtd);
    const priorDeductions = buildItemHistory(yearStubs, "deductions", priorDates.length, honorTypedYtd);
    const priorAdditionsTotalCents = [...priorAdditions.values()].reduce((sum, cents) => sum + cents, 0);

    const ledgerPeriods = priorDates.map((paymentDate, position) => {
      // Earlier additions are spread evenly over the earlier periods; the
      // remainder of the division lands on the most recent one.
      let additionCents = 0;
      if (priorDates.length > 0 && priorAdditionsTotalCents > 0) {
        additionCents = Math.floor(priorAdditionsTotalCents / priorDates.length);
        if (position === priorDates.length - 1) {
          additionCents += priorAdditionsTotalCents - additionCents * priorDates.length;
        }
      }
      return { paymentDate, grossCents: first.regularCents + additionCents };
    });
    const priorCount = ledgerPeriods.length;
    for (const stub of yearStubs) ledgerPeriods.push({ paymentDate: stub.paymentDate, grossCents: stub.grossCents });

    const ledger = calculateLedger(profile, ledgerPeriods);

    const runningAdditions = new Map();
    const runningDeductions = new Map();
    let regularYtdCents = first.regularCents * priorCount;

    yearStubs.forEach((stub, position) => {
      const result = ledger[priorCount + position];
      regularYtdCents += stub.regularCents;

      const earningsLabels = ["Regular Earnings"];
      const income = [centsToString(stub.regularCents)];
      const incomeYtd = [centsToString(regularYtdCents)];
      for (const row of stub.additions) {
        const key = itemKey(row.label);
        const running = (runningAdditions.get(key) || 0) + row.amountCents;
        runningAdditions.set(key, running);
        const typedPrior = honorTypedYtd ? Math.max(0, row.ytdCents - row.amountCents) : 0;
        const prior = priorDates.length > 0 ? priorAdditions.get(key) || 0 : typedPrior;
        earningsLabels.push(row.label);
        income.push(centsToString(row.amountCents));
        incomeYtd.push(centsToString(prior + running));
      }

      const lines = [];
      const taxes = result.taxes;
      const ytd = result.ytd;
      if (result.isContractor) {
        // Nothing is withheld from an independent contractor's payment.
      } else if (taxes.territorialIncomeTaxLabel) {
        lines.push([taxes.territorialIncomeTaxLabel, taxes.territorialIncomeTaxCents, ytd.federalIncomeTaxCents]);
      } else if (stateCode !== "PR") {
        lines.push(["Federal Income Tax", taxes.federalIncomeTaxCents, ytd.federalIncomeTaxCents]);
      }
      if (!result.isContractor) {
        lines.push(["Social Security", taxes.socialSecurityCents, ytd.socialSecurityCents]);
        lines.push(["Medicare", taxes.medicareCents, ytd.medicareCents]);
      }
      const stateHasIncomeTax = !result.isContractor && result.rules.state.appliedTaxYear !== null;
      if (stateHasIncomeTax) {
        lines.push([stateIncomeTaxLabel(stateCode), taxes.stateIncomeTaxCents, ytd.stateIncomeTaxCents]);
      }
      const seen = new Set();
      for (const tax of [...taxes.statePayroll, ...taxes.local]) {
        seen.add(tax.code);
        const ytdAmount = (ytd.byCode[tax.code] || {}).amountCents || 0;
        if (tax.withholdingCents > 0 || ytdAmount > 0) lines.push([shortLabel(tax.label), tax.withholdingCents, ytdAmount]);
      }
      // Lines that applied earlier in the year but not on this payment.
      for (const [code, entry] of Object.entries(ytd.byCode)) {
        if (!seen.has(code) && entry.amountCents > 0) lines.push([shortLabel(entry.label), 0, entry.amountCents]);
      }
      const statutoryCount = lines.length;
      for (const row of stub.deductions) {
        const key = itemKey(row.label);
        const running = (runningDeductions.get(key) || 0) + row.amountCents;
        runningDeductions.set(key, running);
        const typedPrior = honorTypedYtd ? Math.max(0, row.ytdCents - row.amountCents) : 0;
        const prior = priorDates.length > 0 ? priorDeductions.get(key) || 0 : typedPrior;
        lines.push([row.label, row.amountCents, prior + running]);
      }

      const currentDeductionsCents = lines.reduce((sum, line) => sum + line[1], 0);
      const ytdDeductionsCents = lines.reduce((sum, line) => sum + line[2], 0);
      const ytdGrossCents = incomeYtd.reduce((sum, value) => sum + toCents(value), 0);
      const netPayCents = stub.grossCents - currentDeductionsCents;
      if (netPayCents < 0) {
        throw new Error("The final amount is less than zero! Please choose a higher amount!");
      }
      const percentOfGross = (cents) =>
        stub.grossCents > 0 ? ((cents / stub.grossCents) * 100).toFixed(2) : "0.00";
      const localTotalCents = taxes.local.reduce((sum, tax) => sum + tax.withholdingCents, 0);

      outputs[stub.index] = {
        check_number: (stored.check_numbers || [])[stub.index],
        pay_date: isoToDisplay(stub.periodEnd),
        endDate: isoToDisplay(stub.periodEnd),
        earnings_labels: earningsLabels,
        income,
        income_ytd: incomeYtd,
        benefits_labels: stub.benefits.map((row) => row.label),
        benefits_amount: stub.benefits.map((row) => row.amount),
        gross_income: stub.grossCents / 100,
        federalTaxPercent: percentOfGross(taxes.federalIncomeTaxCents + taxes.territorialIncomeTaxCents),
        stateIncomeTaxPercent: percentOfGross(taxes.stateIncomeTaxCents),
        medicarePercent: "1.45",
        localTaxBreakdown: {
          totalLocalTax: localTotalCents / 100,
          components: taxes.local.map((tax) => ({ code: tax.code, label: tax.label, amount: tax.withholdingCents / 100 })),
        },
        deduction_labels: lines.map((line) => line[0]),
        deductions_current: lines.map((line) => centsToString(line[1])),
        deduction_ytd: lines.map((line) => centsToString(line[2])),
        statutory_deduction_count: statutoryCount,
        ytd_gross: centsToString(ytdGrossCents),
        ytd_deductions: centsToString(ytdDeductionsCents),
        ytd_netPay: centsToString(ytdGrossCents - ytdDeductionsCents),
        // The renderer prints currentTotal on the "Gross Pay" row.
        currentTotal: centsToString(stub.grossCents),
        currentDeductions: centsToString(currentDeductionsCents),
        net_pay: centsToString(netPayCents),
        net_pay_english: toWords.convert(netPayCents / 100),
        maritial_status: stored.maritial_status,
        filing_status_label: result.isContractor ? "Independent contractor" : FILING_STATUS_LABEL[filingStatus],
        withholding_lines: withholdingLines(result, filingStatus, stateCode),
        random_number: `${Math.floor(100000 + Math.random() * 900000)}`,
        // Structured figures (integer cents) for programmatic consumers.
        tax_summary: {
          paymentDate: stub.paymentDate,
          grossCents: stub.grossCents,
          federalIncomeTaxCents: taxes.federalIncomeTaxCents,
          territorialIncomeTaxCents: taxes.territorialIncomeTaxCents,
          socialSecurityCents: taxes.socialSecurityCents,
          medicareCents: taxes.medicareCents,
          stateIncomeTaxCents: taxes.stateIncomeTaxCents,
          statePayroll: taxes.statePayroll.map((tax) => ({ code: tax.code, label: tax.label, cents: tax.withholdingCents })),
          local: taxes.local.map((tax) => ({ code: tax.code, label: tax.label, cents: tax.withholdingCents })),
          ytd: {
            grossCents: ytd.grossCents,
            federalIncomeTaxCents: ytd.federalIncomeTaxCents,
            socialSecurityCents: ytd.socialSecurityCents,
            medicareCents: ytd.medicareCents,
            stateIncomeTaxCents: ytd.stateIncomeTaxCents,
          },
          periodEnd: stub.periodEnd,
          workerType: result.isContractor ? "contractor" : "employee",
          netPayCents,
          rules: result.rules,
          notes: result.notes,
          assumptions: result.assumptions,
        },
      };
    });
  }
  return outputs;
}

/**
 * Single-period calculation kept for callers that pass one pay date at a time.
 * Year-to-date figures are rebuilt from January 1 (or the hiring date) exactly
 * as buildPaystubSeries does for a one-stub request.
 */
function generateParams({
  income,
  state,
  maritial_status,
  employee_hiring_date,
  pay_date,
  days,
  additions,
  deductions,
  otherBenefits,
  check_number,
  company_city,
  employee_city,
  pay_frequency,
  actual_pay_date,
  noOfDependants,
  blindExemptions,
  company_state,
}) {
  const frequencyName =
    pay_frequency || Object.keys(PAY_FREQUENCY).find((name) => PAY_FREQUENCY[name] === days) || "Bi-Weekly";
  const periodEndIso = dateToIso(pay_date);
  if (!periodEndIso) throw new Error("Invalid pay date");
  const toDmy = (iso) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
  const payDate = toDmy(periodEndIso);
  const paymentIso = dateToIso(actual_pay_date) || periodEndIso;
  const hireIso = dateToIso(employee_hiring_date);
  const periodsPerYear = PAY_FREQUENCIES[ENGINE_FREQUENCY[frequencyName]];
  const withDate = (rows) => (rows || []).map((row) => ({ ...row, payDate }));
  const [result] = buildPaystubSeries({
    employee_state: state,
    company_state,
    maritial_status,
    employment_status: EMPLOYMENT_STATUS.Salary,
    // `income` is already the period's regular pay.
    annual_salary: (toCents(income) * periodsPerYear) / 100,
    pay_frequency: frequencyName,
    pay_dates: [payDate],
    actual_pay_dates: [toDmy(paymentIso)],
    hire_date: hireIso ? toDmy(hireIso) : null,
    EmployeeHiredIn2021: Boolean(hireIso),
    additions: withDate(additions),
    deductions: withDate(deductions),
    otherBenefits: withDate(otherBenefits),
    check_numbers: [check_number],
    company_city,
    employee_city,
    noOfDependants,
    blindExemptions,
  });
  result.pay_date = moment(pay_date).format("MM/DD/YYYY");
  result.endDate = result.pay_date;
  return result;
}

function getComputedString({ address, address2, city, state, zipCode }) {
  let string = "";
  if (address) string += `${address} `;
  if (address2) string += `${address2} `;
  if (city) string += `${city}, `;
  if (state && STATE_TAX[state]) string += `${STATE_TAX[state].stateCode} `;
  if (zipCode) string += zipCode;
  return string.trim();
}

module.exports = {
  EMPLOYMENT_STATUS,
  ENGINE_FREQUENCY,
  MARITAL_STATUS,
  PAY_FREQUENCY,
  STATE_NAMES,
  areDatesEqual,
  buildPaystubSeries,
  convertDate,
  dmyToIso,
  formatNumber,
  generateParams,
  getComputedString,
  getPaystubDTO,
  previousPayDate,
  shortLabel,
};
