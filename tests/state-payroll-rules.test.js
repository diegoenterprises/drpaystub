"use strict";

// Structure and official numeric anchors for services/tax-engine/state-payroll/rules.js
// (DATA-CONTRACTS.md, section A). Every expected number in this file is the figure the
// state agency (or the statute it administers) published, as read on 2026-11-29.

const test = require("node:test");
const assert = require("node:assert/strict");
const rules = require("../services/tax-engine/state-payroll/rules");

const RETRIEVED_ON = "2026-11-29";
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const TAX_KEYS = ["appliesBy", "code", "label", "name", "stateCode", "versions"];
const VERSION_KEYS = [
  "annualWageBase",
  "effectiveFrom",
  "effectiveTo",
  "employeeRate",
  "maxAnnualEmployeeAmount",
  "maxWeeklyEmployeeAmount",
  "minAnnualWagesBeforeTax",
  "notes",
  "rounding",
  "sources",
  "status",
  "wageBaseKind",
];
const SOURCE_KEYS = ["publisher", "retrievedOn", "title", "url"];

const STATES = new Set(
  (
    "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT " +
    "NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY"
  ).split(" ")
);

// Federal Social Security contribution and benefit base, read from ssa.gov.
const SOCIAL_SECURITY_BASE = { 2026: 184500, 2027: 192300 };

const EXPECTED_CODES = [
  "AK-UI",
  "CA-SDI",
  "CO-FAMLI",
  "CT-PL",
  "DE-PFML",
  "HI-TDI",
  "MA-PFML-FAMILY",
  "MA-PFML-MEDICAL",
  "MD-FAMLI",
  "ME-PFML",
  "MN-PFML",
  "NJ-FLI",
  "NJ-TDI",
  "NJ-UI",
  "NJ-WF-SWF",
  "NY-PFL",
  "NY-SDI",
  "OR-PFML",
  "OR-STT",
  "PA-UC",
  "RI-TDI",
  "VT-CCC",
  "WA-CARES",
  "WA-PFML",
];

// Programmes whose 2027 figures the agency had not published on 2026-11-29.
// Move a code out of this list only when the agency's own 2027 notice has been read.
const NO_2027_YET = ["AK-UI", "DE-PFML", "HI-TDI", "RI-TDI"];

// Programmes where the employer chooses how much of the cost to pass on, so the
// recorded rate is the maximum share the employer may deduct.
const EMPLOYER_CHOOSES_SPLIT = [
  "CO-FAMLI",
  "DE-PFML",
  "HI-TDI",
  "MA-PFML-FAMILY",
  "MA-PFML-MEDICAL",
  "MD-FAMLI",
  "ME-PFML",
  "MN-PFML",
  "NY-SDI",
  "VT-CCC",
  "WA-PFML",
];

function tax(code) {
  const found = rules.taxes.filter((t) => t.code === code);
  assert.equal(found.length, 1, `expected exactly one tax with code ${code}`);
  return found[0];
}

function versionOn(code, date) {
  const hits = tax(code).versions.filter(
    (v) => v.effectiveFrom <= date && (v.effectiveTo === null || date <= v.effectiveTo)
  );
  assert.ok(hits.length <= 1, `${code} has overlapping versions on ${date}`);
  return hits[0] || null;
}

function dayAfter(isoDate) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

function isRealDate(isoDate) {
  if (!DATE.test(isoDate)) return false;
  const d = new Date(`${isoDate}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === isoDate;
}

function near(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${message}: got ${actual}, expected ${expected}`);
}

// Half-up to the cent, tolerant of binary floating point noise in the product.
function toCents(amount) {
  return Math.round(amount * 100 + 1e-6);
}

function assertNoFunctions(value, path) {
  assert.notEqual(typeof value, "function", `${path} must not be a function`);
  assert.notEqual(typeof value, "undefined", `${path} must not be undefined`);
  if (value === null || typeof value !== "object") return;
  const proto = Object.getPrototypeOf(value);
  assert.ok(
    Array.isArray(value) || proto === Object.prototype,
    `${path} must be a plain object or array`
  );
  for (const key of Object.keys(value)) assertNoFunctions(value[key], `${path}.${key}`);
}

// ---- structure -------------------------------------------------------------

