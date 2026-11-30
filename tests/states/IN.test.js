"use strict";

// Indiana state and county withholding tests.
//
// Expected amounts come from Indiana Department of Revenue Departmental Notice #1,
// "How to Compute Withholding for State and County Income Tax" (revision R47 / 10-26,
// effective Oct. 1, 2026; read 2026-11-29): its worked example, its deduction-constant
// Tables A, B and C, and its county rate table. The January 1, 2026 county table differs
// from the October one in a single county (Boone), as the notice's asterisk footnote says.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate, resolveCounty, CITY_TO_COUNTY } = require("../../services/tax-engine/states/IN/formula");
const packs = require("../../services/tax-engine/states/IN/2026");

const [packJan, packOct] = packs;
const cents = (dollars) => Math.round(dollars * 100);

function run(pack, wages, payPeriodsPerYear, certificate, extra = {}) {
  return compute(pack.params, {
    periodWagesCents: cents(wages),
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate,
    ...extra,
  });
}

const NO_EXEMPTIONS = {
  personalExemptions: 0,
  additionalDependentExemptions: 0,
  firstTimeDependentExemptions: 0,
  adoptedDependentExemptions: 0,
};

const countyRate = (pack, name) => pack.params.counties.find((county) => county.name === name).rate;

test("IN 2026 packs: two effective dates, state rate 2.95%, exemption amounts of Departmental Notice #1", () => {
  assert.equal(packs.length, 2);
  assert.deepEqual(packs.map((pack) => pack.effectiveFrom), ["2026-01-01", "2026-10-01"]);
  for (const pack of packs) {
    assert.equal(pack.stateCode, "IN");
    assert.equal(pack.taxYear, 2026);
    assert.equal(pack.status, "official");
    assert.equal(pack.params.stateRate, 0.0295);
    assert.equal(pack.params.personalExemption, 1000);
    assert.equal(pack.params.additionalDependentExemption, 1500);
    assert.equal(pack.params.firstTimeDependentExemption, 1500);
    assert.equal(pack.params.adoptedDependentExemption, 3000);
    assert.equal(pack.params.dailyPayPeriodsPerYear, 365);
  }
});

test("IN 2026 packs: complete county tables (92 counties, codes 01-92) that differ only in Boone County", () => {
  for (const pack of packs) {
    const { counties } = pack.params;
    assert.equal(counties.length, 92);
    counties.forEach((county, index) => {
      assert.equal(county.code, String(index + 1).padStart(2, "0"));
      assert.ok(county.rate >= 0.005 && county.rate <= 0.03, `${county.name} ${county.rate}`);
    });
    assert.equal(new Set(counties.map((county) => county.name)).size, 92);
  }
  const changed = packJan.params.counties.filter(
    (county, index) => county.rate !== packOct.params.counties[index].rate
  );
  assert.deepEqual(changed.map((county) => county.name), ["Boone"]);
  // Boone: .017 until the Oct. 1, 2026 revision, 0.0171* in the Oct. 1, 2026 table.
  assert.equal(countyRate(packJan, "Boone"), 0.017);
  assert.equal(countyRate(packOct, "Boone"), 0.0171);
});

test("IN 2026: county rates printed in 'Indiana County Tax Rates: Effective Oct. 1, 2026', notice p. 5 (spot values)", () => {
  const printed = {
    Adams: 0.016, Allen: 0.0159, Brown: 0.025234, Carroll: 0.024733, Clay: 0.0235, Grant: 0.0275,
    Greene: 0.0235, Hamilton: 0.011, Howard: 0.0235, Jasper: 0.02864, Lake: 0.015, Marion: 0.0202,
    Martin: 0.025, Miami: 0.0254, Monroe: 0.0214, Porter: 0.005, Randolph: 0.03, Shelby: 0.017,
    "St. Joseph": 0.0175, Tippecanoe: 0.0128, Union: 0.0275, Vanderburgh: 0.0125, Whitley: 0.016829,
  };
  for (const [name, rate] of Object.entries(printed)) {
    assert.equal(countyRate(packOct, name), rate, name);
    assert.equal(countyRate(packJan, name), rate, name);
  }
});

