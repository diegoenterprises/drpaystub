"use strict";

// Maryland employer income tax withholding (State tax plus county / Baltimore City tax).
//
// Official method: Comptroller of Maryland, "Maryland Employer Withholding Guide",
// percentage method of withholding:
//   1. Subtract an allowance for the Standard Deduction from the employee's wages.
//   2. Multiply the amount of one withholding exemption for the payroll period by the
//      number of exemptions claimed on the employee's Form MW507.
//   3. Subtract the amount determined in step 2 from the employee's wages.
//   4. Apply the percentage rate table for the payroll period, filing status and the
//      employee's county of residence to the resulting figure.
// The percentage tables combine the State rate (never less than 4.75% for withholding)
// with the local income tax rate, so State and local tax are ONE withholding amount.
//
// How the Comptroller's tables are built (verified against the printed 2.25% and 3.20%
// tables, every payroll period, both filing statuses):
//   * rate of each row   = State rate for the bracket + local rate;
//   * "over" amounts     = annual bracket / divisor, rounded to the whole dollar;
//   * "amount" (base)    = annual tax at the bracket / divisor, rounded to the cent;
//   * divisor            = 52, 26, 24, 12, 4, 1 and, for the Daily table, 364 (weekly / 7);
//   * the per-period standard deduction and exemption amounts are printed in each table
//     and are carried in the rule pack exactly as printed.
// For a county with one local rate this module rebuilds the table for the payroll period
// from the annual brackets with those rules (so it reproduces the printed tables and
// extends them to local rates that have no printed table of their own).
//
// Anne Arundel County and Frederick County have graduated local rates and no printed
// table. For them steps 1-3 are unchanged and step 4 is computed on the annual scale of
// the same table (taxable income x divisor): State tax from the State brackets plus the
// county's own graduated tax, divided by the divisor. This is the same computation the
// USDA NFC formula publishes for the two counties.

const { D, Dec, normalizeInput, requireNonNegativeInteger, result, localityKey } = require("../_lib");

// ---------------------------------------------------------------------------
// County / Baltimore City matching
// ---------------------------------------------------------------------------

const lookupCache = new WeakMap();
const IGNORED_TOKENS = new Set(["md", "maryland", "usa", "us", "co"]);

/** Locality text -> comparable key ("Rockville, MD 20850" -> "rockville"). */
function placeKey(text) {
  return localityKey(text)
    .split(" ")
    .filter((token) => token && !/^\d{4,5}$/.test(token) && !IGNORED_TOKENS.has(token))
    .map((token) => (token === "mt" ? "mount" : token === "ft" ? "fort" : token))
    .join(" ");
}

// USPS codes of the other states ("co" is left out: it also abbreviates "County").
const OTHER_STATE_CODES = new Set(
  (
    "al ak az ar ca ct de dc fl ga hi id il in ia ks ky la me ma mi mn ms mo mt ne nv nh nj nm ny " +
    "nc nd oh ok or pa ri sc sd tn tx ut vt va wa wv wi wy"
  ).split(" ")
);
const OTHER_STATE_NAMES = new Set([
  "virginia",
  "west virginia",
  "pennsylvania",
  "delaware",
  "new jersey",
  "new york",
  "district of columbia",
  "d c",
  "washington d c",
  "washington dc",
]);

