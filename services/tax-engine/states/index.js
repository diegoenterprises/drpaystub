"use strict";

// State withholding registry.
//
// Each state folder holds a year-independent formula and one rule-pack file
// per year (a file may export several packs when the state changed its tables
// mid-year). A pack applies to wages PAID on or after its `effectiveFrom`
// date until a later pack takes over, which is how employers apply state
// withholding tables: the published tables stay in force until the state
// issues new ones.

const fs = require("node:fs");
const path = require("node:path");
const { parseIsoDate } = require("../federal");

const STATE_CODES = Object.freeze({
  ALABAMA: "AL", ALASKA: "AK", ARIZONA: "AZ", ARKANSAS: "AR", CALIFORNIA: "CA",
  COLORADO: "CO", CONNECTICUT: "CT", DELAWARE: "DE", FLORIDA: "FL", GEORGIA: "GA",
  HAWAII: "HI", IDAHO: "ID", ILLINOIS: "IL", INDIANA: "IN", IOWA: "IA",
  KANSAS: "KS", KENTUCKY: "KY", LOUISIANA: "LA", MAINE: "ME", MARYLAND: "MD",
  MASSACHUSETTS: "MA", MICHIGAN: "MI", MINNESOTA: "MN", MISSISSIPPI: "MS",
  MISSOURI: "MO", MONTANA: "MT", NEBRASKA: "NE", NEVADA: "NV",
  "NEW HAMPSHIRE": "NH", "NEW JERSEY": "NJ", "NEW MEXICO": "NM", "NEW YORK": "NY",
  "NORTH CAROLINA": "NC", "NORTH DAKOTA": "ND", OHIO: "OH", OKLAHOMA: "OK",
  OREGON: "OR", PENNSYLVANIA: "PA", "RHODE ISLAND": "RI", "SOUTH CAROLINA": "SC",
  "SOUTH DAKOTA": "SD", TENNESSEE: "TN", TEXAS: "TX", UTAH: "UT", VERMONT: "VT",
  VIRGINIA: "VA", WASHINGTON: "WA", "WASHINGTON DC": "DC", "WEST VIRGINIA": "WV",
  WISCONSIN: "WI", WYOMING: "WY", "PUERTO RICO": "PR", GUAM: "GU",
  "US VIRGIN ISLANDS": "VI", "AMERICAN SAMOA": "AS", "NORTHERN MARIANA ISLANDS": "MP",
});

const STATE_NAMES = Object.freeze(
  Object.fromEntries(Object.entries(STATE_CODES).map(([name, code]) => [code, name]))
);

// States that levy no income tax on wages. (New Hampshire and Tennessee tax
// no wages; Washington taxes only certain capital gains.)
const NO_WAGE_INCOME_TAX = Object.freeze(["AK", "FL", "NV", "NH", "SD", "TN", "TX", "WA", "WY"]);

// Territories whose income tax "mirrors" the Internal Revenue Code: the
// employer withholds the territory's income tax with the federal method and
// pays it to the territory instead of the IRS. Handled by the calculator.
const MIRROR_CODE_TERRITORIES = Object.freeze(["GU", "VI", "MP"]);

function normalizeStateKey(state) {
  const key = String(state ?? "").trim().toUpperCase().replace(/\s+/g, " ");
  if (STATE_NAMES[key]) return key;
  if (STATE_CODES[key]) return STATE_CODES[key];
  if (key === "DISTRICT OF COLUMBIA" || key === "WASHINGTON D.C." || key === "D.C.") return "DC";
  return null;
}

function loadState(code) {
  const dir = path.join(__dirname, code);
  if (!fs.existsSync(path.join(dir, "formula.js"))) return null;
  const packs = [];
  for (const file of fs.readdirSync(dir).filter((name) => /^\d{4}\.js$/.test(name)).sort()) {
    const exported = require(path.join(dir, file));
    for (const pack of Array.isArray(exported) ? exported : [exported]) packs.push(pack);
  }
  packs.sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? -1 : a.effectiveFrom > b.effectiveFrom ? 1 : 0));
  return { code, formula: require(path.join(dir, "formula.js")), packs };
}

const STATES = new Map();
for (const entry of fs.readdirSync(__dirname, { withFileTypes: true })) {
  if (entry.isDirectory() && /^[A-Z]{2}$/.test(entry.name)) {
    const loaded = loadState(entry.name);
    if (loaded && loaded.packs.length > 0) STATES.set(entry.name, loaded);
  }
}