test("IN 2026: Departmental Notice #1 p. 3 worked example (weekly $800; 5 personal, 3 additional dependent, 1 first-time, 2 adopted; county rate .01 -> state $13.96, county $4.73)", () => {
  // Kosciusko County's printed rate is 0.01, the county rate used in the notice's example.
  assert.equal(countyRate(packOct, "Kosciusko"), 0.01);
  for (const pack of packs) {
    const out = run(pack, 800, 52, {
      personalExemptions: 5,
      additionalDependentExemptions: 3,
      firstTimeDependentExemptions: 1,
      adoptedDependentExemptions: 2,
      county: "Kosciusko County",
    });
    assert.equal(out.detail.deductionConstantPersonal, "96.15");
    assert.equal(out.detail.deductionConstantAdditionalDependent, "86.54");
    assert.equal(out.detail.deductionConstantFirstTimeDependent, "28.85");
    assert.equal(out.detail.deductionConstantAdoptedDependent, "115.38");
    assert.equal(out.detail.totalDeductionConstant, "326.92");
    assert.equal(out.detail.taxableIncome, "473.08");
    assert.equal(out.withholdingCents, 1396);
    assert.deepEqual(out.localComponents, [
      { code: "IN-COUNTY", label: "Kosciusko County Tax", withholdingCents: 473 },
    ]);
  }
});

test("IN 2026: notice p. 2, Table A deduction constants (personal exemptions 1-6; daily, weekly, bi-weekly, semi-monthly, monthly)", () => {
  const tableA = [
    [2.74, 19.23, 38.46, 41.67, 83.33],
    [5.48, 38.46, 76.92, 83.33, 166.67],
    [8.22, 57.69, 115.38, 125.0, 250.0],
    [10.96, 76.92, 153.85, 166.67, 333.33],
    [13.7, 96.15, 192.31, 208.33, 416.67],
    [16.44, 115.38, 230.77, 250.0, 500.0],
  ];
  const periods = [260, 52, 26, 24, 12];
  tableA.forEach((row, index) => {
    row.forEach((expected, column) => {
      const out = run(packOct, 5000, periods[column], { ...NO_EXEMPTIONS, personalExemptions: index + 1 });
      assert.equal(out.detail.deductionConstantPersonal, expected.toFixed(2), `${index + 1} exemptions, ${periods[column]} periods`);
    });
  });
});

test("IN 2026: notice p. 2, Table B deduction constants (additional and first-time dependent exemptions 1-5)", () => {
  const tableB = [
    [4.11, 28.85, 57.69, 62.5, 125.0],
    [8.22, 57.69, 115.38, 125.0, 250.0],
    [12.33, 86.54, 173.08, 187.5, 375.0],
    [16.44, 115.38, 230.77, 250.0, 500.0],
    [20.55, 144.23, 288.46, 312.5, 625.0],
  ];
  const periods = [260, 52, 26, 24, 12];
  tableB.forEach((row, index) => {
    row.forEach((expected, column) => {
      const additional = run(packOct, 5000, periods[column], { ...NO_EXEMPTIONS, additionalDependentExemptions: index + 1 });
      assert.equal(additional.detail.deductionConstantAdditionalDependent, expected.toFixed(2));
      const firstTime = run(packOct, 5000, periods[column], { ...NO_EXEMPTIONS, firstTimeDependentExemptions: index + 1 });
      assert.equal(firstTime.detail.deductionConstantFirstTimeDependent, expected.toFixed(2));
    });
  });
});

test("IN 2026: notice p. 2, Table C deduction constants (adopted dependent exemptions 1-5)", () => {
  const tableC = [
    [8.22, 57.69, 115.38, 125.0, 250.0],
    [16.44, 115.38, 230.77, 250.0, 500.0],
    [24.66, 173.08, 346.15, 375.0, 750.0],
    [32.88, 230.77, 461.54, 500.0, 1000.0],
    [41.1, 288.46, 576.92, 625.0, 1250.0],
  ];
  const periods = [260, 52, 26, 24, 12];
  tableC.forEach((row, index) => {
    row.forEach((expected, column) => {
      const out = run(packOct, 5000, periods[column], { ...NO_EXEMPTIONS, adoptedDependentExemptions: index + 1 });
      assert.equal(out.detail.deductionConstantAdoptedDependent, expected.toFixed(2));
    });
  });
});

test("IN 2026: one-time payments such as a bonus are computed without exemptions (rate x payment)", () => {
  const out = run(packOct, 1000, 52, { ...NO_EXEMPTIONS, county: "Warrick" });
  assert.equal(out.withholdingCents, 2950); // $1,000 x 2.95%
  assert.equal(out.localComponents[0].withholdingCents, 1000); // $1,000 x .01
});

