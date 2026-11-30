"use strict";

// EFW2 wage file for tax year 2026: the file an employer uploads to SSA
// Business Services Online (BSO) instead of sending paper Copy A.
//
// Source: SSA Publication No. 42-007, "Specifications for Filing Forms W-2
// Electronically (EFW2), Tax Year 2026", dated 11/12/2026
// (https://www.ssa.gov/employer/efw/26efw2.pdf). Positions below are the
// publication's, 1-based. Layout notes: docs/certification/efw2/.
//
// Records written: RA, then for each employer RE, RW (+ RO when needed), RT,
// RU (when any RO), and RF. RS/RV (state) are optional and SSA does not read
// them, so they are not written. Every record is 512 characters + CR/LF.

const { validateW2, toCents, validSsn } = require("./validation");
const { TAX_YEAR } = require("./rules-2026");

const RECORD_LENGTH = 512;

// ─── Field formatting ────────────────────────────────────────────────────────

/** ASCII upper case with the characters SSA's alpha fields accept. */
function alpha(value, { keep = "A-Z0-9 \\-'.,/#&" } = {}) {
  const ascii = String(value === undefined || value === null ? "" : value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase();
  return ascii.replace(new RegExp(`[^${keep}]`, "g"), " ").replace(/\s+/g, " ").trim();
}

function nameText(value) {
  return alpha(value, { keep: "A-Z \\-'" });
}

function digitsOnly(value) {
  return String(value === undefined || value === null ? "" : value).replace(/\D/g, "");
}

/** Builds one record from [start, length, value, kind] fields and checks the layout. */
function record(id, fields) {
  let out = "";
  let position = 1;
  for (const [start, length, value, kind = "a"] of fields) {
    if (start !== position) throw new Error(`EFW2 ${id}: field at ${start} expected at ${position}`);
    let text;
    if (kind === "money") {
      const cents = Number(value || 0);
      if (!Number.isSafeInteger(cents) || cents < 0) throw new Error(`EFW2 ${id} ${start}: money must be whole non-negative cents`);
      text = String(cents);
      if (text.length > length) throw new Error(`EFW2 ${id} ${start}: amount too large for ${length} digits`);
      text = text.padStart(length, "0");
    } else if (kind === "num") {
      text = String(value).padStart(length, "0");
      if (text.length > length) throw new Error(`EFW2 ${id} ${start}: number too long`);
    } else if (kind === "blank") {
      text = " ".repeat(length);
    } else {
      text = String(value === undefined || value === null ? "" : value).slice(0, length).padEnd(length, " ");
    }
    out += text;
    position += length;
  }
  if (out.length !== RECORD_LENGTH || position !== RECORD_LENGTH + 1) {
    throw new Error(`EFW2 ${id}: record is ${out.length} characters`);
  }
  if (!out.startsWith(id)) throw new Error(`EFW2 ${id}: wrong identifier`);
  return out;
}

const blank = (start, length) => [start, length, "", "blank"];

function zipParts(zip) {
  const d = digitsOnly(zip);
  return { zip: d.slice(0, 5), ext: d.length === 9 ? d.slice(5) : "" };
}

// ─── Submitter and employer settings ─────────────────────────────────────────

const KINDS_OF_EMPLOYER = Object.freeze({
  N: "None apply (most private employers)",
  T: "Tax-exempt 501(c) organization, not government",
  S: "State or local government, not 501(c)",
  Y: "State or local government that is also 501(c)(3)",
  F: "Federal government",
});

const EMPLOYMENT_CODES = Object.freeze({
  R: "Regular (Form 941)",
  F: "Regular (Form 944)",
  A: "Agriculture (Form 943)",
  H: "Household (Schedule H)",
  M: "Military (Form 941)",
  Q: "Medicare qualified government employment (Form 941)",
  X: "Railroad (CT-1)",
});

const PREPARER_CODES = Object.freeze({ L: "Self-prepared", A: "Accounting firm", S: "Service bureau", P: "Parent company", O: "Other" });

// EIN prefixes the RA record does not accept (SSA Pub. 42-007, RA positions 3-11).
const RA_INVALID_EIN_PREFIXES = new Set(["07", "08", "09", "17", "18", "19", "28", "29", "49", "69", "70", "78", "79", "89"]);

function luhnValid(digits) {
  let sum = 0;
  for (let i = 0; i < digits.length; i += 1) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0;
}

/** "S-XXXXXX-Y": six digits and a Luhn check digit over them. */
function validSignaturePin(pin) {
  const m = /^S-(\d{6})-(\d)$/.exec(pin);
  return Boolean(m && luhnValid(m[1] + m[2]));
}

function validEmail(email) {
  return /^[^\s@]{1,64}@[^\s@]+\.[A-Za-z]{2,}$/.test(email) && email.length <= 40;
}

function checkSubmitter(input) {
  const errors = [];
  const s = input || {};
  const ein = digitsOnly(s.ein);
  if (!/^\d{9}$/.test(ein) || RA_INVALID_EIN_PREFIXES.has(ein.slice(0, 2)) || ein.startsWith("00")) {
    errors.push("Submitter EIN: enter the nine-digit EIN used to register your BSO User ID.");
  }
  const userId = String(s.bsoUserId || "").trim().toUpperCase();
  if (!/^[A-Z0-9]{8}$/.test(userId)) errors.push("BSO User ID: enter the eight-character User ID from SSA Business Services Online.");
  if (!nameText(s.contactName)) errors.push("Contact name: enter the person SSA should contact about this file.");
  const phone = digitsOnly(s.contactPhone);
  if (phone.length < 10 || phone.length > 15) errors.push("Contact phone: enter the phone number with area code.");
  const email = String(s.contactEmail || "").trim();
  if (!validEmail(email)) errors.push("Contact email: enter a valid email address of 40 characters or fewer.");
  if (!alpha(s.companyName)) errors.push("Submitter company name: enter the company that is submitting the file.");
  const preparer = String(s.preparerCode || "L").toUpperCase();
  if (!PREPARER_CODES[preparer]) errors.push("Preparer code: choose who prepared the file.");
  return {
    errors,
    value: {
      ein,
      userId,
      companyName: alpha(s.companyName),
      address1: alpha(s.address1),
      address2: alpha(s.address2),
      city: alpha(s.city),
      state: alpha(s.state, { keep: "A-Z" }).slice(0, 2),
      zip: zipParts(s.zip),
      contactName: nameText(s.contactName),
      contactPhone: phone,
      contactPhoneExt: digitsOnly(s.contactPhoneExt).slice(0, 5),
      contactEmail: email,
      preparerCode: preparer,
    },
  };
}

function checkEmployerSettings(input, label) {
  const errors = [];
  const e = input || {};
  const kind = String(e.kindOfEmployer || "N").toUpperCase();
  if (!KINDS_OF_EMPLOYER[kind]) errors.push(`${label}: choose the kind of employer.`);
  const employment = String(e.employmentCode || "R").toUpperCase();
  if (!EMPLOYMENT_CODES[employment]) errors.push(`${label}: choose the employment code.`);
  const pin = String(e.signaturePin || "").trim().toUpperCase();
  if (pin && !validSignaturePin(pin)) errors.push(`${label}: the Employer Signature PIN must look like S-123456-7 and pass its check digit.`);
  const phone = digitsOnly(e.contactPhone);
  if (phone && (phone.length < 10 || phone.length > 15)) errors.push(`${label}: the employer contact phone needs an area code.`);
  const email = String(e.contactEmail || "").trim();
  if (email && !validEmail(email)) errors.push(`${label}: the employer contact email is not valid.`);
  return {
    errors,
    value: {
      kind,
      employment,
      pin,
      terminating: e.terminatingBusiness ? "1" : "0",
      contactName: nameText(e.contactName),
      contactPhone: phone,
      contactEmail: email,
    },
  };
}

// ─── One W-2 -> employee fields ──────────────────────────────────────────────

// Box 12 code -> [record, position] in the TY2026 layout.
const BOX12_POSITIONS = Object.freeze({
  D: ["RW", 287], E: ["RW", 298], F: ["RW", 309], G: ["RW", 320], H: ["RW", 331],
  W: ["RW", 364], Q: ["RW", 386], C: ["RW", 408], V: ["RW", 419], Y: ["RW", 430],
  AA: ["RW", 441], BB: ["RW", 452], DD: ["RW", 463], FF: ["RW", 474],
  R: ["RO", 34], S: ["RO", 45], T: ["RO", 56], M: ["RO", 67], N: ["RO", 78], Z: ["RO", 89],
  EE: ["RO", 111], GG: ["RO", 122], HH: ["RO", 133], II: ["RO", 144],
  A: ["RO", 155], B: ["RO", 166], J: ["RO", 177], K: ["RO", 188], L: ["RO", 199], P: ["RO", 210],
  TA: ["RO", 221], TP: ["RO", 232], TT: ["RO", 243],
});

function employeeFromW2(formData, label) {
  const { errors, normalized } = validateW2(formData);
  const d = formData || {};
  const problems = errors.map((e) => `${label}: ${e}`);
  const cents = (field) => toCents(d[field]) || 0;

  const ssn = digitsOnly(normalized.employeeSSN);
  if (!validSsn(ssn)) problems.push(`${label}: the SSN cannot be filed (it may not begin with 666 or 9).`);

  const codes = {};
  for (const letter of ["a", "b", "c", "d"]) {
    const code = normalized[`box12${letter}Code`];
    if (!code) continue;
    if (!BOX12_POSITIONS[code]) {
      problems.push(`${label}: box 12 code ${code} has no place in the ${TAX_YEAR} EFW2 file.`);
      continue;
    }
    codes[code] = (codes[code] || 0) + (toCents(normalized[`box12${letter}Amount`]) || 0);
  }

  const box11 = cents("box11");
  const box11Type = String(d.box11Type || "").toLowerCase();
  if (box11 > 0 && box11Type !== "457" && box11Type !== "non457") {
    problems.push(`${label}: box 11 has an amount. Say whether it is a section 457 distribution or contribution, or not section 457.`);
  }

  const first = nameText(d.employeeFirstName);
  const last = nameText(d.employeeLastName);
  if (!first || !last) problems.push(`${label}: the employee's first and last name are required.`);

  const tipped = (normalized.box14bCodes || []).filter((c) => /^\d{3}$/.test(c));

  return {
    errors: problems,
    employee: {
      ein: digitsOnly(normalized.employerEIN),
      employerName: alpha(d.employerName),
      employerAddress1: alpha(d.employerAddress1),
      employerAddress2: alpha(d.employerAddress2),
      employerCity: alpha(d.employerCity),
      employerState: alpha(d.employerState, { keep: "A-Z" }).slice(0, 2),
      employerZip: zipParts(d.employerZip),
      ssn,
      first,
      middle: nameText(d.employeeMiddleName || d.employeeInitial),
      last,
      suffix: nameText(d.employeeSuffix).replace(/[^A-Z]/g, "").slice(0, 4),
      address1: alpha(d.employeeAddress1),
      address2: alpha(d.employeeAddress2),
      city: alpha(d.employeeCity),
      state: alpha(d.employeeState, { keep: "A-Z" }).slice(0, 2),
      zip: zipParts(d.employeeZip),
      box: {
        1: cents("box1"), 2: cents("box2"), 3: cents("box3"), 4: cents("box4"), 5: cents("box5"),
        6: cents("box6"), 7: cents("box7"), 8: cents("box8"), 10: cents("box10"),
      },
      box11457: box11Type === "457" ? box11 : 0,
      box11Non457: box11Type === "457" ? 0 : box11,
      codes,
      statutory: d.statutoryEmployee ? "1" : "0",
      retirement: d.retirementPlan ? "1" : "0",
      sickPay: d.thirdPartySickPay ? "1" : "0",
      tippedPrimary: tipped[0] || "",
      tippedSecondary: tipped[1] || "",
    },
  };
}

// ─── Records ─────────────────────────────────────────────────────────────────

function raRecord(s) {
  return record("RA", [
    [1, 2, "RA"],
    [3, 9, s.ein],
    [12, 8, s.userId],
    blank(20, 4), // Software Vendor Code: only for off-the-shelf software (code 99)
    blank(24, 5),
    [29, 1, "0"], // not a resubmission
    blank(30, 6),
    [36, 2, "98"], // in-house program
    [38, 57, s.companyName],
    [95, 22, s.address2],
    [117, 22, s.address1],
    [139, 22, s.city],
    [161, 2, s.state],
    [163, 5, s.zip.zip],
    [168, 4, s.zip.ext],
    blank(172, 5),
    blank(177, 23),
    blank(200, 15),
    blank(215, 2),
    [217, 57, s.companyName],
    [274, 22, s.address2],
    [296, 22, s.address1],
    [318, 22, s.city],
    [340, 2, s.state],
    [342, 5, s.zip.zip],
    [347, 4, s.zip.ext],
    blank(351, 5),
    blank(356, 23),
    blank(379, 15),
    blank(394, 2),
    [396, 27, s.contactName],
    [423, 15, s.contactPhone],
    [438, 5, s.contactPhoneExt],
    blank(443, 3),
    [446, 40, s.contactEmail],
    blank(486, 3),
    blank(489, 10),
    blank(499, 1),
    [500, 1, s.preparerCode],
    blank(501, 12),
  ]);
}

function reRecord(emp, settings) {
  return record("RE", [
    [1, 2, "RE"],
    [3, 4, String(TAX_YEAR)],
    blank(7, 1), // not an agent
    [8, 9, emp.ein],
    blank(17, 9),
    [26, 1, settings.terminating],
    blank(27, 4),
    blank(31, 9),
    [40, 57, emp.employerName],
    [97, 22, emp.employerAddress2],
    [119, 22, emp.employerAddress1],
    [141, 22, emp.employerCity],
    [163, 2, emp.employerState],
    [165, 5, emp.employerZip.zip],
    [170, 4, emp.employerZip.ext],
    [174, 1, settings.kind],
    blank(175, 4),
    blank(179, 23),
    blank(202, 15),
    blank(217, 2),
    [219, 1, settings.employment],
    blank(220, 1), // Tax Jurisdiction Code blank = Form W-2
    [221, 1, "0"], // "1" only for a third-party sick pay recap filing
    [222, 27, settings.contactName],
    [249, 15, settings.contactPhone],
    blank(264, 5),
    blank(269, 10),
    [279, 40, settings.contactEmail],
    [319, 10, settings.pin],
    blank(329, 184),
  ]);
}

function rwRecord(e) {
  const c = (code) => e.codes[code] || 0;
  return record("RW", [
    [1, 2, "RW"],
    [3, 9, e.ssn],
    [12, 15, e.first],
    [27, 15, e.middle],
    [42, 20, e.last],
    [62, 4, e.suffix],
    [66, 22, e.address2],
    [88, 22, e.address1],
    [110, 22, e.city],
    [132, 2, e.state],
    [134, 5, e.zip.zip],
    [139, 4, e.zip.ext],
    blank(143, 5),
    blank(148, 23),
    blank(171, 15),
    blank(186, 2),
    [188, 11, e.box[1], "money"],
    [199, 11, e.box[2], "money"],
    [210, 11, e.box[3], "money"],
    [221, 11, e.box[4], "money"],
    [232, 11, e.box[5], "money"],
    [243, 11, e.box[6], "money"],
    [254, 11, e.box[7], "money"],
    blank(265, 11),
    [276, 11, e.box[10], "money"],
    [287, 11, c("D"), "money"],
    [298, 11, c("E"), "money"],
    [309, 11, c("F"), "money"],
    [320, 11, c("G"), "money"],
    [331, 11, c("H"), "money"],
    blank(342, 11),
    [353, 11, e.box11457, "money"],
    [364, 11, c("W"), "money"],
    [375, 11, e.box11Non457, "money"],
    [386, 11, c("Q"), "money"],
    blank(397, 11),
    [408, 11, c("C"), "money"],
    [419, 11, c("V"), "money"],
    [430, 11, c("Y"), "money"],
    [441, 11, c("AA"), "money"],
    [452, 11, c("BB"), "money"],
    [463, 11, c("DD"), "money"],
    [474, 11, c("FF"), "money"],
    blank(485, 1),
    [486, 1, e.statutory],
    blank(487, 1),
    [488, 1, e.retirement],
    [489, 1, e.sickPay],
    [490, 3, e.tippedPrimary],
    [493, 3, e.tippedSecondary],
    blank(496, 17),
  ]);
}

const RO_MONEY = Object.freeze([
  [12, (e) => e.box[8]],
  [23, () => 0], // combined codes A and B: valid only through tax year 2025
  [34, (e) => e.codes.R || 0],
  [45, (e) => e.codes.S || 0],
  [56, (e) => e.codes.T || 0],
  [67, (e) => e.codes.M || 0],
  [78, (e) => e.codes.N || 0],
  [89, (e) => e.codes.Z || 0],
]);
const RO_MONEY_2 = Object.freeze([
  [111, "EE"], [122, "GG"], [133, "HH"], [144, "II"], [155, "A"], [166, "B"], [177, "J"],
  [188, "K"], [199, "L"], [210, "P"], [221, "TA"], [232, "TP"], [243, "TT"],
]);

function roValues(e) {
  return [...RO_MONEY.map(([, get]) => get(e)), ...RO_MONEY_2.map(([, code]) => e.codes[code] || 0)];
}

function roRecord(e) {
  return record("RO", [
    [1, 2, "RO"],
    blank(3, 9),
    ...RO_MONEY.map(([start, get]) => [start, 11, get(e), "money"]),
    blank(100, 11),
    ...RO_MONEY_2.map(([start, code]) => [start, 11, e.codes[code] || 0, "money"]),
    blank(254, 21),
    // Puerto Rico and territory fields: not used for Form W-2 (Tax Jurisdiction blank).
    [275, 11, 0, "money"], [286, 11, 0, "money"], [297, 11, 0, "money"], [308, 11, 0, "money"],
    [319, 11, 0, "money"], [330, 11, 0, "money"], [341, 11, 0, "money"],
    blank(352, 11),
    [363, 11, 0, "money"], [374, 11, 0, "money"],
    blank(385, 128),
  ]);
}

function sum(list, get) {
  return list.reduce((acc, e) => acc + get(e), 0);
}

function rtRecord(list) {
  const t = (get) => sum(list, get);
  const c = (code) => (e) => e.codes[code] || 0;
  return record("RT", [
    [1, 2, "RT"],
    [3, 7, list.length, "num"],
    [10, 15, t((e) => e.box[1]), "money"],
    [25, 15, t((e) => e.box[2]), "money"],
    [40, 15, t((e) => e.box[3]), "money"],
    [55, 15, t((e) => e.box[4]), "money"],
    [70, 15, t((e) => e.box[5]), "money"],
    [85, 15, t((e) => e.box[6]), "money"],
    [100, 15, t((e) => e.box[7]), "money"],
    blank(115, 15),
    [130, 15, t((e) => e.box[10]), "money"],
    [145, 15, t(c("D")), "money"],
    [160, 15, t(c("E")), "money"],
    [175, 15, t(c("F")), "money"],
    [190, 15, t(c("G")), "money"],
    [205, 15, t(c("H")), "money"],
    blank(220, 15),
    [235, 15, t((e) => e.box11457), "money"],
    [250, 15, t(c("W")), "money"],
    [265, 15, t((e) => e.box11Non457), "money"],
    [280, 15, t(c("Q")), "money"],
    [295, 15, t(c("DD")), "money"],
    [310, 15, t(c("C")), "money"],
    [325, 15, 0, "money"], // income tax withheld by a third-party payer of sick pay (W-3 only)
    [340, 15, t(c("V")), "money"],
    [355, 15, t(c("Y")), "money"],
    [370, 15, t(c("AA")), "money"],
    [385, 15, t(c("BB")), "money"],
    [400, 15, t(c("FF")), "money"],
    blank(415, 98),
  ]);
}

function ruRecord(list, roCount) {
  const t = (get) => sum(list, get);
  const c = (code) => (e) => e.codes[code] || 0;
  return record("RU", [
    [1, 2, "RU"],
    [3, 7, roCount, "num"],
    [10, 15, t((e) => e.box[8]), "money"],
    [25, 15, 0, "money"], // combined codes A and B: valid only through tax year 2025
    [40, 15, t(c("R")), "money"],
    [55, 15, t(c("S")), "money"],
    [70, 15, t(c("T")), "money"],
    [85, 15, t(c("M")), "money"],
    [100, 15, t(c("N")), "money"],
    [115, 15, t(c("Z")), "money"],
    blank(130, 15),
    [145, 15, t(c("EE")), "money"],
    [160, 15, t(c("GG")), "money"],
    [175, 15, t(c("HH")), "money"],
    [190, 15, t(c("II")), "money"],
    [205, 15, t(c("A")), "money"],
    [220, 15, t(c("B")), "money"],
    [235, 15, t(c("J")), "money"],
    [250, 15, t(c("K")), "money"],
    [265, 15, t(c("L")), "money"],
    [280, 15, t(c("P")), "money"],
    [295, 15, t(c("TA")), "money"],
    [310, 15, t(c("TP")), "money"],
    [325, 15, t(c("TT")), "money"],
    blank(340, 15),
    [355, 15, 0, "money"], [370, 15, 0, "money"], [385, 15, 0, "money"], [400, 15, 0, "money"],
    [415, 15, 0, "money"], [430, 15, 0, "money"], [445, 15, 0, "money"],
    [460, 15, 0, "money"], [475, 15, 0, "money"],
    blank(490, 23),
  ]);
}

function rfRecord(count) {
  return record("RF", [[1, 2, "RF"], blank(3, 5), [8, 9, count, "num"], blank(17, 496)]);
}

// ─── File ────────────────────────────────────────────────────────────────────

/**
 * @param {object} input
 * @param {object} input.submitter  RA details (EIN, BSO User ID, contact, company)
 * @param {Array<{label:string, formData:object}>} input.w2s  paid W-2s for tax year 2026
 * @param {object} [input.employers] settings per employer EIN (kind, employment code, PIN, contact)
 * @returns {{ ok: boolean, errors: string[], text?: string, summary?: object }}
 */
function buildEfw2File({ submitter, w2s, employers = {} }) {
  const errors = [];
  if (!Array.isArray(w2s) || w2s.length === 0) {
    return { ok: false, errors: ["Choose at least one paid 2026 W-2."] };
  }
  const sub = checkSubmitter(submitter);
  errors.push(...sub.errors);

  const groups = new Map();
  for (const item of w2s) {
    const { errors: problems, employee } = employeeFromW2(item.formData, item.label || "W-2");
    errors.push(...problems);
    if (!groups.has(employee.ein)) groups.set(employee.ein, []);
    groups.get(employee.ein).push(employee);
  }

  const settingsByEin = new Map();
  for (const [ein, list] of groups) {
    const label = `Employer ${ein.slice(0, 2)}-${ein.slice(2)} (${list[0].employerName || "no name"})`;
    const raw = employers[ein] || employers[`${ein.slice(0, 2)}-${ein.slice(2)}`] || employers.default || {};
    const settings = checkEmployerSettings(raw, label);
    errors.push(...settings.errors);
    settingsByEin.set(ein, settings.value);
    const ssns = list.map((e) => e.ssn);
    if (new Set(ssns).size !== ssns.length) {
      errors.push(`${label}: the same SSN appears on more than one W-2. Combine them into one W-2 per employee.`);
    }
  }

  if (errors.length) return { ok: false, errors };

  const lines = [raRecord(sub.value)];
  let total = 0;
  const summary = { employers: [] };
  for (const [ein, list] of groups) {
    const settings = settingsByEin.get(ein);
    lines.push(reRecord(list[0], settings));
    let roCount = 0;
    for (const e of list) {
      lines.push(rwRecord(e));
      if (roValues(e).some((v) => v > 0)) {
        lines.push(roRecord(e));
        roCount += 1;
      }
    }
    lines.push(rtRecord(list));
    if (roCount > 0) lines.push(ruRecord(list, roCount));
    total += list.length;
    summary.employers.push({ ein, name: list[0].employerName, employees: list.length, optionalRecords: roCount });
  }
  lines.push(rfRecord(total));

  for (const line of lines) {
    if (line.length !== RECORD_LENGTH || /[^\x20-\x7e]/.test(line)) throw new Error("EFW2: record is not 512 printable ASCII characters");
  }
  summary.records = lines.length;
  summary.employees = total;
  return { ok: true, errors: [], text: lines.join("\r\n") + "\r\n", summary };
}

module.exports = {
  buildEfw2File,
  validSignaturePin,
  KINDS_OF_EMPLOYER,
  EMPLOYMENT_CODES,
  PREPARER_CODES,
  RECORD_LENGTH,
  // exported for tests
  _internal: { record, rwRecord, roRecord, rtRecord, ruRecord, employeeFromW2, alpha, nameText },
};
