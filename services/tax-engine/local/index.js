"use strict";

// Local wage / earned-income / occupational taxes withheld from employees.
// The rules-*.js files are data only; this file applies them to one pay period.
//
// The wizard knows two free-text places: the employee's home city and the
// employer's city. A jurisdiction applies when one of those names matches one
// of its `matchNames` within the same state. Unknown places produce no local
// tax; nothing is guessed.

const { Dec } = require("../decimal");

const JURISDICTIONS = [
  ...require("./rules-pa-oh").jurisdictions,
  ...require("./rules-other").jurisdictions,
];

const PHILADELPHIA = "PA-PHILADELPHIA";

function normalizePlace(name) {
  return String(name ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const BY_STATE = new Map();
for (const jurisdiction of JURISDICTIONS) {
  const entry = {
    jurisdiction,
    names: new Set(jurisdiction.matchNames.map(normalizePlace)),
  };
  if (!BY_STATE.has(jurisdiction.stateCode)) BY_STATE.set(jurisdiction.stateCode, []);
  BY_STATE.get(jurisdiction.stateCode).push(entry);
}

function selectVersion(jurisdiction, paymentDate) {
  const versions = jurisdiction.versions;
  for (const version of versions) {
    if (version.effectiveFrom <= paymentDate && (version.effectiveTo === null || paymentDate <= version.effectiveTo)) {
      return { version, status: version.status || "official" };
    }
  }
  if (paymentDate < versions[0].effectiveFrom) return { version: versions[0], status: "carried-back" };
  return { version: versions[versions.length - 1], status: "carried-forward" };
}

// A place may carry several names for the same spot (city and county); a
// jurisdiction matches when any of them is one of its names.
function placeNames(place) {
  const names = Array.isArray(place.localities) ? place.localities : [place.locality];
  return names.map(normalizePlace).filter(Boolean);
}

function matchesPlace(entry, place) {
  return (
    Boolean(place) &&
    place.stateCode === entry.jurisdiction.stateCode &&
    placeNames(place).some((name) => entry.names.has(name))
  );
}

function percentAmount(wagesCents, rate) {
  return Dec.fromCents(wagesCents).times(rate).toCents();
}

/**
 * @param {object} input
 *   paymentDate, payPeriodsPerYear, periodWagesCents,
 *   work / home: { stateCode, locality } or { stateCode, localities: [city, county] },
 *   isFirstPaymentOfMonth: boolean,
 *   priorYtd: { [code]: { wagesCents, amountCents } }
 * @returns {Array<{code,label,withholdingCents,rate,basis,status}>}
 */
function computeLocalTaxes(input) {
  const { paymentDate, payPeriodsPerYear, periodWagesCents, work, home } = input;
  const priorYtd = input.priorYtd || {};
  const candidates = new Set([
    ...(BY_STATE.get(work && work.stateCode) || []),
    ...(BY_STATE.get(home && home.stateCode) || []),
  ]);
  if (candidates.size === 0 || periodWagesCents <= 0) return [];

  const annualizedWages = Dec.fromCents(periodWagesCents).times(payPeriodsPerYear);
  const percentEntries = [];
  const flatEntries = [];
  let act32Resident = null;
  let act32Work = null;
  let philadelphiaInvolved = false;

  for (const entry of candidates) {
    const { jurisdiction } = entry;
    const workMatch = matchesPlace(entry, work);
    const homeMatch = matchesPlace(entry, home);
    if (!workMatch && !homeMatch) continue;
    const { version, status } = selectVersion(jurisdiction, paymentDate);
    if (jurisdiction.code === PHILADELPHIA) philadelphiaInvolved = true;

    if (jurisdiction.kind !== "percent") {
      if (workMatch || (homeMatch && jurisdiction.withholdingRule !== "work-location-only")) {
        flatEntries.push({ jurisdiction, version, status });
      }
      continue;
    }

    switch (jurisdiction.withholdingRule) {
      case "work-location-only":
        if (workMatch) {
          const rate = homeMatch ? version.residentRate : version.nonResidentRate;
          percentEntries.push({ jurisdiction, version, status, rate, basis: homeMatch ? "resident" : "work" });
        }
        break;
      case "resident-and-nonresident":
        if (homeMatch) {
          percentEntries.push({ jurisdiction, version, status, rate: version.residentRate, basis: "resident" });
        } else {
          percentEntries.push({ jurisdiction, version, status, rate: version.nonResidentRate, basis: "work" });
        }
        break;
      case "resident-only":
        if (homeMatch) {
          percentEntries.push({ jurisdiction, version, status, rate: version.residentRate, basis: "resident" });
        }
        break;
      case "pa-act32-higher-of":
        if (homeMatch && (!act32Resident || version.residentRate > act32Resident.rate)) {
          act32Resident = { jurisdiction, version, status, rate: version.residentRate, basis: "resident" };
        }
        if (workMatch && (!act32Work || version.nonResidentRate > act32Work.rate)) {
          act32Work = { jurisdiction, version, status, rate: version.nonResidentRate, basis: "work" };
        }
        break;
      default:
        break;
    }
  }

  // Pennsylvania Act 32: one earned income tax is withheld, at the higher of
  // the home municipality's resident rate and the work municipality's
  // non-resident rate. Philadelphia's wage tax stands outside Act 32 and
  // takes its place whenever the employee lives or works in Philadelphia.
  if (!philadelphiaInvolved) {
    if (act32Resident && (!act32Work || act32Resident.rate >= act32Work.rate)) {
      percentEntries.push(act32Resident);
    } else if (act32Work) {
      percentEntries.push(act32Work);
    }
  }

  // Credit a resident city gives for tax withheld by a different work city
  // (Michigan city income tax): the home city's rate is reduced by the work
  // city's non-resident rate, up to the home city's stated credit limit.
  for (const residentEntry of percentEntries.filter((item) => item.basis === "resident")) {
    const credit = residentEntry.jurisdiction.residentCreditForWorkCityTax;
    if (credit === null || credit === undefined) continue;
    const workEntry = percentEntries.find(
      (item) =>
        item.basis === "work" &&
        item.jurisdiction.stateCode === residentEntry.jurisdiction.stateCode &&
        item.jurisdiction.code !== residentEntry.jurisdiction.code &&
        item.jurisdiction.withholdingRule === "resident-and-nonresident"
    );
    if (workEntry) {
      const reduction = Math.min(credit, workEntry.rate || 0);
      residentEntry.rate = Dec.max(0, Dec.from(residentEntry.rate).minus(reduction)).toNumber();
      residentEntry.creditedRate = reduction;
    }
  }

  const results = [];
  for (const item of percentEntries) {
    if (!item.rate) continue;
    const prior = priorYtd[item.jurisdiction.code] || { wagesCents: 0, amountCents: 0 };
    let taxableWagesCents = periodWagesCents;
    if (item.version.annualWageCap !== null && item.version.annualWageCap !== undefined) {
      const capCents = Dec.from(item.version.annualWageCap).toCents();
      taxableWagesCents = Math.min(periodWagesCents, Math.max(0, capCents - prior.wagesCents));
    }
    const withholdingCents = percentAmount(taxableWagesCents, item.rate);
    results.push({
      code: item.jurisdiction.code,
      label: item.jurisdiction.label,
      name: item.jurisdiction.name,
      withholdingCents,
      taxableWagesCents,
      periodWagesCents,
      rate: item.rate,
      basis: item.basis,
      status: item.status,
    });
  }

  for (const item of flatEntries) {
    const { jurisdiction, version, status } = item;
    const prior = priorYtd[jurisdiction.code] || { wagesCents: 0, amountCents: 0 };
    const flat = Dec.from(version.flatAmount || 0);
    if (flat.isZero()) continue;
    if (
      version.flatMinMonthlyWages !== null &&
      version.flatMinMonthlyWages !== undefined &&
      annualizedWages.div(12).lt(version.flatMinMonthlyWages)
    ) {
      continue;
    }
    let withholdingCents = 0;
    if (jurisdiction.kind === "flat-per-year") {
      // Withheld pro rata each pay period, rounded down, never beyond the annual amount.
      const perPeriod = flat.div(payPeriodsPerYear).toCents("down");
      withholdingCents = Math.max(0, Math.min(perPeriod, flat.toCents() - prior.amountCents));
    } else if (jurisdiction.kind === "flat-per-month") {
      if (payPeriodsPerYear >= 12) {
        withholdingCents = input.isFirstPaymentOfMonth ? flat.toCents() : 0;
      } else {
        withholdingCents = flat.times(12).div(payPeriodsPerYear).toCents();
      }
    } else if (jurisdiction.kind === "flat-per-week") {
      withholdingCents = flat.times(52).div(payPeriodsPerYear).toCents();
    }
    results.push({
      code: jurisdiction.code,
      label: jurisdiction.label,
      name: jurisdiction.name,
      withholdingCents,
      taxableWagesCents: periodWagesCents,
      periodWagesCents,
      rate: null,
      basis: "work",
      status,
    });
  }

  return results.sort((a, b) => (a.code < b.code ? -1 : a.code > b.code ? 1 : 0));
}

function listLocalJurisdictions() {
  return JURISDICTIONS.map((jurisdiction) => ({
    code: jurisdiction.code,
    stateCode: jurisdiction.stateCode,
    name: jurisdiction.name,
    label: jurisdiction.label,
    kind: jurisdiction.kind,
    withholdingRule: jurisdiction.withholdingRule,
  }));
}

module.exports = { computeLocalTaxes, listLocalJurisdictions, normalizePlace, selectVersion };