test("IN 2026: low, middle and high wages across pay frequencies (Table A constant, Marion County .0202)", () => {
  const certificate = { ...NO_EXEMPTIONS, personalExemptions: 1, county: "Marion County" };
  // Weekly $15: below the $19.23 constant -> nothing.
  let out = run(packOct, 15, 52, certificate);
  assert.equal(out.withholdingCents, 0);
  assert.equal(out.localComponents[0].withholdingCents, 0);
  // Bi-weekly $2,000: (2,000 - 38.46) = 1,961.54; x .0295 = 57.865; x .0202 = 39.623
  out = run(packOct, 2000, 26, certificate);
  assert.equal(out.withholdingCents, 5787);
  assert.equal(out.localComponents[0].withholdingCents, 3962);
  // Semi-monthly $4,000: (4,000 - 41.67) = 3,958.33; x .0295 = 116.770; x .0202 = 79.958
  out = run(packOct, 4000, 24, certificate);
  assert.equal(out.withholdingCents, 11677);
  assert.equal(out.localComponents[0].withholdingCents, 7996);
  // Monthly $20,000: (20,000 - 83.33) = 19,916.67; x .0295 = 587.541; x .0202 = 402.316
  out = run(packOct, 20000, 12, certificate);
  assert.equal(out.withholdingCents, 58754);
  assert.equal(out.localComponents[0].withholdingCents, 40232);
  // Annual $60,000: (60,000 - 1,000) = 59,000; x .0295 = 1,740.50; x .0202 = 1,191.80
  out = run(packOct, 60000, 1, certificate);
  assert.equal(out.withholdingCents, 174050);
  assert.equal(out.localComponents[0].withholdingCents, 119180);
});

test("IN 2026: agrees with the USDA NFC annualized formula for a bi-weekly payroll (cross-check)", () => {
  // NFC-26-1774379018 / NFC-26-1775234392: (annual wages - $1,000 x exemptions - $1,500 x additional) x rate / 26.
  // $2,600 bi-weekly, 3 personal, 2 additional dependents, Allen County 1.59%:
  // annual 67,600 - 3,000 - 3,000 = 61,600; x 2.95% / 26 = 69.892; x 1.59% / 26 = 37.671
  const out = run(packOct, 2600, 26, {
    ...NO_EXEMPTIONS, personalExemptions: 3, additionalDependentExemptions: 2, county: "Allen",
  });
  assert.ok(Math.abs(out.withholdingCents - 6989) <= 1);
  assert.ok(Math.abs(out.localComponents[0].withholdingCents - 3767) <= 1);
});

test("IN 2026: Boone County is withheld at .017 before Oct. 1, 2026 and .0171 from Oct. 1, 2026", () => {
  // Weekly $1,019.23 with one personal exemption ($19.23) leaves $1,000.00 taxable.
  const certificate = { ...NO_EXEMPTIONS, personalExemptions: 1, county: "Boone County" };
  assert.equal(run(packJan, 1019.23, 52, certificate).localComponents[0].withholdingCents, 1700);
  assert.equal(run(packOct, 1019.23, 52, certificate).localComponents[0].withholdingCents, 1710);
  // The state tax is the same in both packs: $1,000 x 2.95%.
  assert.equal(run(packJan, 1019.23, 52, certificate).withholdingCents, 2950);
  assert.equal(run(packOct, 1019.23, 52, certificate).withholdingCents, 2950);
});

test("IN 2026: Form WH-4 lines 9 and 10 add to the state and county amounts; exempt withholds nothing", () => {
  const certificate = {
    ...NO_EXEMPTIONS, personalExemptions: 1, county: "Lake",
    additionalStateWithholdingCents: 500, additionalCountyWithholdingCents: 250,
  };
  // Bi-weekly $2,000: taxable 1,961.54; state 57.87 + 5.00; Lake .015 -> 29.42 + 2.50
  const out = run(packOct, 2000, 26, certificate);
  assert.equal(out.withholdingCents, 6287);
  assert.equal(out.localComponents[0].withholdingCents, 3192);
  const zero = run(packOct, 0, 26, certificate);
  assert.equal(zero.withholdingCents, 0);
  assert.equal(zero.localComponents[0].withholdingCents, 0);
  const exempt = run(packOct, 2000, 26, { ...certificate, exempt: true });
  assert.equal(exempt.withholdingCents, 0);
  assert.deepEqual(exempt.localComponents, []);
});

