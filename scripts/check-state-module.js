#!/usr/bin/env node
"use strict";

// Structural + sanity checks for a state withholding module.
//   node scripts/check-state-module.js CA [NY ...]
// Hard failures exit 1. Warnings are printed for a human to judge.

const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.resolve(__dirname, "..");
const STATES_DIR = path.join(ROOT, "services", "tax-engine", "states");
const FILING_STATUSES = ["single", "marriedJoint", "marriedSeparate", "headOfHousehold"];
const PAY_PERIODS = [1, 2, 4, 12, 24, 26, 52, 260];
// Puerto Rico's official top withholding bracket is 33 %.
const MAX_EFFECTIVE_RATE = { PR: 0.34 };
const ANNUAL_WAGES = [
  0, 1000, 5000, 9000, 12000, 15000, 18000, 22000, 26000, 30000, 36000, 42000, 50000,
  60000, 75000, 90000, 110000, 135000, 160000, 200000, 250000, 325000, 400000, 550000,
  750000, 1000000, 1500000, 2500000,
];

function loadPacks(code) {
  const dir = path.join(STATES_DIR, code);
  const packs = [];
  for (const file of fs.readdirSync(dir).filter((name) => /^\d{4}\.js$/.test(name)).sort()) {
    const exported = require(path.join(dir, file));
    for (const pack of Array.isArray(exported) ? exported : [exported]) {
      packs.push({ file, pack });
    }
  }
  return packs;
}