test("module is data only and has the contract's top-level shape", () => {
  assert.deepEqual(Object.keys(rules).sort(), ["retrievedOn", "taxes"]);
  assert.equal(rules.retrievedOn, RETRIEVED_ON);
  assert.ok(Array.isArray(rules.taxes));
  assertNoFunctions(rules, "rules");
  assert.deepEqual(JSON.parse(JSON.stringify(rules)), rules, "must survive a JSON round trip");
});

test("codes are unique, STATE-prefixed and exactly the researched set", () => {
  const codes = rules.taxes.map((t) => t.code);
  assert.equal(new Set(codes).size, codes.length, "duplicate tax code");
  assert.deepEqual([...codes].sort(), EXPECTED_CODES);
  for (const t of rules.taxes) {
    assert.deepEqual(Object.keys(t).sort(), TAX_KEYS, `${t.code} keys`);
    assert.match(t.code, /^[A-Z]{2}(-[A-Z0-9]+)+$/, `${t.code} format`);
    assert.ok(STATES.has(t.stateCode), `${t.code} stateCode`);
    assert.ok(t.code.startsWith(`${t.stateCode}-`), `${t.code} must start with its state`);
    assert.equal(t.appliesBy, "work-state", `${t.code} appliesBy`);
    assert.equal(typeof t.label, "string");
    assert.ok(t.label.length > 0 && t.label.length <= 20, `${t.code} label length`);
    assert.ok(t.label.startsWith(`${t.stateCode} `), `${t.code} label names the state`);
    assert.equal(typeof t.name, "string");
    assert.ok(t.name.length > t.label.length, `${t.code} name`);
  }
  const labels = rules.taxes.map((t) => t.label);
  assert.equal(new Set(labels).size, labels.length, "duplicate pay-stub label");
});

test("versions are complete, ascending, non-overlapping and without gaps", () => {
  for (const t of rules.taxes) {
    assert.ok(Array.isArray(t.versions) && t.versions.length > 0, `${t.code} has versions`);
    t.versions.forEach((v, i) => {
      const where = `${t.code} version ${i}`;
      assert.deepEqual(Object.keys(v).sort(), VERSION_KEYS, `${where} keys`);
      assert.ok(isRealDate(v.effectiveFrom), `${where} effectiveFrom`);
      assert.ok(v.effectiveFrom >= "2026-01-01", `${where} starts inside the researched period`);
      if (v.effectiveTo === null) {
        assert.equal(i, t.versions.length - 1, `${where}: only the last version may be open-ended`);
      } else {
        assert.ok(isRealDate(v.effectiveTo), `${where} effectiveTo`);
        assert.ok(v.effectiveFrom <= v.effectiveTo, `${where} from <= to`);
        assert.ok(v.effectiveTo <= "2027-12-31", `${where} does not run past the announced period`);
      }
      if (i > 0) {
        const previous = t.versions[i - 1];
        assert.notEqual(previous.effectiveTo, null, `${where}: previous version is open-ended`);
        assert.equal(v.effectiveFrom, dayAfter(previous.effectiveTo), `${where} must follow the previous one with no gap or overlap`);
      }
    });
  }
});

test("version values are in range and internally consistent", () => {
  for (const t of rules.taxes) {
    for (const v of t.versions) {
      const where = `${t.code} ${v.effectiveFrom}`;
      assert.equal(v.status, "official", `${where} status`);
      assert.equal(v.rounding, "cent-half-up", `${where} rounding`);
      assert.equal(typeof v.employeeRate, "number", `${where} employeeRate type`);
      assert.ok(v.employeeRate > 0 && v.employeeRate <= 0.02, `${where} employeeRate is a decimal fraction`);
      for (const key of ["annualWageBase", "maxAnnualEmployeeAmount", "maxWeeklyEmployeeAmount", "minAnnualWagesBeforeTax"]) {
        assert.ok(v[key] === null || (typeof v[key] === "number" && v[key] > 0), `${where} ${key}`);
      }
      assert.ok(["state", "social-security", "none"].includes(v.wageBaseKind), `${where} wageBaseKind`);
      assert.equal(v.wageBaseKind === "none", v.annualWageBase === null, `${where}: wageBaseKind "none" exactly when there is no annual wage base`);
      if (v.wageBaseKind === "social-security") {
        const year = Number(v.effectiveFrom.slice(0, 4));
        assert.equal(v.effectiveTo, `${year}-12-31`, `${where}: a Social Security based version covers one calendar year`);
        assert.equal(v.annualWageBase, SOCIAL_SECURITY_BASE[year], `${where} base is the SSA base for ${year}`);
      }
      if (v.maxAnnualEmployeeAmount !== null && v.annualWageBase !== null) {
        assert.equal(toCents(v.employeeRate * v.annualWageBase), toCents(v.maxAnnualEmployeeAmount), `${where}: stated maximum equals rate x wage base`);
      }
      assert.equal(typeof v.notes, "string");
      assert.ok(v.notes.length >= 40, `${where} notes`);
    }
  }
});