/** True when the text ends in ", <another state>" (for example "Washington, DC 20001"). */
function namesAnotherState(raw) {
  const parts = raw.split(",");
  if (parts.length < 2) return false;
  const last = parts[parts.length - 1]
    .replace(/[^a-z\s]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return OTHER_STATE_CODES.has(last) || OTHER_STATE_NAMES.has(last);
}

function countyLookup(params) {
  let lookup = lookupCache.get(params);
  if (lookup) return lookup;
  const byCountyName = new Map();
  const byPlace = new Map();
  for (const [id, county] of Object.entries(params.counties)) {
    for (const alias of [county.name, ...(county.aliases || [])]) {
      const key = placeKey(alias);
      if (key) byCountyName.set(key, id);
    }
  }
  for (const [id, county] of Object.entries(params.counties)) {
    for (const place of county.places || []) {
      const key = placeKey(place);
      // County names win over place names; the first county listing a place wins.
      if (key && !byCountyName.has(key) && !byPlace.has(key)) byPlace.set(key, id);
    }
  }
  lookup = { byCountyName, byPlace };
  lookupCache.set(params, lookup);
  return lookup;
}

/**
 * Resolves free text to a Maryland county id.
 * @returns {{ id: string, matchedBy: "county"|"place" } | null}
 */
function resolveCounty(params, text) {
  const raw = String(text ?? "").toLowerCase();
  if (!raw.trim()) return null;
  // "Baltimore County" and "Baltimore City" are different jurisdictions that share a name.
  if (/\bbaltimore\b/.test(raw)) {
    const isCounty = /\bbaltimore[\s-]+(county|co\b)/.test(raw);
    const id = isCounty ? params.baltimoreCountyId : params.baltimoreCityId;
    if (id && params.counties[id]) return { id, matchedBy: "county" };
  }
  const { byCountyName, byPlace } = countyLookup(params);
  const key = placeKey(text);
  if (key) {
    if (byCountyName.has(key)) return { id: byCountyName.get(key), matchedBy: "county" };
    if (byPlace.has(key)) return { id: byPlace.get(key), matchedBy: "place" };
  }
  // "Washington, DC", "Springfield, VA": an address in another state is never matched.
  if (namesAnotherState(raw)) return null;
  // "Rockville, Montgomery County": the one to three words in front of "County" name it.
  const beforeCounty = /((?:[a-z.']+\s+){1,3})(?:county|co\b)/.exec(raw.replace(/[^a-z.'\s]+/g, " "));
  if (beforeCounty) {
    const words = beforeCounty[1].trim().split(/\s+/);
    for (let take = Math.min(3, words.length); take >= 1; take -= 1) {
      const candidate = placeKey(words.slice(words.length - take).join(" "));
      if (candidate && byCountyName.has(candidate)) {
        return { id: byCountyName.get(candidate), matchedBy: "county" };
      }
    }
  }
  // "123 Main St, Rockville, MD 20850": try each comma-separated part on its own.
  const parts = raw.split(",").map(placeKey).filter(Boolean);
  if (parts.length > 1) {
    for (const part of parts) {
      if (byCountyName.has(part)) return { id: byCountyName.get(part), matchedBy: "county" };
    }
    for (const part of parts) {
      if (byPlace.has(part)) return { id: byPlace.get(part), matchedBy: "place" };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Rate schedules
// ---------------------------------------------------------------------------

/** Bracket an income of `amount` falls in ("over X but not over Y": boundary = lower row). */
function bracketContaining(brackets, amount) {
  let selected = brackets[0];
  for (const bracket of brackets) {
    if (D(amount).gt(bracket.over)) selected = bracket;
    else break;
  }
  return selected;
}

/** Cumulative tax on `amount` for marginal brackets [{ over, rate }]. */
function marginalTax(brackets, amount) {
  const value = D(amount);
  let tax = Dec.zero();
  for (let i = 0; i < brackets.length; i += 1) {
    const lower = D(brackets[i].over);
    if (value.lte(lower)) break;
    const upper = i + 1 < brackets.length ? D(brackets[i + 1].over) : null;
    const top = upper === null ? value : Dec.min(value, upper);
    tax = tax.plus(top.minus(lower).times(brackets[i].rate));
  }
  return tax;
}

/** Smallest published table rate that equals or exceeds `rate`. */
function publishedTableRate(params, rate) {
  const candidates = (params.publishedLocalTableRates || []).filter((published) => D(published).gte(rate));
  if (candidates.length === 0) return rate;
  return candidates.reduce((lowest, published) => (D(published).lt(lowest) ? published : lowest));
}

/**
 * Local schedule to apply: { kind, brackets: [{ over, rate }] }.
 *   "flat"     one rate on all taxable income;
 *   "marginal" each rate applies to the income inside its bracket (Anne Arundel County);
 *   "tier"     one rate, chosen by the level of taxable income, applies to all of it
 *              (Frederick County).
 */
function localSchedule(params, local, scheduleKey) {
  let brackets = local.kind === "flat" ? [{ over: 0, rate: local.rate }] : local.brackets[scheduleKey];
  if (params.localRateBasis === "published-table") {
    brackets = brackets.map((bracket) => ({
      over: bracket.over,
      rate: publishedTableRate(params, bracket.rate),
    }));
  }
  return { kind: local.kind, brackets };
}

/** Annual local tax on annual taxable income for a local schedule. */
function localAnnualTax(schedule, amount) {
  const value = D(amount).floorZero();
  if (schedule.kind === "tier") return value.times(bracketContaining(schedule.brackets, value).rate);
  return marginalTax(schedule.brackets, value);
}

/**
 * Percentage-method table for one payroll period and ONE local rate, built the way the
 * Comptroller's printed tables are: thresholds to the whole dollar, bases to the cent.
 * @returns {Array<{over: Dec, base: Dec, rate: Dec, stateRate: number}>}
 */
function percentageTable(params, { payPeriodsPerYear, scheduleKey, localRate }) {
  const divisor = params.payrollPeriods[payPeriodsPerYear].bracketDivisor;
  const stateBrackets = params.stateBrackets[scheduleKey];
  return stateBrackets.map((bracket) => {
    const annualBase = marginalTax(stateBrackets, bracket.over).plus(D(bracket.over).times(localRate));
    return {
      over: D(bracket.over).div(divisor).round(0),
      base: annualBase.div(divisor).round(2),
      rate: D(bracket.rate).plus(localRate),
      stateRate: bracket.rate,
    };
  });
}

// ---------------------------------------------------------------------------
// Form MW507
// ---------------------------------------------------------------------------

/** Form MW507 Personal Exemptions Worksheet, lines a, d, e and f. */
function mw507Worksheet(params, { scheduleKey, personalExemptions, age65OrBlindExemptions, expectedFederalAgi }) {
  const rows = params.mw507.exemptionValueByFederalAgi[scheduleKey];
  let value = rows[rows.length - 1].value;
  for (const row of rows) {
    if (row.upTo === null || D(expectedFederalAgi).lte(row.upTo)) {
      value = row.value;
      break;
    }
  }
  const lineA = D(value).times(personalExemptions);
  const lineD = D(params.mw507.age65OrBlindAmount).times(age65OrBlindExemptions);
  const lineE = lineA.plus(lineD);
  // Line f: "Divide line e by $3,200. Drop any fraction. Do not round up."
  const lineF = Number(lineE.div(params.mw507.exemptionDivisor).round(0, "down").toString());
  return { exemptionValue: value, lineA, lineD, lineE, lineF };
}

/** Certificate values assumed when the wizard supplies only the three facts (Form MW507). */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    // MW507 line 1 (total exemptions). null = derive it with the Personal Exemptions
    // Worksheet from the three entries below.
    exemptions: null,
    // Worksheet line a: personal exemptions (employee, spouse not claimed elsewhere, dependents).
    personalExemptions: 1 + spouse + (dependents || 0),
    // Worksheet line d: $1,000 each for taxpayer and/or spouse age 65 or over and/or blind.
    age65OrBlindExemptions: age65OrBlindCount || 0,
    // Expected federal adjusted gross income for the worksheet's exemption-value table.
    // null = this pay period's wages annualized.
    expectedFederalAgi: null,
    // MW507 rate box: "single" (Single; Married, but withhold at Single rate) or "joint"
    // (Married / surviving spouse / unmarried Head of Household rate).
    rateSchedule: params.filingStatusSchedule[filingStatus],
    county: null, // explicit Maryland county of residence (overrides residentLocality)
    localRate: null, // explicit single local rate as a decimal fraction (overrides the county)
    nonResident: false, // true = nonresident rate (State rate + special nonresident rate)
    additionalWithholdingCents: 0,
    exempt: false,
  };
}

// ---------------------------------------------------------------------------
// compute
// ---------------------------------------------------------------------------

function percent(rate) {
  return `${D(rate).times(100).toString()}%`;
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };
  const assumptions = [
    "Maryland's percentage method merges State and county / Baltimore City income tax into one withholding amount (reported as State tax); no separate local line is produced.",
  ];

  if (cert.exempt === true) {
    return result(
      0,
      { exempt: "true" },
      {
        assumptions: ["Employee certified exemption from Maryland withholding on Form MW507; nothing is withheld."],
        localComponents: [],
      }
    );
  }

  const periods = input.payPeriodsPerYear;
  const period = params.payrollPeriods[periods];
  const divisor = period.bracketDivisor;
  const additionalCents = requireNonNegativeInteger(
    cert.additionalWithholdingCents ?? 0,
    "certificate.additionalWithholdingCents"
  );

  // Rate table (MW507 rate box).
  const scheduleKey = cert.rateSchedule === "joint" ? "joint" : "single";
  const statusScheduleKey = params.filingStatusSchedule[input.filingStatus];
  if (supplied.rateSchedule === undefined) {
    assumptions.push(
      scheduleKey === "joint"
        ? "Rate table (a) Married Filing Joint or Head of Household is used for this filing status."
        : "Rate table (b) Single, including Married Filing Separately or Dependent, is used for this filing status."
    );
  }

  // Local rate: nonresident, explicit rate, explicit county, residentLocality, or unknown.
  let local;
  let localName;
  if (cert.nonResident === true) {
    local = { kind: "flat", rate: params.nonResidentRate };
    localName = "Nonresident";
    assumptions.push(
      `Nonresident rate used: no local tax, State rate plus the special nonresident rate of ${percent(params.nonResidentRate)}.`
    );
  } else if (cert.localRate !== null && cert.localRate !== undefined) {
    if (typeof cert.localRate !== "number" || !(cert.localRate >= 0) || cert.localRate > 0.1) {
      throw new TypeError(`certificate.localRate must be a decimal fraction, got ${cert.localRate}`);
    }
    local = { kind: "flat", rate: cert.localRate };
    localName = "Local rate supplied on the certificate";
  } else {
    const fromCertificate = cert.county ? resolveCounty(params, cert.county) : null;
    const match = fromCertificate || resolveCounty(params, input.residentLocality);
    if (match) {
      const county = params.counties[match.id];
      local = county.local;
      localName = county.name;
      if (match.matchedBy === "place") {
        assumptions.push(
          `"${fromCertificate ? cert.county : input.residentLocality}" was matched to ${county.name} from a best-effort place list; the county of residence on Form MW507 governs.`
        );
      }
    } else {
      local = { kind: "flat", rate: params.unknownCountyRate };
      localName = "Unknown Maryland county";
      assumptions.push(
        `County of residence ${input.residentLocality ? `"${input.residentLocality}" ` : ""}could not be matched to a Maryland county: the highest local rate (${percent(params.unknownCountyRate)}) is used, the rate the Comptroller's Central Payroll Bureau applies when the county is unknown.`
      );
    }
  }
  const schedule = localSchedule(params, local, scheduleKey);
  if (params.localRateBasis === "published-table") {
    assumptions.push(
      "Local rates are raised to the next rate for which the Comptroller prints a percentage table (the guide's rule for employers using the printed tables)."
    );
  }

  // Exemptions (MW507 line 1).
  const annualizedWages = Dec.fromCents(input.periodWagesCents).times(periods);
  let exemptions;
  let worksheet = null;
  if (cert.exemptions !== null && cert.exemptions !== undefined) {
    exemptions = requireNonNegativeInteger(cert.exemptions, "certificate.exemptions");
  } else {
    const personal = requireNonNegativeInteger(cert.personalExemptions, "certificate.personalExemptions");
    const ageBlind = requireNonNegativeInteger(
      cert.age65OrBlindExemptions,
      "certificate.age65OrBlindExemptions"
    );
    const agiSupplied = cert.expectedFederalAgi !== null && cert.expectedFederalAgi !== undefined;
    const expectedAgi = agiSupplied ? D(cert.expectedFederalAgi) : annualizedWages;
    worksheet = mw507Worksheet(params, {
      scheduleKey: statusScheduleKey,
      personalExemptions: personal,
      age65OrBlindExemptions: ageBlind,
      expectedFederalAgi: expectedAgi,
    });
    exemptions = worksheet.lineF;
    assumptions.push(
      `Form MW507 line 1 derived with the Personal Exemptions Worksheet: ${personal} personal exemption(s) at $${worksheet.exemptionValue} each${
        ageBlind > 0 ? ` plus ${ageBlind} x $${params.mw507.age65OrBlindAmount} for age 65 or over / blind` : ""
      } = $${worksheet.lineE.toString()}; divided by $${params.mw507.exemptionDivisor} with the fraction dropped = ${exemptions} exemption(s).`
    );
    if (worksheet.exemptionValue !== params.exemptionAnnual) {
      assumptions.push(
        `The worksheet's exemption value is $${worksheet.exemptionValue} instead of $${params.exemptionAnnual} because expected federal adjusted gross income (${
          agiSupplied ? "" : "taken as this pay period's wages annualized, "
        }$${expectedAgi.toString()}) is above the limit for the full exemption.`
      );
    }
  }

  const wages = Dec.fromCents(input.periodWagesCents);
  const detail = {
    payrollPeriod: period.label,
    rateTable:
      scheduleKey === "joint"
        ? "(a) Married Filing Joint or Head of Household"
        : "(b) Single, Married Filing Separately or Dependent",
    countyOfResidence: localName,
    localRateKind: schedule.kind,
    exemptions: String(exemptions),
    wages: wages.toString(),
  };
  if (worksheet) {
    detail.mw507ExemptionValue = String(worksheet.exemptionValue);
    detail.mw507LineE = worksheet.lineE.toString();
  }
  if (period.official === false) {
    assumptions.push(
      `Maryland prints no ${period.label.toLowerCase()} table: the annual standard deduction, exemption, minimum and brackets are divided by ${divisor}.`
    );
  }
  if (periods === 260) {
    assumptions.push(
      `Maryland's official Daily table is applied as printed: $${D(period.standardDeduction).toFixed(2)} standard deduction and $${D(period.exemption).toFixed(2)} per exemption per day (1/365 of the annual amounts), brackets at one seventh of the weekly table.`
    );
  }

  // "Do not withhold if gross wages are less than ..."
  if (wages.lt(period.minimumWages)) {
    assumptions.push(
      `Gross wages are below the "do not withhold" amount for the ${period.label.toLowerCase()} payroll period ($${D(period.minimumWages).toFixed(2)}).`
    );
    detail.belowMinimumWages = "true";
    detail.periodTax = "0";
    detail.additionalWithholding = Dec.fromCents(additionalCents).toString();
    return result(Dec.fromCents(additionalCents), detail, { assumptions, localComponents: [] });
  }

  // Steps 1-3: taxable income for the payroll period.
  const standardDeduction = D(period.standardDeduction);
  const exemptionAllowance = D(period.exemption).times(exemptions);
  const taxable = wages.minus(standardDeduction).minus(exemptionAllowance).floorZero();
  const annualScaleTaxable = taxable.times(divisor);

  // Step 4.
  let periodTax;
  if (schedule.kind === "flat") {
    // Percentage table for the payroll period and this local rate.
    const localRate = schedule.brackets[0].rate;
    const rows = percentageTable(params, { payPeriodsPerYear: periods, scheduleKey, localRate });
    let row = rows[0];
    for (const candidate of rows) {
      if (taxable.gt(candidate.over)) row = candidate;
      else break;
    }
    periodTax = row.base.plus(taxable.minus(row.over).times(row.rate)).round(2);
    Object.assign(detail, {
      rowOver: row.over.toString(),
      rowBase: row.base.toString(),
      rowRate: row.rate.toString(),
      stateRate: D(row.stateRate).toString(),
      localRate: D(localRate).toString(),
    });
  } else {
    // Graduated county: State brackets plus the county's own brackets on the annual scale.
    const stateBrackets = params.stateBrackets[scheduleKey];
    const stateAnnual = marginalTax(stateBrackets, annualScaleTaxable);
    const localAnnual = localAnnualTax(schedule, annualScaleTaxable);
    periodTax = stateAnnual.plus(localAnnual).div(divisor).round(2);
    Object.assign(detail, {
      stateAnnualTax: stateAnnual.toString(),
      localAnnualTax: localAnnual.toString(),
      stateRate: D(bracketContaining(stateBrackets, annualScaleTaxable).rate).toString(),
      localRate: D(bracketContaining(schedule.brackets, annualScaleTaxable).rate).toString(),
    });
    assumptions.push(
      `${localName} has graduated local rates and no printed percentage table: the county's own brackets are applied to taxable income on the annual scale (${
        schedule.kind === "tier"
          ? "one rate, set by the level of taxable income, on all taxable income"
          : "each rate on the income inside its bracket"
      }) and added to the State tax.`
    );
  }

  // Informational split of the single official amount.
  const localPortion = Dec.min(localAnnualTax(schedule, annualScaleTaxable).div(divisor).round(2), periodTax);

  if (additionalCents > 0) {
    assumptions.push("Additional withholding requested on Form MW507 is added to the computed amount.");
  }

  Object.assign(detail, {
    standardDeduction: standardDeduction.toString(),
    exemptionPerPeriod: D(period.exemption).toString(),
    exemptionAllowance: exemptionAllowance.toString(),
    taxableIncome: taxable.toString(),
    annualScaleTaxableIncome: annualScaleTaxable.toString(),
    periodTax: periodTax.toString(),
    localPortionInformational: localPortion.toString(),
    additionalWithholding: Dec.fromCents(additionalCents).toString(),
  });

  return result(periodTax.plus(Dec.fromCents(additionalCents)), detail, {
    assumptions,
    localComponents: [],
  });
}

module.exports = {
  compute,
  defaultCertificate,
  // Exported for tests and reviewers.
  percentageTable,
  resolveCounty,
  mw507Worksheet,
};
