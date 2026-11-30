"use strict";

// Structure checks and official numeric anchors for services/tax-engine/local/rules-other.js
// (local income / wage / occupational taxes outside PA, OH, NY, MD and IN).
// Every anchor below was read on 2026-11-29 from the official page or document named in the
// matching entry's `sources`. Run: node --test tests/local-tax-rules-other.test.js

const test = require("node:test");
const assert = require("node:assert/strict");

const rules = require("../services/tax-engine/local/rules-other.js");

const KINDS = new Set(["percent", "flat-per-month", "flat-per-week", "flat-per-year"]);
const WITHHOLDING_RULES = new Set([
  "work-location-only",
  "resident-and-nonresident",
  "pa-act32-higher-of",
  "resident-only",
]);
const STATES_HANDLED_ELSEWHERE = new Set(["PA", "OH", "NY", "MD", "IN"]);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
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

function isRealDate(text) {
  if (typeof text !== "string" || !ISO_DATE.test(text)) return false;
  const parsed = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === text;
}

function dayAfter(text) {
  const parsed = new Date(`${text}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + 1);
  return parsed.toISOString().slice(0, 10);
}

function byCode(code) {
  const found = rules.jurisdictions.filter((entry) => entry.code === code);
  assert.equal(found.length, 1, `expected exactly one jurisdiction with code ${code}`);
  return found[0];
}

function versionOn(code, date) {
  const matches = byCode(code).versions.filter(
    (version) => version.effectiveFrom <= date && (version.effectiveTo === null || date <= version.effectiveTo)
  );
  assert.equal(matches.length, 1, `expected exactly one ${code} version in force on ${date}`);
  return matches[0];
}

function assertFiniteNumber(value, message) {
  assert.equal(typeof value, "number", message);
  assert.ok(Number.isFinite(value), message);
}

function containsFunction(value, seen = new Set()) {
  if (typeof value === "function") return true;
  if (value === null || typeof value !== "object" || seen.has(value)) return false;
  seen.add(value);
  return Object.values(value).some((child) => containsFunction(child, seen));
}

// ---------------------------------------------------------------------------------------------
// Structure
// ---------------------------------------------------------------------------------------------

test("module is plain data with a retrieval date and a jurisdiction list", () => {
  assert.ok(isRealDate(rules.retrievedOn), "retrievedOn must be YYYY-MM-DD");
  assert.ok(Array.isArray(rules.jurisdictions) && rules.jurisdictions.length > 0);
  assert.equal(containsFunction(rules), false, "the data module must not contain functions");
  assert.deepEqual(JSON.parse(JSON.stringify(rules)), rules, "the data must survive a JSON round trip unchanged");
});

test("codes are unique, well formed and outside the states handled by other modules", () => {
  const seen = new Set();
  for (const entry of rules.jurisdictions) {
    assert.match(entry.code, /^[A-Z]{2}-[A-Z0-9]+(?:-[A-Z0-9]+)*$/, `bad code ${entry.code}`);
    assert.ok(!seen.has(entry.code), `duplicate code ${entry.code}`);
    seen.add(entry.code);
    assert.match(entry.stateCode, /^[A-Z]{2}$/, `${entry.code}: bad stateCode`);
    assert.ok(entry.code.startsWith(`${entry.stateCode}-`), `${entry.code}: code must start with its stateCode`);
    assert.ok(!STATES_HANDLED_ELSEWHERE.has(entry.stateCode), `${entry.code}: state belongs to another module`);
  }
});

test("every jurisdiction has the contract fields and only those", () => {
  for (const entry of rules.jurisdictions) {
    assert.deepEqual(Object.keys(entry).sort(), [...JURISDICTION_KEYS].sort(), `${entry.code}: unexpected field set`);
    for (const field of ["name", "label", "notes"]) {
      assert.equal(typeof entry[field], "string", `${entry.code}: ${field} must be a string`);
      assert.ok(entry[field].trim().length > 0, `${entry.code}: ${field} must not be empty`);
    }
    assert.ok(KINDS.has(entry.kind), `${entry.code}: unknown kind ${entry.kind}`);
    assert.ok(WITHHOLDING_RULES.has(entry.withholdingRule), `${entry.code}: unknown withholdingRule`);
    assert.notEqual(entry.withholdingRule, "pa-act32-higher-of", `${entry.code}: the Pennsylvania rule is not used here`);
    if (entry.residentCreditForWorkCityTax !== null) {
      assertFiniteNumber(entry.residentCreditForWorkCityTax, `${entry.code}: credit cap must be a number or null`);
      assert.ok(
        entry.residentCreditForWorkCityTax > 0 && entry.residentCreditForWorkCityTax <= 0.06,
        `${entry.code}: credit cap out of range`
      );
      assert.equal(entry.withholdingRule, "resident-and-nonresident", `${entry.code}: a credit cap needs a resident tax`);
    }
  }
});

test("matchNames are lower case, trimmed, non-empty and unique within a jurisdiction", () => {
  for (const entry of rules.jurisdictions) {
    assert.ok(Array.isArray(entry.matchNames) && entry.matchNames.length > 0, `${entry.code}: matchNames required`);
    const seen = new Set();
    for (const name of entry.matchNames) {
      assert.equal(typeof name, "string", `${entry.code}: matchNames must be strings`);
      assert.ok(name.length > 0, `${entry.code}: empty matchName`);
      assert.equal(name, name.toLowerCase(), `${entry.code}: matchName "${name}" must be lower case`);
      assert.equal(name, name.trim(), `${entry.code}: matchName "${name}" must be trimmed`);
      assert.ok(!/\s{2,}/.test(name), `${entry.code}: matchName "${name}" has repeated spaces`);
      assert.ok(!seen.has(name), `${entry.code}: duplicate matchName "${name}"`);
      seen.add(name);
    }
  }
});

test("a city name is shared only between a city entry and the county-wide entries that also apply there", () => {
  // Kentucky county taxes are withheld on top of the city tax, so the county entries repeat
  // the names of their cities. No other overlap is allowed inside a state.
  const countyWide = new Set([
    "KY-KENTON-COUNTY",
    "KY-BOONE-COUNTY",
    "KY-BOONE-COUNTY-MENTAL-HEALTH",
    "KY-BOONE-COUNTY-SCHOOLS",
    "KY-FAYETTE-COUNTY-SCHOOLS",
    "KY-CAMPBELL-COUNTY",
    "KY-CAMPBELL-COUNTY-MENTAL-HEALTH",
    "KY-CAMPBELL-COUNTY-SENIOR-CITIZENS",
  ]);
  const owners = new Map();
  for (const entry of rules.jurisdictions) {
    for (const name of entry.matchNames) {
      const key = `${entry.stateCode}|${name}`;
      if (!owners.has(key)) owners.set(key, []);
      owners.get(key).push(entry.code);
    }
  }
  for (const [key, codes] of owners) {
    const cityLevel = codes.filter((code) => !countyWide.has(code));
    assert.ok(cityLevel.length <= 1, `"${key}" is claimed by more than one city-level entry: ${codes.join(", ")}`);
  }
});

test("versions are dated, ascending, non-overlapping and gap-free", () => {
  for (const entry of rules.jurisdictions) {
    assert.ok(Array.isArray(entry.versions) && entry.versions.length > 0, `${entry.code}: versions required`);
    entry.versions.forEach((version, index) => {
      assert.deepEqual(Object.keys(version).sort(), [...VERSION_KEYS].sort(), `${entry.code}: unexpected version field set`);
      assert.ok(isRealDate(version.effectiveFrom), `${entry.code}: bad effectiveFrom`);
      assert.equal(version.status, "official", `${entry.code}: status must be official`);
      const isLast = index === entry.versions.length - 1;
      if (version.effectiveTo === null) {
        assert.ok(isLast, `${entry.code}: only the last version may be open-ended`);
      } else {
        assert.ok(isRealDate(version.effectiveTo), `${entry.code}: bad effectiveTo`);
        assert.ok(version.effectiveFrom <= version.effectiveTo, `${entry.code}: version ends before it starts`);
      }
      if (index > 0) {
        const previous = entry.versions[index - 1];
        assert.notEqual(previous.effectiveTo, null, `${entry.code}: an earlier version is open-ended`);
        assert.ok(previous.effectiveTo < version.effectiveFrom, `${entry.code}: versions overlap or are out of order`);
        assert.equal(dayAfter(previous.effectiveTo), version.effectiveFrom, `${entry.code}: gap between versions`);
      }
    });
    assert.ok(entry.versions[0].effectiveFrom <= "2026-01-01", `${entry.code}: must cover wages paid from 2026-01-01`);
    versionOn(entry.code, "2026-01-01");
    versionOn(entry.code, "2026-11-29");
  }
});

test("percent kinds carry rates between 0 and 0.06 and flat kinds carry a dollar amount", () => {
  for (const entry of rules.jurisdictions) {
    for (const version of entry.versions) {
      const where = `${entry.code} ${version.effectiveFrom}`;
      if (entry.kind === "percent") {
        for (const field of ["residentRate", "nonResidentRate"]) {
          assertFiniteNumber(version[field], `${where}: ${field} must be a number`);
          assert.ok(version[field] >= 0 && version[field] <= 0.06, `${where}: ${field} out of range`);
        }
        assert.ok(version.residentRate > 0, `${where}: residentRate must be above zero`);
        assert.ok(version.nonResidentRate <= version.residentRate, `${where}: non-resident rate above resident rate`);
        assert.equal(version.flatAmount, null, `${where}: percent kinds have no flatAmount`);
        assert.equal(version.flatMinMonthlyWages, null, `${where}: percent kinds have no flatMinMonthlyWages`);
        if (version.annualWageCap !== null) {
          assertFiniteNumber(version.annualWageCap, `${where}: annualWageCap must be a number or null`);
          assert.ok(version.annualWageCap > 0, `${where}: annualWageCap must be positive`);
        }
      } else {
        assert.equal(version.residentRate, null, `${where}: flat kinds have no residentRate`);
        assert.equal(version.nonResidentRate, null, `${where}: flat kinds have no nonResidentRate`);
        assert.equal(version.annualWageCap, null, `${where}: flat kinds have no annualWageCap`);
        assertFiniteNumber(version.flatAmount, `${where}: flatAmount must be a number`);
        assert.ok(version.flatAmount > 0 && version.flatAmount <= 100, `${where}: flatAmount out of range`);
        if (version.flatMinMonthlyWages !== null) {
          assertFiniteNumber(version.flatMinMonthlyWages, `${where}: flatMinMonthlyWages must be a number or null`);
          assert.ok(version.flatMinMonthlyWages > 0, `${where}: flatMinMonthlyWages must be positive`);
        }
      }
      if (entry.withholdingRule === "resident-and-nonresident" && entry.residentCreditForWorkCityTax !== null) {
        assert.ok(
          entry.residentCreditForWorkCityTax <= version.residentRate,
          `${where}: the credit cap cannot exceed the resident rate`
        );
      }
    }
  }
});

test("every version cites at least one https source with a retrieval date", () => {
  for (const entry of rules.jurisdictions) {
    for (const version of entry.versions) {
      assert.ok(Array.isArray(version.sources) && version.sources.length > 0, `${entry.code}: sources required`);
      for (const source of version.sources) {
        assert.deepEqual(
          Object.keys(source).sort(),
          ["publisher", "retrievedOn", "title", "url"],
          `${entry.code}: unexpected source field set`
        );
        assert.ok(source.title.trim().length > 0, `${entry.code}: source title required`);
        assert.ok(source.publisher.trim().length > 0, `${entry.code}: source publisher required`);
        assert.ok(source.url.startsWith("https://"), `${entry.code}: source url must be https (${source.url})`);
        assert.ok(!/\s/.test(source.url), `${entry.code}: source url must not contain spaces`);
        assert.doesNotThrow(() => new URL(source.url), `${entry.code}: source url must parse`);
        assert.ok(isRealDate(source.retrievedOn), `${entry.code}: source retrievedOn must be YYYY-MM-DD`);
      }
    }
  }
});

// ---------------------------------------------------------------------------------------------
// Official numeric anchors
// ---------------------------------------------------------------------------------------------

test("Michigan: Detroit 2.4% / 1.2% (Treasury Form 5469, 2026 withholding guide)", () => {
  const version = versionOn("MI-DETROIT", "2026-06-15");
  assert.equal(version.residentRate, 0.024);
  assert.equal(version.nonResidentRate, 0.012);
  assert.equal(byCode("MI-DETROIT").withholdingRule, "resident-and-nonresident");
});

test("Michigan: Grand Rapids and Saginaw 1.5% / 0.75%, Highland Park 2% / 1%", () => {
  for (const code of ["MI-GRAND-RAPIDS", "MI-SAGINAW"]) {
    const version = versionOn(code, "2026-06-15");
    assert.equal(version.residentRate, 0.015);
    assert.equal(version.nonResidentRate, 0.0075);
  }
  const highlandPark = versionOn("MI-HIGHLAND-PARK", "2026-06-15");
  assert.equal(highlandPark.residentRate, 0.02);
  assert.equal(highlandPark.nonResidentRate, 0.01);
});

test("Michigan: uniform-ordinance cities are 1% / 0.5% and the credit cap equals the non-resident rate", () => {
  const michigan = rules.jurisdictions.filter((entry) => entry.stateCode === "MI");
  assert.equal(michigan.length, 24, "the Michigan Department of Treasury lists 24 taxing cities");
  const special = new Set(["MI-DETROIT", "MI-GRAND-RAPIDS", "MI-SAGINAW", "MI-HIGHLAND-PARK"]);
  for (const entry of michigan) {
    const version = versionOn(entry.code, "2026-06-15");
    assert.equal(entry.kind, "percent");
    assert.equal(entry.withholdingRule, "resident-and-nonresident");
    assert.equal(entry.residentCreditForWorkCityTax, version.nonResidentRate, `${entry.code}: MCL 141.665 credit cap`);
    assert.equal(version.nonResidentRate * 2, version.residentRate, `${entry.code}: non-resident rate is half the resident rate`);
    if (!special.has(entry.code)) {
      assert.equal(version.residentRate, 0.01, `${entry.code}: resident rate`);
      assert.equal(version.nonResidentRate, 0.005, `${entry.code}: non-resident rate`);
    }
  }
});

test("Missouri: Kansas City and St. Louis earnings tax 1% on residents and on non-residents working in the city", () => {
  for (const code of ["MO-KANSAS-CITY", "MO-ST-LOUIS"]) {
    const version = versionOn(code, "2026-06-15");
    assert.equal(version.residentRate, 0.01);
    assert.equal(version.nonResidentRate, 0.01);
    assert.equal(byCode(code).withholdingRule, "resident-and-nonresident");
  }
});

test("Colorado: Denver employee OPT is $5.75 a month at $500 or more of monthly pay", () => {
  const denver = byCode("CO-DENVER");
  const version = versionOn("CO-DENVER", "2026-06-15");
  assert.equal(denver.kind, "flat-per-month");
  assert.equal(denver.withholdingRule, "work-location-only");
  assert.equal(version.flatAmount, 5.75);
  assert.equal(version.flatMinMonthlyWages, 500);
});

test("Colorado: Glendale $5 over $750, Greenwood Village $2 at $250, Sheridan $3, Aurora repealed", () => {
  const glendale = versionOn("CO-GLENDALE", "2026-06-15");
  assert.equal(glendale.flatAmount, 5);
  assert.equal(glendale.flatMinMonthlyWages, 750);
  const greenwoodVillage = versionOn("CO-GREENWOOD-VILLAGE", "2026-06-15");
  assert.equal(greenwoodVillage.flatAmount, 2);
  assert.equal(greenwoodVillage.flatMinMonthlyWages, 250);
  assert.equal(versionOn("CO-SHERIDAN", "2026-06-15").flatAmount, 3);
  // Aurora repealed its occupational privilege tax effective January 1, 2025.
  assert.equal(
    rules.jurisdictions.some((entry) => entry.stateCode === "CO" && entry.matchNames.includes("aurora")),
    false
  );
});

test("Delaware: Wilmington earned income tax 1.25% for residents and for non-residents working in the city", () => {
  const version = versionOn("DE-WILMINGTON", "2026-06-15");
  assert.equal(version.residentRate, 0.0125);
  assert.equal(version.nonResidentRate, 0.0125);
  assert.equal(byCode("DE-WILMINGTON").withholdingRule, "resident-and-nonresident");
});

test("Kentucky: Louisville Metro 1.25% + 0.2% transit on everyone working there", () => {
  const version = versionOn("KY-LOUISVILLE-METRO", "2026-06-15");
  assert.equal(version.nonResidentRate, 0.0145);
  assert.ok(version.residentRate >= 0.0145);
  assert.equal(byCode("KY-LOUISVILLE-METRO").withholdingRule, "work-location-only");
});

test("Kentucky: Lexington 2.25% plus 0.5% school tax on Fayette residents, Bowling Green 2% since 2024-01-01", () => {
  assert.equal(versionOn("KY-LEXINGTON-FAYETTE", "2026-06-15").residentRate, 0.0225);
  assert.equal(versionOn("KY-LEXINGTON-FAYETTE", "2026-06-15").nonResidentRate, 0.0225);
  const fayetteSchools = versionOn("KY-FAYETTE-COUNTY-SCHOOLS", "2026-06-15");
  assert.equal(fayetteSchools.residentRate, 0.005);
  assert.equal(fayetteSchools.nonResidentRate, 0);
  assert.deepEqual(byCode("KY-FAYETTE-COUNTY-SCHOOLS").matchNames, byCode("KY-LEXINGTON-FAYETTE").matchNames);
  const bowlingGreen = byCode("KY-BOWLING-GREEN");
  assert.equal(bowlingGreen.versions[0].effectiveFrom, "2024-01-01");
  assert.equal(versionOn("KY-BOWLING-GREEN", "2026-06-15").residentRate, 0.02);
});

test("Kentucky: Kenton County 0.6997% and Covington 2.45%, both up to the FICA cap ($184,500 in 2026, $192,300 in 2027)", () => {
  const county = versionOn("KY-KENTON-COUNTY", "2026-06-15");
  assert.equal(county.residentRate, 0.006997);
  assert.equal(county.annualWageCap, 184500);
  // Kenton County guide example: $66,000 of wages gives a county fee of $461.80.
  assert.equal(Math.round(66000 * county.residentRate * 100) / 100, 461.8);
  const covington = versionOn("KY-COVINGTON", "2026-06-15");
  assert.equal(covington.residentRate, 0.0245);
  assert.equal(covington.annualWageCap, 184500);
  assert.ok(byCode("KY-KENTON-COUNTY").matchNames.includes("covington"), "the county fee also applies in Covington");
  // Social Security Administration contribution and benefit base for 2027.
  for (const code of ["KY-KENTON-COUNTY", "KY-COVINGTON", "KY-CRESTVIEW-HILLS", "KY-FORT-WRIGHT"]) {
    assert.equal(versionOn(code, "2026-12-31").annualWageCap, 184500, `${code}: 2026 FICA cap`);
    assert.equal(versionOn(code, "2027-01-01").annualWageCap, 192300, `${code}: 2027 FICA cap`);
  }
  assert.equal(versionOn("KY-CRESTVIEW-HILLS", "2026-06-15").residentRate, 0.0115);
  assert.equal(versionOn("KY-FORT-WRIGHT", "2026-06-15").residentRate, 0.0099);
  assert.equal(versionOn("KY-ERLANGER", "2026-06-15").annualWageCap, null);
});

test("Kentucky: Campbell County 0.9% + 0.1% + 0.05% with the caps and maximums printed in its 2026 and 2027 sheets", () => {
  const general2026 = versionOn("KY-CAMPBELL-COUNTY", "2026-06-15");
  const general2027 = versionOn("KY-CAMPBELL-COUNTY", "2027-06-15");
  assert.equal(general2026.residentRate, 0.009);
  assert.equal(general2026.annualWageCap, 184500);
  assert.equal(Math.round(general2026.annualWageCap * general2026.residentRate * 100) / 100, 1660.5);
  assert.equal(general2027.annualWageCap, 192300);
  assert.equal(Math.round(general2027.annualWageCap * general2027.residentRate * 100) / 100, 1730.7);
  const mentalHealth2026 = versionOn("KY-CAMPBELL-COUNTY-MENTAL-HEALTH", "2026-06-15");
  assert.equal(mentalHealth2026.residentRate, 0.001);
  assert.equal(Math.round(mentalHealth2026.annualWageCap * mentalHealth2026.residentRate * 100) / 100, 184.5);
  const seniors = versionOn("KY-CAMPBELL-COUNTY-SENIOR-CITIZENS", "2027-06-15");
  assert.equal(seniors.residentRate, 0.0005);
  assert.equal(seniors.annualWageCap, 50000);
  assert.equal(Math.round(seniors.annualWageCap * seniors.residentRate * 100) / 100, 25);
});

test("Kentucky: Campbell County cities as printed in the county sheets", () => {
  const expected = {
    "KY-FORT-THOMAS": [0.0125, null, null],
    "KY-SOUTHGATE": [0.025, null, null],
    "KY-ALEXANDRIA": [0.015, 2767.5, 2884.5],
    "KY-HIGHLAND-HEIGHTS": [0.015, 2767.5, 2884.5],
    "KY-COLD-SPRING": [0.01, 1845, 1923],
    "KY-WILDER": [0.0225, 4151.25, 4326.75],
  };
  for (const [code, [rate, max2026, max2027]] of Object.entries(expected)) {
    const y2026 = versionOn(code, "2026-06-15");
    const y2027 = versionOn(code, "2027-06-15");
    assert.equal(y2026.residentRate, rate, `${code}: rate`);
    assert.equal(y2027.residentRate, rate, `${code}: 2027 rate`);
    if (max2026 === null) {
      assert.equal(y2026.annualWageCap, null, `${code}: no wage cap`);
      assert.equal(y2027.annualWageCap, null, `${code}: no wage cap`);
    } else {
      assert.equal(Math.round(y2026.annualWageCap * rate * 100) / 100, max2026, `${code}: 2026 maximum tax`);
      assert.equal(Math.round(y2027.annualWageCap * rate * 100) / 100, max2027, `${code}: 2027 maximum tax`);
    }
  }
});

test("Kentucky: Frankfort 1.95%, Henderson 1.65% since 2023-01-01, Paducah 2%, Newport 2.5% up to the FICA cap", () => {
  assert.equal(versionOn("KY-FRANKFORT", "2026-06-15").residentRate, 0.0195);
  assert.equal(byCode("KY-HENDERSON").versions[0].effectiveFrom, "2023-01-01");
  assert.equal(versionOn("KY-HENDERSON", "2026-06-15").residentRate, 0.0165);
  assert.equal(versionOn("KY-PADUCAH", "2026-06-15").residentRate, 0.02);
  const newport = versionOn("KY-NEWPORT", "2026-06-15");
  assert.equal(newport.residentRate, 0.025);
  assert.equal(newport.annualWageCap, 184500);
  assert.equal(versionOn("KY-NEWPORT", "2027-06-15").annualWageCap, 192300);
  assert.ok(byCode("KY-CAMPBELL-COUNTY").matchNames.includes("newport"), "Campbell County taxes also apply in Newport");
});

test("Kentucky: Owensboro 1.78% on residents and non-residents alike", () => {
  const version = versionOn("KY-OWENSBORO", "2026-06-15");
  assert.equal(version.residentRate, 0.0178);
  assert.equal(version.nonResidentRate, 0.0178);
});

test("Alabama: Opelika occupation license fee is 1% since the 2025-04-01 cut from 1.5%, Auburn is 1%", () => {
  const opelika = byCode("AL-OPELIKA");
  assert.equal(opelika.versions[0].effectiveFrom, "2025-04-01");
  assert.equal(versionOn("AL-OPELIKA", "2026-06-15").residentRate, 0.01);
  assert.equal(opelika.withholdingRule, "work-location-only");
  assert.equal(versionOn("AL-AUBURN", "2026-06-15").residentRate, 0.01);
  assert.equal(versionOn("AL-AUBURN", "2026-06-15").nonResidentRate, 0.01);
  assert.equal(byCode("AL-AUBURN").withholdingRule, "work-location-only");
});

test("Kentucky: Elsmere moves from 1.25% to 1.75% for checks dated on or after 2026-07-01", () => {
  assert.equal(versionOn("KY-ELSMERE", "2026-06-30").residentRate, 0.0125);
  assert.equal(versionOn("KY-ELSMERE", "2026-07-01").residentRate, 0.0175);
});

test("Kentucky: Boone County 0.8% on $79,494 (max $635.95) in 2026 and $82,169 (max $657.35) in 2027", () => {
  const y2026 = versionOn("KY-BOONE-COUNTY", "2026-12-31");
  const y2027 = versionOn("KY-BOONE-COUNTY", "2027-01-01");
  assert.equal(y2026.residentRate, 0.008);
  assert.equal(y2026.annualWageCap, 79494);
  assert.equal(Math.round(y2026.annualWageCap * y2026.residentRate * 100) / 100, 635.95);
  assert.equal(y2027.residentRate, 0.008);
  assert.equal(y2027.annualWageCap, 82169);
  assert.equal(Math.round(y2027.annualWageCap * y2027.residentRate * 100) / 100, 657.35);
});

test("Kentucky: Walton 2% with the maximums printed on its 2026 and 2027 returns", () => {
  const y2026 = versionOn("KY-WALTON", "2026-06-15");
  const y2027 = versionOn("KY-WALTON", "2027-06-15");
  assert.equal(y2026.residentRate, 0.02);
  assert.equal(y2026.annualWageCap, 184500);
  assert.equal(Math.round(y2026.annualWageCap * y2026.residentRate * 100) / 100, 3690);
  assert.equal(y2027.annualWageCap, 192300);
  assert.equal(Math.round(y2027.annualWageCap * y2027.residentRate * 100) / 100, 3846);
  assert.ok(byCode("KY-BOONE-COUNTY").matchNames.includes("walton"), "Boone County taxes also apply in Walton");
});

test("Kentucky: Boone County mental health tax 0.15% capped at $25 and school tax 0.5% on residents only", () => {
  const mentalHealth = versionOn("KY-BOONE-COUNTY-MENTAL-HEALTH", "2026-06-15");
  assert.equal(mentalHealth.residentRate, 0.0015);
  assert.equal(mentalHealth.annualWageCap, 16666);
  assert.equal(Math.round(mentalHealth.annualWageCap * mentalHealth.residentRate * 100) / 100, 25);
  const schools = versionOn("KY-BOONE-COUNTY-SCHOOLS", "2026-06-15");
  assert.equal(schools.residentRate, 0.005);
  assert.equal(schools.nonResidentRate, 0);
  assert.equal(schools.annualWageCap, null);
  assert.equal(byCode("KY-BOONE-COUNTY-SCHOOLS").matchNames.includes("walton"), false);
});

test("Kentucky: Elizabethtown 1.95% since 2024-01-01 and Nicholasville 1.5%", () => {
  assert.equal(byCode("KY-ELIZABETHTOWN").versions[0].effectiveFrom, "2024-01-01");
  assert.equal(versionOn("KY-ELIZABETHTOWN", "2026-06-15").residentRate, 0.0195);
  assert.equal(versionOn("KY-NICHOLASVILLE", "2026-06-15").residentRate, 0.015);
});

test("West Virginia: Parkersburg $2.50 per week and Weirton $2.00 through 2026-05-16, then $5.00", () => {
  assert.equal(byCode("WV-PARKERSBURG").kind, "flat-per-week");
  assert.equal(versionOn("WV-PARKERSBURG", "2026-06-15").flatAmount, 2.5);
  assert.equal(byCode("WV-WEIRTON").kind, "flat-per-week");
  assert.equal(versionOn("WV-WEIRTON", "2026-05-16").flatAmount, 2);
  assert.equal(versionOn("WV-WEIRTON", "2026-05-17").flatAmount, 5);
  // Weirton regulation 1.2: $10.83 when paid twice a month, $10.00 when paid every other week.
  assert.equal(Math.round(((versionOn("WV-WEIRTON", "2026-11-29").flatAmount * 52) / 24) * 100) / 100, 10.83);
  assert.equal(versionOn("WV-WEIRTON", "2026-11-29").flatAmount * 2, 10);
});

test("West Virginia: Huntington $5.00, Charleston $3.00 and Morgantown $3.00 per week worked in the city", () => {
  const huntington = byCode("WV-HUNTINGTON");
  assert.equal(huntington.kind, "flat-per-week");
  assert.equal(huntington.withholdingRule, "work-location-only");
  assert.equal(versionOn("WV-HUNTINGTON", "2026-06-15").flatAmount, 5);
  for (const code of ["WV-CHARLESTON", "WV-MORGANTOWN"]) {
    assert.equal(byCode(code).kind, "flat-per-week");
    assert.equal(byCode(code).withholdingRule, "work-location-only");
    assert.equal(versionOn(code, "2026-06-15").flatAmount, 3);
  }
});

test("only the two school-board entries have a non-resident rate below the resident rate under work-location-only", () => {
  const split = rules.jurisdictions
    .filter((entry) => entry.kind === "percent" && entry.withholdingRule === "work-location-only")
    .filter((entry) => entry.versions.some((version) => version.residentRate !== version.nonResidentRate))
    .map((entry) => entry.code)
    .sort();
  assert.deepEqual(split, ["KY-BOONE-COUNTY-SCHOOLS", "KY-FAYETTE-COUNTY-SCHOOLS"]);
});

test("Oregon income-threshold taxes and employer-paid taxes are left out of the data", () => {
  // Metro SHS and Multnomah PFA withholding starts at $200,000 of annual pay and cannot be
  // expressed in this data shape. See the research notes.
  assert.equal(rules.jurisdictions.some((entry) => entry.stateCode === "OR"), false);
});