test("every version cites official https sources retrieved on the stated day", () => {
  for (const t of rules.taxes) {
    for (const v of t.versions) {
      const where = `${t.code} ${v.effectiveFrom}`;
      assert.ok(Array.isArray(v.sources) && v.sources.length > 0, `${where} has sources`);
      for (const s of v.sources) {
        assert.deepEqual(Object.keys(s).sort(), SOURCE_KEYS, `${where} source keys`);
        assert.match(s.url, /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}\//i, `${where} source url must be https`);
        assert.ok(!/\s/.test(s.url), `${where} source url has no spaces`);
        assert.ok(s.title.length > 0 && s.publisher.length > 0, `${where} source title and publisher`);
        assert.equal(s.retrievedOn, RETRIEVED_ON, `${where} source retrievedOn`);
        const { hostname: host, pathname } = new URL(s.url);
        const official =
          /\.gov$/.test(host) ||
          // Connecticut Paid Leave Authority's own site.
          host === "www.ctpaidleave.org" ||
          // Agency bulletins sent through GovDelivery: Oregon Department of Revenue
          // and Colorado Department of Labor and Employment accounts only.
          (host === "content.govdelivery.com" && /^\/accounts\/(ORDOR|CODLE)\/bulletins\//.test(pathname));
        assert.ok(official, `${where}: ${s.url} is not an official agency source`);
      }
    }
  }
});

test("coverage: 2026 for every programme in force, 2027 only where officially announced", () => {
  for (const t of rules.taxes) {
    const in2026 = versionOn(t.code, "2026-06-15");
    const start2026 = versionOn(t.code, "2026-01-01");
    const end2026 = versionOn(t.code, "2026-12-31");
    if (t.code === "MD-FAMLI") {
      // Maryland payroll deductions begin January 1, 2027.
      assert.equal(in2026, null, "MD-FAMLI has no 2026 contribution");
      assert.equal(t.versions[0].effectiveFrom, "2027-01-01");
    } else {
      assert.ok(start2026 && in2026 && end2026, `${t.code} covers all of 2026`);
    }
    const start2027 = versionOn(t.code, "2027-01-01");
    const end2027 = versionOn(t.code, "2027-12-31");
    if (NO_2027_YET.includes(t.code)) {
      assert.equal(start2027, null, `${t.code}: 2027 not announced, nothing may be carried forward`);
      const last = t.versions[t.versions.length - 1];
      assert.equal(last.effectiveTo, "2026-12-31", `${t.code} ends with 2026`);
      assert.match(last.notes, /no 2027 version is given/, `${t.code} notes say 2027 is not announced`);
    } else {
      assert.ok(start2027 && end2027, `${t.code} covers all of 2027`);
    }
  }
});

test("where the employer chooses the split, the notes say the rate is the maximum", () => {
  for (const code of EMPLOYER_CHOOSES_SPLIT) {
    for (const v of tax(code).versions) {
      assert.match(v.notes, /Maximum the employer may (deduct|withhold)/, `${code} ${v.effectiveFrom}`);
    }
  }
});

// ---- official numeric anchors, one block per programme ------------------------

test("CA-SDI: EDD rate 1.3 percent for 2026 and 1.4 percent for 2027, no wage limit", () => {
  const v26 = versionOn("CA-SDI", "2026-07-01");
  const v27 = versionOn("CA-SDI", "2027-07-01");
  assert.equal(v26.employeeRate, 0.013);
  assert.equal(v27.employeeRate, 0.014);
  for (const v of [v26, v27]) {
    assert.equal(v.annualWageBase, null);
    assert.equal(v.maxAnnualEmployeeAmount, null);
    assert.equal(v.wageBaseKind, "none");
  }
});

test("HI-TDI: 0.5 percent of weekly wages, at most $7.50 a week in 2026", () => {
  const v = versionOn("HI-TDI", "2026-03-01");
  assert.equal(v.employeeRate, 0.005);
  assert.equal(v.maxWeeklyEmployeeAmount, 7.5);
  // 2026 maximum weekly wage base in the DCD notice of December 10, 2025.
  assert.equal(toCents(0.005 * 1500.21), toCents(v.maxWeeklyEmployeeAmount));
  assert.equal(v.annualWageBase, null);
});

test("NJ worker rates and taxable wage bases for 2026 and 2027", () => {
  const expected = {
    "NJ-UI": { 2026: [0.003825, 44800], 2027: [0.003825, 46400] },
    "NJ-WF-SWF": { 2026: [0.000425, 44800], 2027: [0.000425, 46400] },
    "NJ-TDI": { 2026: [0.0019, 171100], 2027: [0.0024, 177100] },
    "NJ-FLI": { 2026: [0.0023, 171100], 2027: [0.0024, 177100] },
  };
  for (const [code, years] of Object.entries(expected)) {
    for (const [year, [rate, base]] of Object.entries(years)) {
      const v = versionOn(code, `${year}-06-30`);
      assert.equal(v.employeeRate, rate, `${code} ${year} rate`);
      assert.equal(v.annualWageBase, base, `${code} ${year} wage base`);
      assert.equal(v.wageBaseKind, "state");
      assert.equal(v.effectiveFrom, `${year}-01-01`);
      assert.equal(v.effectiveTo, `${year}-12-31`);
    }
  }
  // UI plus WF/SWF is the familiar 0.425 percent worker deduction.
  near(versionOn("NJ-UI", "2026-06-30").employeeRate + versionOn("NJ-WF-SWF", "2026-06-30").employeeRate, 0.00425, "NJ UI + WF/SWF");
});

test("NY-SDI: one-half of one percent of wages, not more than 60 cents a week (WCL 209)", () => {
  const v = versionOn("NY-SDI", "2026-05-01");
  assert.equal(v.employeeRate, 0.005);
  assert.equal(v.maxWeeklyEmployeeAmount, 0.6);
  assert.equal(v.annualWageBase, null);
  assert.equal(v.effectiveTo, null, "statutory rate, open-ended");
  assert.equal(versionOn("NY-SDI", "2027-05-01"), v);
});

test("NY-PFL: 0.432 percent up to $411.91 in 2026, 0.452 percent up to $451.81 in 2027", () => {
  const v26 = versionOn("NY-PFL", "2026-02-01");
  const v27 = versionOn("NY-PFL", "2027-02-01");
  assert.equal(v26.employeeRate, 0.00432);
  assert.equal(v26.maxAnnualEmployeeAmount, 411.91);
  assert.equal(v27.employeeRate, 0.00452);
  assert.equal(v27.maxAnnualEmployeeAmount, 451.81);
  // The stated maximum is the rate applied to 52 weeks of the published NYSAWW.
  assert.equal(toCents(0.00432 * 52 * 1833.63), toCents(411.91));
  assert.equal(toCents(0.00452 * 52 * 1922.25), toCents(451.81));
  assert.equal(v26.annualWageBase, null);
  assert.equal(v27.annualWageBase, null);
});

test("RI-TDI: 1.1 percent of the first $100,000 in 2026, maximum $1,100.00", () => {
  const v = versionOn("RI-TDI", "2026-09-01");
  assert.equal(v.employeeRate, 0.011);
  assert.equal(v.annualWageBase, 100000);
  assert.equal(v.maxAnnualEmployeeAmount, 1100);
});

test("WA-PFML: employee share of the premium, capped at the Social Security base", () => {
  const v26 = versionOn("WA-PFML", "2026-04-01");
  const v27 = versionOn("WA-PFML", "2027-04-01");
  // 2026 toolkit: Gross wages x 0.0113 x 0.7143 = Employee Share.
  near(v26.employeeRate, 0.0113 * 0.7143, "WA-PFML 2026");
  assert.equal(v26.employeeRate, 0.00807159);
  assert.equal(v26.annualWageBase, 184500);
  // 2027 release: premium 1.2 percent, employees pay 70.7 percent.
  near(v27.employeeRate, 0.012 * 0.707, "WA-PFML 2027");
  assert.equal(v27.employeeRate, 0.008484);
  assert.equal(v27.annualWageBase, 192300);
  assert.equal(toCents(1000 * v26.employeeRate), 807);
  assert.equal(toCents(1000 * v27.employeeRate), 848);
});

test("WA-CARES: 0.58 percent of gross wages with no cap, through the 2026-2027 rate period", () => {
  const v = versionOn("WA-CARES", "2026-08-01");
  assert.equal(v.employeeRate, 0.0058);
  assert.equal(v.annualWageBase, null);
  assert.equal(v.wageBaseKind, "none");
  assert.equal(v.effectiveTo, "2027-12-31");
  assert.equal(versionOn("WA-CARES", "2027-08-01"), v);
});

test("MA PFML: 0.28 + 0.18 percent in 2026, swapped by Chapter 101 of the Acts of 2026 for 2027", () => {
  const med26 = versionOn("MA-PFML-MEDICAL", "2026-06-01");
  const fam26 = versionOn("MA-PFML-FAMILY", "2026-06-01");
  const med27 = versionOn("MA-PFML-MEDICAL", "2027-06-01");
  const fam27 = versionOn("MA-PFML-FAMILY", "2027-06-01");
  assert.equal(med26.employeeRate, 0.0028); // 40% of the 0.70% medical contribution
  assert.equal(fam26.employeeRate, 0.0018); // 100% of the 0.18% family contribution
  assert.equal(med27.employeeRate, 0.0018); // 100% of the 0.18% medical contribution
  assert.equal(fam27.employeeRate, 0.0028); // 40% of the 0.70% family contribution
  // DFML: employers may deduct up to 0.46 percent in total in both years.
  near(med26.employeeRate + fam26.employeeRate, 0.0046, "MA 2026 total");
  near(med27.employeeRate + fam27.employeeRate, 0.0046, "MA 2027 total");
  for (const v of [med26, fam26]) assert.equal(v.annualWageBase, 184500);
  for (const v of [med27, fam27]) assert.equal(v.annualWageBase, 192300);
});

test("CT-PL: 0.5 percent up to the Social Security base in 2026 and 2027", () => {
  const v26 = versionOn("CT-PL", "2026-10-01");
  const v27 = versionOn("CT-PL", "2027-10-01");
  assert.equal(v26.employeeRate, 0.005);
  assert.equal(v27.employeeRate, 0.005);
  assert.equal(v26.annualWageBase, 184500);
  assert.equal(v27.annualWageBase, 192300);
  assert.equal(v26.wageBaseKind, "social-security");
});

test("OR-PFML: 60 percent of the 1 percent rate, up to $184,500 (2026) and $192,300 (2027)", () => {
  const v26 = versionOn("OR-PFML", "2026-11-01");
  const v27 = versionOn("OR-PFML", "2027-11-01");
  near(v26.employeeRate, 0.01 * 0.6, "OR-PFML 2026");
  near(v27.employeeRate, 0.01 * 0.6, "OR-PFML 2027");
  assert.equal(v26.annualWageBase, 184500);
  assert.equal(v27.annualWageBase, 192300);
});

test("OR-STT: one-tenth of 1 percent (.001), no wage limit, unchanged after Measure 120 failed", () => {
  const v = versionOn("OR-STT", "2026-01-15");
  assert.equal(v.employeeRate, 0.001);
  assert.equal(v.annualWageBase, null);
  assert.equal(v.effectiveTo, null);
  assert.equal(versionOn("OR-STT", "2027-01-15"), v);
  assert.match(v.notes, /Measure 120 did not pass/);
});

test("CO-FAMLI: half of 0.88 percent in 2026 and half of 0.86 percent in 2027", () => {
  const v26 = versionOn("CO-FAMLI", "2026-03-15");
  const v27 = versionOn("CO-FAMLI", "2027-03-15");
  assert.equal(v26.employeeRate, 0.0044);
  near(v26.employeeRate, 0.0088 / 2, "CO-FAMLI 2026");
  assert.equal(v27.employeeRate, 0.0043);
  near(v27.employeeRate, 0.0086 / 2, "CO-FAMLI 2027");
  assert.equal(v26.annualWageBase, 184500);
  assert.equal(v27.annualWageBase, 192300);
});

test("DE-PFML: half of the statutory 0.4 + 0.08 + 0.32 percent for 2026", () => {
  const v = versionOn("DE-PFML", "2026-05-15");
  assert.equal(v.employeeRate, 0.004);
  near(v.employeeRate, (0.004 + 0.0008 + 0.0032) * 0.5, "DE-PFML 2026");
  assert.equal(v.annualWageBase, 184500);
  assert.equal(v.wageBaseKind, "social-security");
});

test("MN-PFML: half of 0.88 percent in 2026 and 2027, base is the SSA base rounded to $1,000", () => {
  const v26 = versionOn("MN-PFML", "2026-07-15");
  const v27 = versionOn("MN-PFML", "2027-07-15");
  assert.equal(v26.employeeRate, 0.0044);
  assert.equal(v27.employeeRate, 0.0044);
  near(v26.employeeRate, 0.0088 / 2, "MN-PFML");
  // Minn. Stat. 268B.01 subd. 43: OASDI maximum "rounded to the nearest $1,000".
  assert.equal(v26.annualWageBase, Math.round(SOCIAL_SECURITY_BASE[2026] / 1000) * 1000);
  assert.equal(v27.annualWageBase, Math.round(SOCIAL_SECURITY_BASE[2027] / 1000) * 1000);
  assert.equal(v26.annualWageBase, 185000);
  assert.equal(v27.annualWageBase, 192000);
  assert.equal(v26.wageBaseKind, "state");
  assert.equal(v27.wageBaseKind, "state");
});

test("ME-PFML: no more than 0.5 percent from the employee for calendar years 2025-2027", () => {
  const v26 = versionOn("ME-PFML", "2026-08-15");
  const v27 = versionOn("ME-PFML", "2027-08-15");
  assert.equal(v26.employeeRate, 0.005);
  assert.equal(v27.employeeRate, 0.005);
  assert.equal(v26.annualWageBase, 184500);
  assert.equal(v27.annualWageBase, 192300);
});

test("VT-CCC: employer may withhold one quarter of the 0.44 percent contribution (0.11 percent)", () => {
  const v = versionOn("VT-CCC", "2026-09-15");
  assert.equal(v.employeeRate, 0.0011);
  near(v.employeeRate, 0.0044 * 0.25, "VT-CCC");
  assert.equal(v.annualWageBase, null);
  assert.equal(v.effectiveTo, null);
  assert.equal(versionOn("VT-CCC", "2027-09-15"), v);
});

test("AK-UI: 2026 employee rate 0.50 percent on $54,200, employee total $271.00", () => {
  const v = versionOn("AK-UI", "2026-10-15");
  assert.equal(v.employeeRate, 0.005);
  assert.equal(v.annualWageBase, 54200);
  assert.equal(v.maxAnnualEmployeeAmount, 271);
});

test("PA-UC: 0.07 percent (70 cents per $1,000 of gross wages), no cap, 2026 and 2027", () => {
  const v26 = versionOn("PA-UC", "2026-11-15");
  const v27 = versionOn("PA-UC", "2027-11-15");
  for (const v of [v26, v27]) {
    assert.equal(v.employeeRate, 0.0007);
    assert.equal(toCents(1000 * v.employeeRate), 70);
    assert.equal(v.annualWageBase, null);
    assert.equal(v.maxAnnualEmployeeAmount, null);
  }
});

test("MD-FAMLI: deductions start January 1, 2027 at half of 0.9 percent (0.45 percent)", () => {
  assert.equal(versionOn("MD-FAMLI", "2026-12-31"), null);
  const v = versionOn("MD-FAMLI", "2027-01-01");
  assert.equal(v.employeeRate, 0.0045);
  near(v.employeeRate, 0.009 / 2, "MD-FAMLI");
  assert.equal(v.annualWageBase, 192300);
  assert.equal(v.effectiveTo, "2027-12-31");
});