test("IN county lookup: 'X County', bare county names, codes, cities and ambiguous names", () => {
  const { counties } = packOct.params;
  const name = (text) => {
    const match = resolveCounty(counties, text);
    return match ? match.county.name : null;
  };
  // County names, with and without the word "County".
  assert.equal(name("Marion County"), "Marion");
  assert.equal(name("marion county, IN"), "Marion");
  assert.equal(name("County of Allen"), "Allen");
  assert.equal(name("Vanderburgh"), "Vanderburgh");
  assert.equal(name("St. Joseph County"), "St. Joseph");
  assert.equal(name("Saint Joseph"), "St. Joseph");
  assert.equal(name("La Porte County"), "LaPorte");
  assert.equal(name("De Kalb Co."), "DeKalb");
  assert.equal(name("Lagrange county"), "LaGrange");
  assert.equal(name("Vermilion County"), "Vermillion");
  assert.equal(name("49"), "Marion");
  assert.equal(name("2"), "Allen");
  // Cities and towns.
  assert.equal(name("Indianapolis"), "Marion");
  assert.equal(name("Fort Wayne, IN 46802"), "Allen");
  assert.equal(name("Ft. Wayne"), "Allen");
  assert.equal(name("Evansville"), "Vanderburgh");
  assert.equal(name("South Bend"), "St. Joseph");
  assert.equal(name("Carmel"), "Hamilton");
  assert.equal(name("Bloomington, Indiana"), "Monroe");
  assert.equal(name("Gary"), "Lake");
  assert.equal(name("Michigan City"), "LaPorte");
  assert.equal(name("City of Lafayette"), "Tippecanoe");
  assert.equal(name("Terre Haute"), "Vigo");
  assert.equal(name("St. John"), "Lake");
  assert.equal(name("Mt. Vernon"), "Posey");
  // A bare name that is both a city and a different county is read as the city
  // (the wizard field is the home city); "County" selects the county.
  assert.equal(name("Marion"), "Grant");
  assert.equal(name("Lawrence"), "Marion");
  assert.equal(name("Lawrence County"), "Lawrence");
  assert.equal(name("Franklin"), "Johnson");
  assert.equal(name("Franklin County"), "Franklin");
  assert.equal(name("Madison"), "Jefferson");
  assert.equal(name("Jasper"), "Dubois");
  assert.equal(name("Washington"), "Daviess");
  assert.equal(name("Union City"), "Randolph");
  assert.equal(name("Union"), "Union");
  assert.equal(name("Fountain City"), "Wayne");
  assert.equal(name("Fountain County"), "Fountain");
  // "City, County" and "City, State" forms.
  assert.equal(name("Carmel, Hamilton County"), "Hamilton");
  assert.equal(name("Marion, Marion County, IN"), "Marion");
  assert.equal(name("Indianapolis, IN, USA"), "Marion");
  assert.equal(name("Washington, IN"), "Daviess");
  assert.equal(name("Fort Wayne IN"), "Allen");
  assert.equal(name("Muncie, Delaware"), "Delaware");
  assert.equal(name("Rising Sun, Ohio"), "Ohio");
  assert.equal(name("Ohio"), "Ohio");
  assert.equal(name("Delaware"), "Delaware");
  // No match: unknown places, other states, counties that are not in Indiana.
  assert.equal(name(""), null);
  assert.equal(name("   "), null);
  assert.equal(name("46204"), null);
  assert.equal(name("Springfield"), null);
  assert.equal(name("Chicago, IL"), null);
  assert.equal(name("Marion, Ohio"), null);
  assert.equal(name("Washington, DC"), null);
  assert.equal(name("Cincinnati, OH 45202"), null);
  assert.equal(name("Wilmington, Delaware"), null);
  assert.equal(name("99"), null);
  assert.equal(name("Nowhere County"), null);
  assert.equal(name("Cook County, IL"), null);
  assert.equal(name("constructor"), null);
});