function checkPack(code, file, pack, errors) {
  const where = `${code}/${file}`;
  const need = (condition, message) => {
    if (!condition) errors.push(`${where}: ${message}`);
  };
  need(pack && typeof pack === "object", "pack must be an object");
  if (!pack || typeof pack !== "object") return;
  need(pack.stateCode === code, `stateCode must be ${code}`);
  need(typeof pack.stateName === "string" && pack.stateName === pack.stateName.toUpperCase(), "stateName must be upper case");
  need(Number.isInteger(pack.taxYear) && pack.taxYear >= 2024 && pack.taxYear <= 2030, "taxYear must be a year");
  need(/^\d{4}-\d{2}-\d{2}$/.test(pack.effectiveFrom || ""), "effectiveFrom must be YYYY-MM-DD");
  need(["official", "carried-forward"].includes(pack.status), 'status must be "official" or "carried-forward"');
  need(typeof pack.hasWageIncomeTax === "boolean", "hasWageIncomeTax must be boolean");
  need(Array.isArray(pack.sources) && pack.sources.length > 0, "sources must be a non-empty array");
  for (const source of pack.sources || []) {
    need(typeof source.title === "string" && source.title.length > 3, "each source needs a title");
    need(/^https:\/\//.test(source.url || ""), `source url must be https: ${source.url}`);
    need(typeof source.publisher === "string" && source.publisher.length > 2, "each source needs a publisher");
  }
  need(pack.params && typeof pack.params === "object", "params must be an object");
}

function sanity(code, file, pack, formula, errors, warnings) {
  const where = `${code}/${file}`;
  for (const filingStatus of FILING_STATUSES) {
    for (const periods of PAY_PERIODS) {
      let previous = -1;
      for (const annual of ANNUAL_WAGES) {
        const periodWagesCents = Math.round((annual * 100) / periods);
        let out;
        try {
          out = formula.compute(pack.params, {
            periodWagesCents,
            payPeriodsPerYear: periods,
            filingStatus,
            dependents: 0,
            age65OrBlindCount: 0,
          });
        } catch (error) {
          errors.push(`${where}: compute threw for ${filingStatus}/${periods}/$${annual}: ${error.message}`);
          return;
        }
        const cents = out && out.withholdingCents;
        if (!Number.isSafeInteger(cents) || cents < 0) {
          errors.push(`${where}: non-integer or negative withholding for ${filingStatus}/${periods}/$${annual}: ${cents}`);
          return;
        }
        if (!Array.isArray(out.assumptions) || !Array.isArray(out.localComponents)) {
          errors.push(`${where}: result must come from _lib.result()`);
          return;
        }
        if (periodWagesCents === 0 && cents !== 0) {
          errors.push(`${where}: zero wages must withhold zero (${filingStatus}/${periods})`);
        }
        if (cents > periodWagesCents * (MAX_EFFECTIVE_RATE[code] || 0.16) + 100) {
          errors.push(`${where}: withholding ${cents} exceeds the plausible maximum share of wages ${periodWagesCents} (${filingStatus}/${periods}/$${annual})`);
        }
        if (cents + 200 < previous) {
          warnings.push(`${where}: withholding decreases as wages rise near $${annual} (${filingStatus}/${periods}): ${previous} -> ${cents}`);
        }
        previous = cents;
      }
    }
    // More dependents should never increase withholding.
    const base = { periodWagesCents: 250000, payPeriodsPerYear: 26, filingStatus, age65OrBlindCount: 0 };
    try {
      const none = formula.compute(pack.params, { ...base, dependents: 0 }).withholdingCents;
      const three = formula.compute(pack.params, { ...base, dependents: 3 }).withholdingCents;
      if (three > none) {
        warnings.push(`${where}: 3 dependents withhold more than 0 (${filingStatus}): ${none} -> ${three}`);
      }
    } catch (error) {
      errors.push(`${where}: compute threw with dependents (${filingStatus}): ${error.message}`);
    }
  }
  // Frequency consistency on a mid-range salary.
  const annualTotals = PAY_PERIODS.map((periods) => {
    const out = formula.compute(pack.params, {
      periodWagesCents: Math.round(6500000 / periods),
      payPeriodsPerYear: periods,
      filingStatus: "single",
      dependents: 0,
      age65OrBlindCount: 0,
    });
    return out.withholdingCents * periods;
  });
  const spread = Math.max(...annualTotals) - Math.min(...annualTotals);
  if (spread > 15000) {
    warnings.push(`${where}: annualized withholding on a $65,000 salary differs by $${(spread / 100).toFixed(2)} across pay frequencies: ${annualTotals.map((c) => (c / 100).toFixed(0)).join(", ")}`);
  }
}

function checkState(code) {
  const errors = [];
  const warnings = [];
  const dir = path.join(STATES_DIR, code);
  if (!fs.existsSync(dir)) return { errors: [`${code}: folder ${dir} does not exist`], warnings };
  let packs = [];
  try {
    packs = loadPacks(code);
  } catch (error) {
    return { errors: [`${code}: cannot load rule packs: ${error.message}`], warnings };
  }
  if (!packs.some(({ pack }) => pack && pack.taxYear === 2026)) {
    errors.push(`${code}: no 2026 rule pack`);
  }
  for (const { file, pack } of packs) checkPack(code, file, pack, errors);

  const needsFormula = packs.some(({ pack }) => pack && pack.hasWageIncomeTax);
  if (needsFormula) {
    let formula;
    try {
      formula = require(path.join(dir, "formula.js"));
    } catch (error) {
      errors.push(`${code}: cannot load formula.js: ${error.message}`);
    }
    if (formula) {
      if (typeof formula.compute !== "function") errors.push(`${code}: formula.js must export compute()`);
      if (typeof formula.defaultCertificate !== "function") errors.push(`${code}: formula.js must export defaultCertificate()`);
      if (typeof formula.compute === "function" && errors.length === 0) {
        for (const { file, pack } of packs) {
          if (pack.hasWageIncomeTax) sanity(code, file, pack, formula, errors, warnings);
        }
      }
    }
    if (!fs.existsSync(path.join(ROOT, "tests", "states", `${code}.test.js`))) {
      errors.push(`${code}: tests/states/${code}.test.js is missing`);
    }
  }
  if (!fs.existsSync(path.join(ROOT, "docs", "certification", "states", `${code}.md`))) {
    errors.push(`${code}: docs/certification/states/${code}.md is missing`);
  }
  return { errors, warnings };
}

const codes = process.argv.slice(2).map((code) => code.toUpperCase());
if (codes.length === 0) {
  console.error("usage: node scripts/check-state-module.js <STATE> [...]");
  process.exit(2);
}
let failed = false;
for (const code of codes) {
  const { errors, warnings } = checkState(code);
  for (const warning of warnings.slice(0, 12)) console.log(`WARN  ${warning}`);
  if (warnings.length > 12) console.log(`WARN  ... ${warnings.length - 12} more warnings`);
  for (const error of errors) console.log(`FAIL  ${error}`);
  if (errors.length) failed = true;
  else console.log(`OK    ${code}${warnings.length ? ` (${warnings.length} warning${warnings.length === 1 ? "" : "s"})` : ""}`);
}
process.exit(failed ? 1 : 0);
