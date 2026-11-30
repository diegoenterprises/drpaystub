"use strict";

// Checks a Form W-2 request before anything is produced.
// `errors` stop the form; `warnings` are shown and the form can still be made.

const {
  TAX_YEAR,
  SOCIAL_SECURITY,
  MEDICARE,
  BOX12_CODES,
  TIPPED_OCCUPATION_CODES,
  STATE_ABBREVIATIONS,
} = require("./rules-2026");

const MONEY_FIELDS = Object.freeze({
  box1: "Box 1 (wages, tips, other compensation)",
  box2: "Box 2 (federal income tax withheld)",
  box3: "Box 3 (social security wages)",
  box4: "Box 4 (social security tax withheld)",
  box5: "Box 5 (Medicare wages and tips)",
  box6: "Box 6 (Medicare tax withheld)",
  box7: "Box 7 (social security tips)",
  box8: "Box 8 (allocated tips)",
  box10: "Box 10 (dependent care benefits)",
  box11: "Box 11 (nonqualified plans)",
  stateWages1: "Box 16 (state wages), line 1",
  stateTax1: "Box 17 (state income tax), line 1",
  localWages1: "Box 18 (local wages), line 1",
  localTax1: "Box 19 (local income tax), line 1",
  stateWages2: "Box 16 (state wages), line 2",
  stateTax2: "Box 17 (state income tax), line 2",
  localWages2: "Box 18 (local wages), line 2",
  localTax2: "Box 19 (local income tax), line 2",
});

// EIN prefixes the IRS does not assign.
const INVALID_EIN_PREFIXES = new Set(["00", "07", "08", "09", "17", "18", "19", "28", "29", "49", "69", "70", "78", "79", "89", "96", "97"]);

function text(value) {
  return value === undefined || value === null ? "" : String(value).trim();
}

/** Dollar string -> integer cents, or null when it is not a plain amount. */
function toCents(value) {
  const raw = text(value).replace(/[$,\s]/g, "");
  if (raw === "") return 0;
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(raw)) return null;
  const [whole, fraction = ""] = raw.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

function digits(value) {
  return text(value).replace(/\D/g, "");
}

function validSsn(ssn) {
  if (!/^\d{9}$/.test(ssn)) return false;
  const area = ssn.slice(0, 3);
  if (area === "000" || area === "666" || area[0] === "9") return false;
  if (ssn.slice(3, 5) === "00" || ssn.slice(5) === "0000") return false;
  return true;
}