/**
 * @param {string} state  upper-case state name as stored by the wizard, or USPS code
 * @param {string} paymentDate YYYY-MM-DD
 */
function resolveState(state, paymentDate) {
  const stateCode = normalizeStateKey(state);
  if (!stateCode) {
    const error = new Error(`Unknown state: ${state}`);
    error.code = "PAYROLL_TAX_STATE_UNKNOWN";
    error.status = 422;
    throw error;
  }
  const paymentYear = parseIsoDate(paymentDate).getUTCFullYear();
  const stateName = STATE_NAMES[stateCode];
  const base = { stateCode, stateName, paymentDate };

  if (NO_WAGE_INCOME_TAX.includes(stateCode)) {
    return {
      ...base,
      hasWageIncomeTax: false,
      kind: "no-wage-income-tax",
      pack: null,
      resolution: { jurisdiction: `US-${stateCode}`, exact: true, status: "official", note: `${stateName} levies no income tax on wages.` },
      compute: () => ({ withholdingCents: 0, localComponents: [], assumptions: [], detail: {} }),
    };
  }

  const loaded = STATES.get(stateCode);
  if (!loaded) {
    return {
      ...base,
      hasWageIncomeTax: false,
      kind: MIRROR_CODE_TERRITORIES.includes(stateCode) ? "mirror-code-territory" : "not-loaded",
      pack: null,
      resolution: {
        jurisdiction: `US-${stateCode}`,
        exact: MIRROR_CODE_TERRITORIES.includes(stateCode),
        status: MIRROR_CODE_TERRITORIES.includes(stateCode) ? "official" : "not-loaded",
        note: MIRROR_CODE_TERRITORIES.includes(stateCode)
          ? `${stateName} withholds its territorial income tax with the federal method.`
          : `No withholding rules are loaded for ${stateName}.`,
      },
      compute: () => ({ withholdingCents: 0, localComponents: [], assumptions: [], detail: {} }),
    };
  }

  let pack = null;
  for (const candidate of loaded.packs) {
    if (candidate.effectiveFrom <= paymentDate) pack = candidate;
  }
  let status;
  let note = null;
  if (!pack) {
    pack = loaded.packs[0];
    status = "carried-back";
    note = `${stateName}: no rules are loaded for payment dates before ${pack.effectiveFrom}; the earliest loaded rules were applied.`;
  } else if (pack.taxYear < paymentYear) {
    status = "carried-forward";
    note = `${stateName}: no ${paymentYear} withholding rules are loaded yet; the rules in force from ${pack.effectiveFrom} were applied.`;
  } else {
    status = pack.status || "official";
    if (status !== "official") {
      note = `${stateName}: the ${pack.taxYear} rules are marked ${status}.`;
    }
  }
  if (pack.params && pack.params.unverifiedParams) {
    note = `${note ? `${note} ` : ""}${stateName}: some figures await confirmation against the state's own publication.`;
  }

  return {
    ...base,
    hasWageIncomeTax: pack.hasWageIncomeTax !== false,
    kind: "state-formula",
    pack,
    resolution: {
      jurisdiction: `US-${stateCode}`,
      exact: status === "official",
      status,
      note,
      appliedTaxYear: pack.taxYear,
      appliedEffectiveFrom: pack.effectiveFrom,
    },
    compute: (input) =>
      pack.hasWageIncomeTax === false
        ? { withholdingCents: 0, localComponents: [], assumptions: [], detail: {} }
        : loaded.formula.compute(pack.params, input),
  };
}

/** Coverage report used by the status endpoint, docs and tests. */
function listStateCoverage(paymentDate) {
  return Object.values(STATE_CODES)
    .sort()
    .map((code) => {
      const resolved = resolveState(code, paymentDate);
      return {
        stateCode: code,
        stateName: resolved.stateName,
        kind: resolved.kind,
        status: resolved.resolution.status,
        appliedEffectiveFrom: resolved.resolution.appliedEffectiveFrom || null,
        note: resolved.resolution.note,
      };
    });
}

module.exports = {
  MIRROR_CODE_TERRITORIES,
  NO_WAGE_INCOME_TAX,
  STATE_CODES,
  STATE_NAMES,
  listStateCoverage,
  normalizeStateKey,
  resolveState,
};
