"use strict";
// Structure checks and official numeric anchors for services/tax-engine/local/rules-pa-oh.js
// (Pennsylvania and Ohio local wage / earned income / municipal income taxes).
// Anchors are numbers read from the official pages listed in
// research_notes/US payroll tax rules 2026 2027/local_taxes_PA_OH.md on 2026-11-29.

const test = require("node:test");
const assert = require("node:assert/strict");

const rules = require("../services/tax-engine/local/rules-pa-oh");

const KINDS = ["percent", "flat-per-month", "flat-per-week", "flat-per-year"];
const WITHHOLDING_RULES = [
  "work-location-only",
  "resident-and-nonresident",
  "pa-act32-higher-of",
  "resident-only",
];
const JURISDICTION_KEYS = [
  "code",
  "stateCode",
  "name",
  "label",
  "matchNames",
  "kind",
  "versions",
  "withholdingRule",
  "residentCreditForWorkCityTax",
  "notes",
];
const VERSION_KEYS = [
  "effectiveFrom",
  "effectiveTo",
  "status",
  "residentRate",
  "nonResidentRate",
  "flatAmount",
  "flatMinMonthlyWages",
  "annualWageCap",
  "sources",
];
const SOURCE_KEYS = ["title", "publisher", "url", "retrievedOn"];
const COVERAGE_START = "2026-01-01";

function isIsoDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function nextDay(value) {
  const parsed = new Date(`${value}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + 1);
  return parsed.toISOString().slice(0, 10);
}

function byCode(code) {
  const found = rules.jurisdictions.find((j) => j.code === code);
  assert.ok(found, `jurisdiction ${code} is missing`);
  return found;
}

/** The version in force for a wage payment date (test helper only; the data file has no functions). */
function versionOn(code, paymentDate) {
  const matches = byCode(code).versions.filter(
    (v) => v.effectiveFrom <= paymentDate && (v.effectiveTo === null || paymentDate <= v.effectiveTo)
  );
  assert.equal(matches.length, 1, `${code} must have exactly one version on ${paymentDate}`);
  return matches[0];
}

/** Same normalisation as services/tax-engine/states/_lib.js localityKey, kept local on purpose. */
function looseKey(name) {
  return String(name)
    .toLowerCase()
    .replace(/\bsaint\b/g, "st")
    .replace(/\bcounty\b|\bcity of\b|\bcity\b|\btownship\b|\bborough\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const percentEntries = rules.jurisdictions.filter((j) => j.kind === "percent");
const paPercent = percentEntries.filter((j) => j.stateCode === "PA");
const paLst = rules.jurisdictions.filter((j) => j.stateCode === "PA" && j.kind === "flat-per-year");
const ohio = rules.jurisdictions.filter((j) => j.stateCode === "OH");

test("module is plain data with the contract's top-level shape", () => {
  assert.deepEqual(Object.keys(rules), ["retrievedOn", "jurisdictions"]);
  assert.ok(isIsoDate(rules.retrievedOn));
  assert.ok(Array.isArray(rules.jurisdictions) && rules.jurisdictions.length > 0);
  // No functions, undefined, NaN, Dates or class instances anywhere: a JSON round trip is lossless.
  assert.deepEqual(JSON.parse(JSON.stringify(rules)), rules);
});

test("every jurisdiction has exactly the contract keys and valid identifiers", () => {
  const codes = new Set();
  for (const j of rules.jurisdictions) {
    assert.deepEqual(Object.keys(j), JURISDICTION_KEYS, `${j.code} keys`);
    assert.match(j.code, /^(PA|OH)-[A-Z0-9]+(-[A-Z0-9]+)*$/, `${j.code} code format`);
    assert.ok(!codes.has(j.code), `duplicate code ${j.code}`);
    codes.add(j.code);
    assert.ok(["PA", "OH"].includes(j.stateCode), `${j.code} stateCode`);
    assert.ok(j.code.startsWith(`${j.stateCode}-`), `${j.code} must start with its state code`);
    assert.ok(typeof j.name === "string" && j.name.trim() === j.name && j.name.length > 0);
    assert.ok(typeof j.label === "string" && j.label.length > 0 && j.label.length <= 32, `${j.code} label`);
    assert.ok(KINDS.includes(j.kind), `${j.code} kind`);
    assert.ok(WITHHOLDING_RULES.includes(j.withholdingRule), `${j.code} withholdingRule`);
    assert.ok(typeof j.notes === "string" && j.notes.length > 20, `${j.code} notes`);
    assert.ok(
      j.residentCreditForWorkCityTax === null ||
        (typeof j.residentCreditForWorkCityTax === "number" &&
          j.residentCreditForWorkCityTax >= 0 &&
          j.residentCreditForWorkCityTax <= 0.06),
      `${j.code} residentCreditForWorkCityTax`
    );
  }
});

test("matchNames are lower case and unambiguous within a state and kind", () => {
  const exact = new Map();
  const loose = new Map();
  for (const j of rules.jurisdictions) {
    assert.ok(Array.isArray(j.matchNames) && j.matchNames.length > 0, `${j.code} matchNames`);
    assert.equal(new Set(j.matchNames).size, j.matchNames.length, `${j.code} repeats a match name`);
    for (const name of j.matchNames) {
      assert.equal(typeof name, "string");
      assert.ok(name.length > 1, `${j.code} match name too short`);
      assert.equal(name, name.toLowerCase(), `${j.code} match name "${name}" must be lower case`);
      assert.equal(name, name.trim().replace(/\s+/g, " "), `${j.code} match name "${name}" spacing`);
      const scope = `${j.stateCode}|${j.kind}|`;
      const exactKey = scope + name;
      assert.ok(
        !exact.has(exactKey),
        `"${name}" matches both ${exact.get(exactKey)} and ${j.code}`
      );
      exact.set(exactKey, j.code);
      const looseKeyValue = scope + looseKey(name);
      const other = loose.get(looseKeyValue);
      assert.ok(
        other === undefined || other === j.code,
        `"${name}" collapses to the same locality key as an entry of ${other}`
      );
      loose.set(looseKeyValue, j.code);
    }
  }
});

test("versions are ascending, contiguous and non-overlapping, and cover 2026-01-01 onward", () => {
  for (const j of rules.jurisdictions) {
    assert.ok(Array.isArray(j.versions) && j.versions.length > 0, `${j.code} versions`);
    assert.ok(j.versions[0].effectiveFrom <= COVERAGE_START, `${j.code} must cover ${COVERAGE_START}`);
    j.versions.forEach((v, index) => {
      assert.deepEqual(Object.keys(v), VERSION_KEYS, `${j.code} version ${index} keys`);
      assert.ok(isIsoDate(v.effectiveFrom), `${j.code} effectiveFrom`);
      assert.equal(v.status, "official", `${j.code} status`);
      const last = index === j.versions.length - 1;
      if (last) {
        assert.equal(v.effectiveTo, null, `${j.code} last version must be open-ended`);
      } else {
        assert.ok(isIsoDate(v.effectiveTo), `${j.code} effectiveTo`);
        assert.ok(v.effectiveFrom <= v.effectiveTo, `${j.code} version ${index} is reversed`);
        assert.equal(
          j.versions[index + 1].effectiveFrom,
          nextDay(v.effectiveTo),
          `${j.code} version ${index + 1} must start the day after version ${index} ends`
        );
      }
    });
    // Exactly one version applies on any payment date in the coverage window.
    for (const date of ["2026-01-01", "2026-06-30", "2026-07-01", "2026-12-31", "2027-01-01", "2030-01-15"]) {
      versionOn(j.code, date);
    }
  }
});

test("every version cites https sources retrieved on the module's retrieval date", () => {
  for (const j of rules.jurisdictions) {
    for (const v of j.versions) {
      assert.ok(Array.isArray(v.sources) && v.sources.length > 0, `${j.code} sources`);
      for (const s of v.sources) {
        assert.deepEqual(Object.keys(s), SOURCE_KEYS, `${j.code} source keys`);
        assert.ok(s.title.length > 0 && s.publisher.length > 0, `${j.code} source title/publisher`);
        assert.match(s.url, /^https:\/\/[^\s]+$/, `${j.code} source url must be https`);
        assert.doesNotThrow(() => new URL(s.url), `${j.code} source url must parse`);
        assert.ok(isIsoDate(s.retrievedOn), `${j.code} source retrievedOn`);
        assert.equal(s.retrievedOn, rules.retrievedOn);
      }
    }
  }
});

test("percent taxes carry rates between 0 and 0.06, flat taxes carry a dollar amount", () => {
  for (const j of rules.jurisdictions) {
    for (const v of j.versions) {
      assert.equal(v.annualWageCap, null, `${j.code} annualWageCap`);
      if (j.kind === "percent") {
        for (const rate of [v.residentRate, v.nonResidentRate]) {
          assert.equal(typeof rate, "number", `${j.code} rate type`);
          assert.ok(Number.isFinite(rate) && rate >= 0 && rate <= 0.06, `${j.code} rate ${rate} out of range`);
          // Published rates have at most three decimals of a percent (for example 3.735 %).
          assert.ok(
            Math.abs(rate * 1e5 - Math.round(rate * 1e5)) < 1e-9,
            `${j.code} rate ${rate} has more precision than published rates`
          );
        }
        assert.equal(v.flatAmount, null, `${j.code} flatAmount`);
        assert.equal(v.flatMinMonthlyWages, null, `${j.code} flatMinMonthlyWages`);
      } else {
        assert.equal(v.residentRate, null, `${j.code} residentRate`);
        assert.equal(v.nonResidentRate, null, `${j.code} nonResidentRate`);
        assert.ok(Number.isFinite(v.flatAmount) && v.flatAmount > 0, `${j.code} flatAmount`);
        assert.ok(
          v.flatMinMonthlyWages === null || (Number.isFinite(v.flatMinMonthlyWages) && v.flatMinMonthlyWages >= 0),
          `${j.code} flatMinMonthlyWages`
        );
      }
    }
  }
});

test("Ohio municipalities are work-location-only with one rate for everyone working there", () => {
  assert.ok(ohio.length >= 30, `expected at least 30 Ohio municipalities, got ${ohio.length}`);
  for (const j of ohio) {
    assert.equal(j.kind, "percent", `${j.code} kind`);
    assert.equal(j.withholdingRule, "work-location-only", `${j.code} rule`);
    assert.equal(j.residentCreditForWorkCityTax, null, `${j.code} credit is recorded in notes only`);
    assert.match(j.notes, /ORC 718\.03\(A\)\(1\)/, `${j.code} notes cite the withholding statute`);
    assert.match(j.notes, /Resident credit/, `${j.code} notes record the resident credit`);
    for (const v of j.versions) {
      assert.equal(v.residentRate, v.nonResidentRate, `${j.code} resident and non-resident rate differ`);
      assert.ok(v.residentRate >= 0.005 && v.residentRate <= 0.03, `${j.code} rate outside the Ohio range`);
    }
  }
});

test("Pennsylvania: Philadelphia is resident-and-nonresident, all other percent taxes follow Act 32", () => {
  assert.ok(paPercent.length >= 30, `expected at least 30 Pennsylvania wage/EIT entries, got ${paPercent.length}`);
  for (const j of paPercent) {
    if (j.code === "PA-PHILADELPHIA") {
      assert.equal(j.withholdingRule, "resident-and-nonresident");
      for (const v of j.versions) assert.ok(v.residentRate > v.nonResidentRate);
    } else {
      assert.equal(j.withholdingRule, "pa-act32-higher-of", `${j.code} rule`);
      assert.match(j.label, / EIT$/, `${j.code} label`);
    }
    assert.equal(j.residentCreditForWorkCityTax, null);
  }
});

test("Pennsylvania Local Services Tax entries are $52 a year at the work location", () => {
  assert.ok(paLst.length >= 25, `expected at least 25 LST entries, got ${paLst.length}`);
  for (const j of paLst) {
    assert.match(j.code, /-LST$/, `${j.code} code suffix`);
    assert.match(j.label, / LST$/, `${j.code} label`);
    assert.equal(j.withholdingRule, "work-location-only", `${j.code} rule`);
    assert.equal(j.versions.length, 1);
    const [v] = j.versions;
    assert.equal(v.flatAmount, 52, `${j.code} annual amount`);
    // $12,000 statutory low-income exemption, expressed per month.
    assert.equal(v.flatMinMonthlyWages, 1000, `${j.code} low-income threshold`);
    assert.equal(v.flatMinMonthlyWages * 12, 12000);
    // Each LST entry belongs to the earned income tax entry of the same municipality.
    const eit = byCode(j.code.replace(/-LST$/, ""));
    assert.equal(eit.kind, "percent");
    assert.deepEqual(j.matchNames, eit.matchNames, `${j.code} matchNames must equal its EIT entry`);
  }
  // No other flat taxes are expected in these two states.
  assert.equal(
    rules.jurisdictions.filter((j) => j.kind !== "percent").length,
    paLst.length
  );
});

test("excluded tax types are not present", () => {
  for (const j of rules.jurisdictions) {
    const text = `${j.code} ${j.name} ${j.label}`.toLowerCase();
    assert.doesNotMatch(text, /school district|\bjedd\b|\bjedz\b|new york|yonkers/, `${j.code} is out of scope`);
  }
});

// ---------------------------------------------------------------------------------------------
// Official numeric anchors
// ---------------------------------------------------------------------------------------------

test("anchor: Philadelphia Wage Tax schedule (Department of Revenue, Tax Rate History revised June 11, 2026)", () => {
  const schedule = [
    ["2026-01-01", 0.0374, 0.0343],
    ["2026-06-30", 0.0374, 0.0343],
    ["2026-07-01", 0.03735, 0.03425],
    ["2027-06-30", 0.03735, 0.03425],
    ["2027-07-01", 0.0373, 0.0342],
    ["2028-06-30", 0.0373, 0.0342],
    ["2028-07-01", 0.0372, 0.0341],
    ["2029-06-30", 0.0372, 0.0341],
    ["2029-07-01", 0.037, 0.0339],
    ["2031-01-01", 0.037, 0.0339],
  ];
  for (const [date, resident, nonResident] of schedule) {
    const v = versionOn("PA-PHILADELPHIA", date);
    assert.equal(v.residentRate, resident, `resident rate on ${date}`);
    assert.equal(v.nonResidentRate, nonResident, `non-resident rate on ${date}`);
  }
  const philadelphia = byCode("PA-PHILADELPHIA");
  assert.equal(philadelphia.versions.length, 5);
  assert.equal(philadelphia.versions[0].effectiveFrom, "2025-07-01");
  assert.ok(philadelphia.matchNames.includes("philadelphia"));
});

test("anchor: Pennsylvania Act 32 resident / non-resident rates read from official tables", () => {
  const anchors = [
    // code, total resident EIT, work-location non-resident EIT
    ["PA-PITTSBURGH", 0.03, 0.01], // City of Pittsburgh: 1% city + 2% school district; non-residents 1%
    ["PA-ALLENTOWN", 0.01975, 0.0128], // PSD 390101
    ["PA-ERIE", 0.0165, 0.0165], // PSD 250201
    ["PA-READING", 0.036, 0.01], // City of Reading "TAX RATES 2026"
    ["PA-BETHLEHEM", 0.01, 0.01], // City of Bethlehem: "1% income tax"
    ["PA-LANCASTER", 0.016, 0.01], // Lancaster County Tax Collection Bureau, PSD 361001
    ["PA-ALTOONA", 0.017, 0.014], // PSD 070101
    ["PA-CHESTER", 0.0375, 0.02], // PSD 230101
    ["PA-EASTON", 0.0195, 0.01], // PSD 480302
    ["PA-CHELTENHAM-TWP", 0.015, 0.01], // PSD 460301
    ["PA-BRISTOL-TWP", 0.005, 0.005], // PSD 090301
    ["PA-BETHEL-PARK", 0.0175, 0], // PSD 730201
    ["PA-COATESVILLE", 0.025, 0.01], // PSD 150202
    ["PA-BLOOMSBURG", 0.0156, 0.01], // PSD 190302
    ["PA-ABINGTON-TWP", 0.01, 0.01], // PSD 460101
    ["PA-BENSALEM-TWP", 0.01, 0.01], // PSD 090101
    ["PA-SCRANTON", 0.034, 0.01], // NFC bulletin NFC-26-1782234630
    ["PA-HARRISBURG", 0.02, 0.01], // NFC bulletin NFC-26-1782234630
    ["PA-WILKES-BARRE", 0.03, 0.01], // NFC bulletin NFC-26-1782234630
  ];
  for (const [code, resident, nonResident] of anchors) {
    for (const date of ["2026-01-01", "2026-12-31"]) {
      const v = versionOn(code, date);
      assert.equal(v.residentRate, resident, `${code} resident rate`);
      assert.equal(v.nonResidentRate, nonResident, `${code} non-resident rate`);
    }
  }
});

test("anchor: Act 32 higher-of comparison uses the two published columns", () => {
  const rate = (homeCode, workCode) =>
    Math.max(
      versionOn(homeCode, "2026-03-13").residentRate,
      versionOn(workCode, "2026-03-13").nonResidentRate
    );
  // Lives in Allentown (1.975 %), works in Pittsburgh (non-resident 1 %): home rate wins.
  assert.equal(rate("PA-ALLENTOWN", "PA-PITTSBURGH"), 0.01975);
  // Lives in Bethlehem (1 %), works in Erie (non-resident 1.65 %): work-location rate wins.
  assert.equal(rate("PA-BETHLEHEM", "PA-ERIE"), 0.0165);
  // Lives in Bristol Township (0.5 %), works in Chester (non-resident 2 %).
  assert.equal(rate("PA-BRISTOL-TWP", "PA-CHESTER"), 0.02);
  // Lives in Reading (3.6 %), works in Bethel Park (non-resident 0 %).
  assert.equal(rate("PA-READING", "PA-BETHEL-PARK"), 0.036);
});

test("anchor: Local Services Tax of $52 for municipalities whose amount was read", () => {
  for (const code of [
    "PA-PITTSBURGH-LST", // City of Pittsburgh: "$52/year"
    "PA-READING-LST", // City of Reading: "$52.00/YR"
    "PA-LANCASTER-LST", // Lancaster County Tax Collection Bureau: $52.00
    "PA-ALLENTOWN-LST",
    "PA-ERIE-LST",
    "PA-CHESTER-LST",
  ]) {
    assert.equal(versionOn(code, "2026-08-14").flatAmount, 52, code);
  }
  // Municipalities whose LST amount was not read have no LST entry at all.
  for (const code of ["PA-SCRANTON-LST", "PA-HARRISBURG-LST", "PA-WILKES-BARRE-LST", "PA-PHILADELPHIA-LST"]) {
    assert.equal(rules.jurisdictions.find((j) => j.code === code), undefined, `${code} must not exist`);
  }
});

test("anchor: Ohio municipal income tax rates read from city, CCA and RITA pages", () => {
  const anchors = [
    ["OH-COLUMBUS", 0.025], // City Auditor: "the 2.5% income tax for the City of Columbus"
    ["OH-CLEVELAND", 0.025], // CCA 2026 table
    ["OH-CINCINNATI", 0.018], // "effective 10/02/20 is 1.8%"
    ["OH-TOLEDO", 0.025], // "effective January 1, 2021 ... 2.5%"
    ["OH-AKRON", 0.025], // "Effective January 1, 2018 ... 2.5%"
    ["OH-DAYTON", 0.025], // "The current tax rate for the City of Dayton is 2.5%"
    ["OH-PARMA", 0.025], // "Parma's tax rate is 2.5 percent"
    ["OH-LAKEWOOD", 0.015], // "one and one-half percent (1.5%)"
    ["OH-DUBLIN", 0.02], // "The local income tax rate is 2.0%"
    ["OH-YOUNGSTOWN", 0.0275], // RITA
    ["OH-EUCLID", 0.0285], // RITA
    ["OH-SPRINGFIELD", 0.024], // RITA
    ["OH-HAMILTON", 0.02], // RITA
    ["OH-ELYRIA", 0.0225], // RITA
    ["OH-KENT", 0.0225], // RITA
    ["OH-MENTOR", 0.02], // RITA
    ["OH-HILLIARD", 0.025], // RITA, from 01/01/2022
    ["OH-FAIRBORN", 0.02], // RITA, from 01/01/2021
    ["OH-WESTLAKE", 0.015], // RITA
    ["OH-MEDINA", 0.0125], // RITA
    ["OH-SANDUSKY", 0.0125], // RITA
    ["OH-NORTH-RIDGEVILLE", 0.01], // RITA
  ];
  for (const [code, expected] of anchors) {
    for (const date of ["2026-01-01", "2026-11-27", "2027-01-08"]) {
      const v = versionOn(code, date);
      assert.equal(v.residentRate, expected, `${code} rate on ${date}`);
      assert.equal(v.nonResidentRate, expected, `${code} rate on ${date}`);
    }
  }
});

test("common spellings resolve to the intended jurisdiction", () => {
  const find = (stateCode, kind, typed) =>
    rules.jurisdictions
      .filter((j) => j.stateCode === stateCode && j.kind === kind && j.matchNames.includes(typed))
      .map((j) => j.code);
  assert.deepEqual(find("PA", "percent", "phila"), ["PA-PHILADELPHIA"]);
  assert.deepEqual(find("PA", "percent", "pittsburgh"), ["PA-PITTSBURGH"]);
  assert.deepEqual(find("PA", "flat-per-year", "pittsburgh"), ["PA-PITTSBURGH-LST"]);
  assert.deepEqual(find("PA", "percent", "wilkes barre"), ["PA-WILKES-BARRE"]);
  assert.deepEqual(find("PA", "percent", "hershey"), ["PA-DERRY-TWP-DAUPHIN"]);
  assert.deepEqual(find("PA", "percent", "lancaster"), ["PA-LANCASTER"]);
  assert.deepEqual(find("OH", "percent", "cleveland hts"), ["OH-CLEVELAND-HEIGHTS"]);
  assert.deepEqual(find("OH", "percent", "cleveland"), ["OH-CLEVELAND"]);
  assert.deepEqual(find("OH", "percent", "n olmsted"), ["OH-NORTH-OLMSTED"]);
  // A bare "bristol" is ambiguous between Bristol Township (0.5 %) and Bristol Borough (0 %).
  assert.deepEqual(find("PA", "percent", "bristol"), []);
  assert.deepEqual(find("PA", "percent", "bristol township"), ["PA-BRISTOL-TWP"]);
});