function dollars(cents) {
  return `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * @param {object} data the wizard's form data
 * @returns {{ errors: string[], warnings: string[], normalized: object }}
 */
function validateW2(data) {
  const errors = [];
  const warnings = [];
  const d = data && typeof data === "object" ? data : {};
  const normalized = {};

  // Tax year: the template is the 2026 form.
  const year = text(d.taxYear) || String(TAX_YEAR);
  if (year !== String(TAX_YEAR)) {
    errors.push(`This form is the ${TAX_YEAR} Form W-2. Tax year ${year} is not available.`);
  }
  normalized.taxYear = String(TAX_YEAR);

  // Identifiers.
  const ssn = digits(d.employeeSSN);
  if (!validSsn(ssn)) errors.push("Box a: enter the employee's full nine-digit Social Security number.");
  normalized.employeeSSN = ssn.length === 9 ? `${ssn.slice(0, 3)}-${ssn.slice(3, 5)}-${ssn.slice(5)}` : text(d.employeeSSN);

  const ein = digits(d.employerEIN);
  if (!/^\d{9}$/.test(ein) || INVALID_EIN_PREFIXES.has(ein.slice(0, 2))) {
    errors.push("Box b: enter the employer's nine-digit EIN (for example 12-3456789).");
  }
  normalized.employerEIN = ein.length === 9 ? `${ein.slice(0, 2)}-${ein.slice(2)}` : text(d.employerEIN);

  if (!text(d.employerName)) errors.push("Box c: enter the employer's name.");
  if (!text(d.employeeFirstName) || !text(d.employeeLastName)) {
    errors.push("Box e: enter the employee's first and last name.");
  }

  // Money boxes.
  const cents = {};
  for (const [field, label] of Object.entries(MONEY_FIELDS)) {
    const value = toCents(d[field]);
    if (value === null) {
      errors.push(`${label}: enter a dollar amount such as 1234.56.`);
      cents[field] = 0;
    } else {
      cents[field] = value;
      normalized[field] = value === 0 && text(d[field]) === "" ? "" : (value / 100).toFixed(2);
    }
  }

  // Social security: box 3 + box 7 cannot exceed the wage base; box 4 is 6.2%.
  const ssWages = cents.box3 + cents.box7;
  const baseCents = SOCIAL_SECURITY.wageBase * 100;
  if (ssWages > baseCents) {
    errors.push(`Boxes 3 and 7 together cannot exceed the ${TAX_YEAR} Social Security wage base of ${dollars(baseCents)}.`);
  }
  if (cents.box4 > SOCIAL_SECURITY.maxEmployeeTax * 100) {
    errors.push(`Box 4 cannot exceed ${dollars(SOCIAL_SECURITY.maxEmployeeTax * 100)} (6.2% of the ${TAX_YEAR} wage base).`);
  }
  const expectedSs = Math.round(Math.min(ssWages, baseCents) * SOCIAL_SECURITY.employeeRate);
  if (Math.abs(cents.box4 - expectedSs) > 100) {
    warnings.push(`Box 4 is ${dollars(cents.box4)}; 6.2% of boxes 3 and 7 is ${dollars(expectedSs)}.`);
  }

  // Medicare: box 6 is 1.45% of box 5 plus 0.9% above $200,000.
  const extra = Math.max(0, cents.box5 - MEDICARE.additionalThreshold * 100);
  const expectedMedicare = Math.round(cents.box5 * MEDICARE.employeeRate + extra * MEDICARE.additionalRate);
  if (Math.abs(cents.box6 - expectedMedicare) > 100) {
    warnings.push(`Box 6 is ${dollars(cents.box6)}; the Medicare tax on box 5 is ${dollars(expectedMedicare)}.`);
  }
  if (cents.box5 > 0 && cents.box5 < ssWages) {
    warnings.push("Box 5 (Medicare wages) is usually at least boxes 3 and 7 together.");
  }
  if (cents.box2 > cents.box1 && cents.box1 > 0) {
    warnings.push("Box 2 (federal tax withheld) is more than box 1 (wages).");
  }

  // Box 9 is left blank on the 2026 form.
  if (text(d.box9)) warnings.push("Box 9 is not used and is left blank.");
  normalized.box9 = "";

  // Box 12: up to four code and amount pairs.
  const seen = new Set();
  let tipsCents = 0;
  for (const letter of ["a", "b", "c", "d"]) {
    const code = text(d[`box12${letter}Code`]).toUpperCase();
    const amountText = text(d[`box12${letter}Amount`]);
    if (!code && !amountText) {
      normalized[`box12${letter}Code`] = "";
      normalized[`box12${letter}Amount`] = "";
      continue;
    }
    if (!BOX12_CODES[code]) {
      errors.push(`Box 12${letter}: "${code || "(blank)"}" is not a ${TAX_YEAR} box 12 code.`);
    }
    const amount = toCents(amountText);
    if (amount === null || amount <= 0) errors.push(`Box 12${letter}: enter the amount for code ${code}.`);
    if (seen.has(code)) warnings.push(`Box 12: code ${code} appears more than once.`);
    seen.add(code);
    if (code === "TP" && amount) tipsCents += amount;
    normalized[`box12${letter}Code`] = code;
    normalized[`box12${letter}Amount`] = amount ? (amount / 100).toFixed(2) : amountText;
  }

  // Box 14a: free text, up to three entries.
  normalized.box14aLines = [d.box14Line1, d.box14Line2, d.box14Line3].map(text).filter(Boolean).slice(0, 3);

  // Box 14b: up to two Treasury Tipped Occupation Codes, required with code TP.
  const occupationCodes = [d.box14bCode1, d.box14bCode2]
    .map((code) => text(code))
    .filter(Boolean)
    .map((code) => (/^\d{1,3}$/.test(code) ? code.padStart(3, "0") : code));
  for (const code of occupationCodes) {
    if (!Object.prototype.hasOwnProperty.call(TIPPED_OCCUPATION_CODES, code)) {
      errors.push(`Box 14b: "${code}" is not a Treasury Tipped Occupation Code (see IRS.gov/TippedOccupations).`);
    }
  }
  if (new Set(occupationCodes).size !== occupationCodes.length) {
    errors.push("Box 14b: enter each occupation code once.");
  }
  if (seen.has("TP") && occupationCodes.length === 0) {
    errors.push("Box 14b: cash tips are reported with code TP, so at least one Treasury Tipped Occupation Code is required.");
  }
  if (!seen.has("TP") && occupationCodes.length > 0) {
    warnings.push("Box 14b is used only when cash tips are reported in box 12 with code TP.");
  }
  if (tipsCents > 0 && cents.box1 > 0 && tipsCents > cents.box1) {
    warnings.push("Code TP (cash tips) is more than box 1; reported tips are part of box 1 wages.");
  }
  normalized.box14bCodes = occupationCodes.slice(0, 2);

  // Boxes 15-20.
  for (const line of [1, 2]) {
    const state = text(d[`state${line}`]).toUpperCase();
    const hasAmounts = cents[`stateWages${line}`] > 0 || cents[`stateTax${line}`] > 0;
    if (state && !STATE_ABBREVIATIONS.includes(state)) {
      errors.push(`Box 15, line ${line}: "${state}" is not a state abbreviation.`);
    }
    if (!state && hasAmounts) errors.push(`Box 15, line ${line}: enter the state for the state wages or tax.`);
    if (state && hasAmounts && !text(d[`employerStateId${line}`])) {
      warnings.push(`Box 15, line ${line}: the employer's state ID number is blank.`);
    }
    if ((cents[`localWages${line}`] > 0 || cents[`localTax${line}`] > 0) && !text(d[`localityName${line}`])) {
      errors.push(`Box 20, line ${line}: enter the locality name for the local wages or tax.`);
    }
    normalized[`state${line}`] = state;
  }

  return { errors, warnings, normalized };
}

module.exports = { validateW2, toCents, validSsn, MONEY_FIELDS };