test("IN county lookup: every county resolves by name and code; every mapped city resolves to its county", () => {
  const { counties } = packOct.params;
  for (const county of counties) {
    const match = resolveCounty(counties, `${county.name} County`);
    assert.ok(match, county.name);
    assert.equal(match.county.code, county.code);
    assert.equal(resolveCounty(counties, county.code).county.name, county.name);
    // Every county has at least its county seat in the city map.
    assert.ok(Array.isArray(CITY_TO_COUNTY[county.name]) && CITY_TO_COUNTY[county.name].length > 0, county.name);
  }
  assert.equal(Object.keys(CITY_TO_COUNTY).length, 92);
  const seen = new Map();
  for (const [countyName, cities] of Object.entries(CITY_TO_COUNTY)) {
    for (const city of cities) {
      const match = resolveCounty(counties, city);
      assert.ok(match, city);
      assert.equal(match.county.name, countyName, city);
      assert.equal(match.matchedAs, "city", city);
      assert.ok(!seen.has(city.toLowerCase()), `duplicate city ${city}`);
      seen.set(city.toLowerCase(), countyName);
    }
  }
});

test("IN 2026 wizard facts: single, no dependents, bi-weekly $2,000, home city Indianapolis", () => {
  const input = {
    periodWagesCents: 200000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 0,
    residentLocality: "Indianapolis",
  };
  assert.deepEqual(defaultCertificate(packOct.params, input), {
    personalExemptions: 1,
    additionalDependentExemptions: 0,
    firstTimeDependentExemptions: 0,
    adoptedDependentExemptions: 0,
    additionalStateWithholdingCents: 0,
    additionalCountyWithholdingCents: 0,
    county: null,
    outOfStateResident: false,
    countyOfPrincipalEmployment: null,
    exempt: false,
  });
  const out = compute(packOct.params, input);
  // (2,000 - 38.46) x 2.95% = 57.865; x 2.02% (Marion) = 39.623
  assert.equal(out.withholdingCents, 5787);
  assert.deepEqual(out.localComponents, [{ code: "IN-COUNTY", label: "Marion County Tax", withholdingCents: 3962 }]);
  assert.ok(out.assumptions.some((line) => line.includes("Form WH-4 not supplied")));
  assert.ok(out.assumptions.some((line) => line.includes("Marion County rate 0.0202")));
});

test("IN 2026 wizard facts: married filing jointly, 2 dependents, monthly $6,000, 'Allen County'", () => {
  const out = compute(packOct.params, {
    periodWagesCents: 600000, payPeriodsPerYear: 12, filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 0,
    residentLocality: "Allen County",
  });
  // line 5 = 1 + 1 + 2 = 4 -> 333.33; line 6 = 2 -> 250.00; taxable 5,416.67
  assert.equal(out.detail.personalExemptions, "4");
  assert.equal(out.detail.additionalDependentExemptions, "2");
  assert.equal(out.detail.totalDeductionConstant, "583.33");
  assert.equal(out.withholdingCents, 15979); // 5,416.67 x 2.95% = 159.79177
  assert.deepEqual(out.localComponents, [{ code: "IN-COUNTY", label: "Allen County Tax", withholdingCents: 8613 }]); // x 1.59% = 86.12505
});

test("IN 2026 wizard facts: head of household, 1 dependent, 1 age-65/blind exemption, weekly $1,000, 'South Bend, IN'", () => {
  const out = compute(packOct.params, {
    periodWagesCents: 100000, payPeriodsPerYear: 52, filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 1,
    residentLocality: "South Bend, IN",
  });
  // line 5 = 1 + 1 + 1 = 3 -> 57.69; line 6 = 1 -> 28.85; taxable 913.46
  assert.equal(out.detail.totalDeductionConstant, "86.54");
  assert.equal(out.withholdingCents, 2695); // 913.46 x 2.95% = 26.94707
  assert.deepEqual(out.localComponents, [{ code: "IN-COUNTY", label: "St. Joseph County Tax", withholdingCents: 1599 }]); // x 1.75% = 15.98555
});

test("IN 2026 wizard facts: no county can be matched -> state tax only, and the assumptions say so", () => {
  const base = { periodWagesCents: 300000, payPeriodsPerYear: 24, filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 0 };
  const blank = compute(packOct.params, base);
  // (3,000 - 41.67) x 2.95% = 87.270735
  assert.equal(blank.withholdingCents, 8727);
  assert.deepEqual(blank.localComponents, []);
  assert.ok(blank.assumptions.some((line) => line.includes("no county income tax was withheld")));
  const unknown = compute(packOct.params, { ...base, residentLocality: "Springfield" });
  assert.deepEqual(unknown.localComponents, []);
  assert.ok(unknown.assumptions.some((line) => line.includes('"Springfield"')));
  // Married filing separately maps like single: one personal exemption.
  const single = compute(packOct.params, { ...base, filingStatus: "single" });
  assert.equal(single.withholdingCents, blank.withholdingCents);
});

test("IN 2026: an employee living outside Indiana is withheld for the county of principal employment", () => {
  const out = compute(packOct.params, {
    periodWagesCents: 200000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 0,
    residentLocality: "Chicago", workLocality: "Hammond",
    certificate: { outOfStateResident: true },
  });
  assert.equal(out.localComponents[0].label, "Lake County Tax");
  assert.equal(out.localComponents[0].withholdingCents, 2942); // 1,961.54 x 1.5% = 29.4231
  // Without the flag the home city decides, and Chicago is not an Indiana county.
  const resident = compute(packOct.params, {
    periodWagesCents: 200000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 0,
    residentLocality: "Chicago", workLocality: "Hammond",
  });
  assert.deepEqual(resident.localComponents, []);
});

test("IN 2026: invalid certificate values are rejected", () => {
  assert.throws(() => run(packOct, 800, 52, { personalExemptions: -1 }), TypeError);
  assert.throws(() => run(packOct, 800, 52, { adoptedDependentExemptions: 0.5 }), TypeError);
});

// ---------------------------------------------------------------------------
// 2027 (carried-forward pack: enacted state rate, county table still the Oct. 1, 2026 one)
// ---------------------------------------------------------------------------

// The 2027 file may be removed (see docs/certification/states/IN.md); the 2026 tests must still run.
let pack2027 = null;
try {
  pack2027 = require("../../services/tax-engine/states/IN/2027");
} catch (error) {
  if (error.code !== "MODULE_NOT_FOUND") throw error;
}
const skip2027 = pack2027 ? false : "services/tax-engine/states/IN/2027.js is not present";

test("IN 2027 pack: enacted 2.9% state rate (IC 6-3-2-1(b)(8); DOR 'will adjust in 2027 to 2.90%'), flagged carried-forward for county rates", { skip: skip2027 }, () => {
  assert.equal(pack2027.stateCode, "IN");
  assert.equal(pack2027.taxYear, 2027);
  assert.equal(pack2027.effectiveFrom, "2027-01-01");
  assert.equal(pack2027.status, "carried-forward");
  assert.equal(pack2027.params.stateRate, 0.029);
  assert.equal(pack2027.params.personalExemption, 1000);
  assert.equal(pack2027.params.additionalDependentExemption, 1500);
  assert.equal(pack2027.params.firstTimeDependentExemption, 1500);
  assert.equal(pack2027.params.adoptedDependentExemption, 3000);
  assert.equal(pack2027.params.countyRatesAsOf, "2026-10-01");
  assert.deepEqual(pack2027.params.counties, packOct.params.counties);
  // The 2026 packs are not altered by loading the 2027 pack.
  assert.equal(packOct.params.stateRate, 0.0295);
  assert.equal(packOct.params.countyRatesNote, undefined);
});

test("IN 2027: state tax at 2.9%; county tax at the Oct. 1, 2026 rate with a note that 2027 county rates were not yet published", { skip: skip2027 }, () => {
  // Weekly $1,019.23 with one personal exemption ($19.23) leaves $1,000.00 taxable.
  const out = run(pack2027, 1019.23, 52, { ...NO_EXEMPTIONS, personalExemptions: 1, county: "Marion County" });
  assert.equal(out.withholdingCents, 2900); // $1,000 x 2.9%
  assert.deepEqual(out.localComponents, [{ code: "IN-COUNTY", label: "Marion County Tax", withholdingCents: 2020 }]);
  assert.ok(out.assumptions.some((line) => line.includes("had not published the county table effective Jan. 1, 2027")));
  // Same example as the notice, at the 2027 state rate: $473.08 x .029 = 13.71932
  const example = run(pack2027, 800, 52, {
    personalExemptions: 5, additionalDependentExemptions: 3, firstTimeDependentExemptions: 1, adoptedDependentExemptions: 2,
  });
  assert.equal(example.withholdingCents, 1372);
});
