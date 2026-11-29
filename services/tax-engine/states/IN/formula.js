"use strict";

// Indiana state and county income tax withholding.
//
// Official method: Indiana Department of Revenue, Departmental Notice #1,
// "How to Compute Withholding for State and County Income Tax":
//
//   1. Deduction constant for each kind of exemption claimed on Form WH-4
//      = (annual exemption amount x number claimed) / pay periods, to the cent
//        Table A: personal exemptions (WH-4 line 5)                       $1,000 each
//        Table B: additional dependent exemptions (WH-4 line 6)           $1,500 each
//        Table B: first-time additional dependent exemptions (line 7)     $1,500 each
//        Table C: adopted dependent exemptions (WH-4 line 8)              $3,000 each
//      (each kind is looked up separately, then the constants are added)
//   2. Taxable income = gross pay for the period - total deduction constant
//   3. State tax  = taxable income x state rate
//      County tax = taxable income x rate of the employee's county
//
// The notice's Daily column divides by 365 (personal exemption $2.74 a day), so a
// daily pay period uses 365. The notice has no rounding instruction; its example
// carries both taxes to the cent ($13.96 and $4.73), which is what is done here.
//
// The state tax is returned in `withholdingCents`; the county tax is a separate
// `localComponents` item (code IN-COUNTY) because it is a separate pay-stub line.
//
// Year-independent: every rate and amount comes from the rule pack (params).

const { D, Dec, normalizeInput, result, localityKey } = require("../_lib");

const DAILY_PAY_PERIODS = 260;

// ---------------------------------------------------------------------------
// County lookup
// ---------------------------------------------------------------------------

// Best-effort map of Indiana cities and towns to the county they lie in (the county that
// holds most of the municipality when it straddles a line). This is geography, not tax
// data: the rates always come from the rule pack's official county table. It lists every
// county seat plus the larger municipalities.
const CITY_TO_COUNTY = {
  Adams: ["Decatur", "Berne"],
  Allen: ["Fort Wayne", "Ft Wayne", "New Haven", "Huntertown", "Leo-Cedarville"],
  Bartholomew: ["Columbus"],
  Benton: ["Fowler"],
  Blackford: ["Hartford City"],
  Boone: ["Lebanon", "Zionsville", "Whitestown"],
  Brown: ["Nashville"],
  Carroll: ["Delphi"],
  Cass: ["Logansport"],
  Clark: ["Jeffersonville", "Clarksville", "Sellersburg", "Charlestown"],
  Clay: ["Brazil"],
  Clinton: ["Frankfort"],
  Crawford: ["English"],
  Daviess: ["Washington"],
  Dearborn: ["Lawrenceburg", "Aurora"],
  Decatur: ["Greensburg"],
  DeKalb: ["Auburn", "Garrett"],
  Delaware: ["Muncie", "Yorktown"],
  Dubois: ["Jasper", "Huntingburg"],
  Elkhart: ["Elkhart", "Goshen", "Nappanee"],
  Fayette: ["Connersville"],
  Floyd: ["New Albany"],
  Fountain: ["Covington", "Attica"],
  Franklin: ["Brookville"],
  Fulton: ["Rochester"],
  Gibson: ["Princeton", "Fort Branch"],
  Grant: ["Marion", "Gas City"],
  Greene: ["Bloomfield", "Linton"],
  Hamilton: ["Noblesville", "Carmel", "Fishers", "Westfield", "Cicero", "Sheridan"],
  Hancock: ["Greenfield", "McCordsville", "Fortville", "New Palestine"],
  Harrison: ["Corydon"],
  Hendricks: ["Danville", "Plainfield", "Brownsburg", "Avon"],
  Henry: ["New Castle"],
  Howard: ["Kokomo"],
  Huntington: ["Huntington"],
  Jackson: ["Brownstown", "Seymour"],
  Jasper: ["Rensselaer"],
  Jay: ["Portland"],
  Jefferson: ["Madison"],
  Jennings: ["Vernon", "North Vernon"],
  Johnson: ["Franklin", "Greenwood", "Bargersville", "Whiteland", "New Whiteland"],
  Knox: ["Vincennes"],
  Kosciusko: ["Warsaw", "Winona Lake"],
  LaGrange: ["LaGrange"],
  Lake: [
    "Crown Point", "Hammond", "Gary", "Merrillville", "Schererville", "Hobart", "East Chicago",
    "Highland", "Munster", "St. John", "Griffith", "Dyer", "Cedar Lake", "Lake Station", "Lowell",
    "Whiting",
  ],
  LaPorte: ["La Porte", "Michigan City"],
  Lawrence: ["Bedford", "Mitchell"],
  Madison: ["Anderson", "Elwood", "Pendleton", "Alexandria"],
  Marion: ["Indianapolis", "Indy", "Lawrence", "Beech Grove", "Speedway", "Cumberland", "Southport"],
  Marshall: ["Plymouth", "Bremen"],
  Martin: ["Shoals", "Loogootee"],
  Miami: ["Peru"],
  Monroe: ["Bloomington", "Ellettsville"],
  Montgomery: ["Crawfordsville"],
  Morgan: ["Martinsville", "Mooresville"],
  Newton: ["Kentland"],
  Noble: ["Albion", "Kendallville", "Ligonier"],
  Ohio: ["Rising Sun"],
  Orange: ["Paoli"],
  Owen: ["Spencer"],
  Parke: ["Rockville"],
  Perry: ["Tell City", "Cannelton"],
  Pike: ["Petersburg"],
  Porter: ["Valparaiso", "Portage", "Chesterton"],
  Posey: ["Mount Vernon", "Mt Vernon"],
  Pulaski: ["Winamac"],
  Putnam: ["Greencastle"],
  Randolph: ["Winchester"],
  Ripley: ["Versailles", "Batesville"],
  Rush: ["Rushville"],
  "St. Joseph": ["South Bend", "Mishawaka", "Granger"],
  Scott: ["Scottsburg"],
  Shelby: ["Shelbyville"],
  Spencer: ["Rockport"],
  Starke: ["Knox"],
  Steuben: ["Angola"],
  Sullivan: ["Sullivan"],
  Switzerland: ["Vevay"],
  Tippecanoe: ["Lafayette", "West Lafayette"],
  Tipton: ["Tipton"],
  Union: ["Liberty"],
  Vanderburgh: ["Evansville"],
  Vermillion: ["Newport", "Clinton"],
  Vigo: ["Terre Haute"],
  Wabash: ["Wabash", "North Manchester"],
  Warren: ["Williamsport"],
  Warrick: ["Boonville", "Newburgh"],
  Washington: ["Salem"],
  Wayne: ["Richmond"],
  Wells: ["Bluffton"],
  White: ["Monticello"],
  Whitley: ["Columbia City"],
};

// Towns whose name is "<County name> City" but which lie in a different county.
// localityKey() drops the word "city", so these are only used when the user typed it.
const CITY_SUFFIX_TOWNS = new Map([["union", "Randolph"], ["fountain", "Wayne"]]);

// Spellings of county names users commonly type.
const COUNTY_ALIASES = new Map([["vermilion", "Vermillion"], ["stjoe", "St. Joseph"]]);

/** localityKey() without spaces, so "La Porte" = "LaPorte" and "De Kalb" = "DeKalb". */
function squash(name) {
  return localityKey(name).replace(/ /g, "");
}

const CITY_INDEX = new Map();
for (const [county, cities] of Object.entries(CITY_TO_COUNTY)) {
  for (const city of cities) CITY_INDEX.set(squash(city), { county, city });
}

function findCountyByName(counties, name) {
  const key = squash(name);
  if (!key) return null;
  const wanted = COUNTY_ALIASES.has(key) ? squash(COUNTY_ALIASES.get(key)) : key;
  return counties.find((county) => squash(county.name) === wanted) || null;
}

// Other states' names and postal codes. A locality that ends in one of these ("Marion, Ohio",
// "Chicago, IL") is not an Indiana place, so no Indiana county is matched from it.
const OTHER_STATES = new Set(
  (
    "alabama al alaska ak arizona az arkansas ar california ca colorado co connecticut ct delaware de " +
    "districtofcolumbia dc florida fl georgia ga hawaii hi idaho id illinois il iowa ia kansas ks kentucky ky " +
    "louisiana la maine me maryland md massachusetts ma michigan mi minnesota mn mississippi ms missouri mo " +
    "montana mt nebraska ne nevada nv newhampshire nh newjersey nj newmexico nm newyork ny northcarolina nc " +
    "northdakota nd ohio oh oklahoma ok oregon or pennsylvania pa rhodeisland ri southcarolina sc southdakota sd " +
    "tennessee tn texas tx utah ut vermont vt virginia va washington wa westvirginia wv wisconsin wi wyoming wy"
  ).split(" ")
);
const INDIANA_TOKENS = new Set(["indiana", "ind", "in", "usa", "us", "unitedstates"]);

const lettersOnly = (text) => String(text).toLowerCase().replace(/[^a-z]/g, "");
const saysCounty = (text) => /\b(county|cnty)\b/i.test(text) || /\bco\.?$/i.test(text.trim());

function cityLookup(text) {
  const key = squash(text);
  if (!key) return null;
  const saysCity = /\bcity\b/i.test(text) && !/^\s*city\s+of\b/i.test(text);
  if (saysCity && CITY_SUFFIX_TOWNS.has(key)) return { county: CITY_SUFFIX_TOWNS.get(key), city: text.trim() };
  return CITY_INDEX.get(key) || null;
}

/**
 * Resolve free text ("Marion County", "Indianapolis", "South Bend, IN 46601", "Carmel, Hamilton
 * County", "49") to a row of the pack's county table.
 * Returns { county, matchedAs, matchedText } or null.
 *
 * Reading order:
 *   - a trailing ", IN" / "Indiana" / ZIP code is ignored; a trailing other state means no match;
 *   - a two-digit Indiana county code;
 *   - any comma-separated part that says "County" (or ends in "Co."): county names only;
 *   - otherwise the first part as a city/town in CITY_TO_COUNTY (the wizard field is the home
 *     city, so "Marion" is the city of Marion in Grant County, "Franklin" the city in Johnson County);
 *   - otherwise the first part as a bare county name ("Vanderburgh").
 */
function resolveCounty(counties, rawText) {
  const text = String(rawText ?? "").replace(/\b\d{5}(-\d{4})?\b/g, " ").trim();
  if (!text) return null;
  const parts = text.split(/[,;/|]+/).map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) return null;

  // "Fort Wayne IN" without a comma.
  const withoutState = parts[parts.length - 1].replace(/\s+(indiana|ind\.?|in)\.?$/i, "").trim();
  if (withoutState) parts[parts.length - 1] = withoutState;

  while (parts.length > 1) {
    const last = lettersOnly(parts[parts.length - 1]);
    if (INDIANA_TOKENS.has(last)) {
      parts.pop();
    } else if (OTHER_STATES.has(last)) {
      // "Muncie, Delaware" / "Salem, Washington": the second word is the city's own Indiana county.
      const city = cityLookup(parts[0]);
      if (city && lettersOnly(city.county) === last) parts.pop();
      else return null;
    } else {
      break;
    }
  }

  if (parts.length === 1 && /^\d{1,2}$/.test(parts[0])) {
    const code = parts[0].padStart(2, "0");
    const county = counties.find((row) => row.code === code) || null;
    return county ? { county, matchedAs: "county code", matchedText: parts[0] } : null;
  }

  const countyParts = parts.filter(saysCounty);
  if (countyParts.length > 0) {
    for (const part of countyParts) {
      const name = part.replace(/\b(county|cnty)\b/gi, " ").replace(/\bco\.?$/i, " ").replace(/\bof\b/gi, " ");
      const county = findCountyByName(counties, name);
      if (county) return { county, matchedAs: "county name", matchedText: part };
    }
    return null; // a county was named, but it is not an Indiana county
  }

  const first = parts[0];
  const city = cityLookup(first);
  if (city) {
    const county = findCountyByName(counties, city.county);
    if (county) return { county, matchedAs: "city", matchedText: city.city };
  }
  const county = findCountyByName(counties, first);
  return county ? { county, matchedAs: "county name", matchedText: first } : null;
}

// ---------------------------------------------------------------------------
// Certificate
// ---------------------------------------------------------------------------

function wholeNumber(value, name) {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new TypeError(`IN certificate.${name} must be a nonnegative whole number, got ${value}`);
  }
  return value;
}

/**
 * Form WH-4 values assumed when the wizard supplies only the three facts.
 *   line 5 (personal exemptions) = line 1 (self) + line 2 (spouse who does not claim their
 *     own, i.e. married filing jointly) + line 3 (dependents) + line 4 (age 65 or over / blind)
 *   line 6 (additional dependent exemptions) = dependents, each taken to be a qualifying
 *     dependent child (under 19, or under 24 and a full-time student)
 *   lines 7 and 8 (first-time and adopted dependents) = 0; lines 9 and 10 = no extra withholding
 */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  const spouse = filingStatus === "marriedJoint" ? 1 : 0;
  return {
    personalExemptions: 1 + spouse + dependents + age65OrBlindCount,
    additionalDependentExemptions: dependents,
    firstTimeDependentExemptions: 0,
    adoptedDependentExemptions: 0,
    additionalStateWithholdingCents: 0,
    additionalCountyWithholdingCents: 0,
    county: null,
    outOfStateResident: false,
    countyOfPrincipalEmployment: null,
    exempt: false,
  };
}

// ---------------------------------------------------------------------------
// Computation
// ---------------------------------------------------------------------------

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const supplied = input.certificate || {};
  const cert = { ...defaultCertificate(params, input), ...supplied };
  const personal = wholeNumber(cert.personalExemptions, "personalExemptions");
  const additionalDependent = wholeNumber(cert.additionalDependentExemptions, "additionalDependentExemptions");
  const firstTime = wholeNumber(cert.firstTimeDependentExemptions, "firstTimeDependentExemptions");
  const adopted = wholeNumber(cert.adoptedDependentExemptions, "adoptedDependentExemptions");
  const extraStateCents = wholeNumber(cert.additionalStateWithholdingCents, "additionalStateWithholdingCents");
  const extraCountyCents = wholeNumber(cert.additionalCountyWithholdingCents, "additionalCountyWithholdingCents");

  const assumptions = [];
  if (supplied.personalExemptions === undefined || supplied.additionalDependentExemptions === undefined) {
    assumptions.push(
      `Form WH-4 not supplied in full: used line 5 = ${personal} personal exemption(s) (1 for the employee, ` +
        "1 for a spouse when married filing jointly, 1 per dependent, 1 per age 65 or over / blind exemption) and " +
        `line 6 = ${additionalDependent} additional dependent exemption(s) (each dependent treated as a qualifying ` +
        "dependent child); no first-time or adopted dependent exemptions."
    );
  }

  const isDaily = input.payPeriodsPerYear === DAILY_PAY_PERIODS;
  const payPeriods = isDaily ? params.dailyPayPeriodsPerYear : input.payPeriodsPerYear;
  if (isDaily) {
    assumptions.push(
      `Daily pay period: exemptions are divided by ${payPeriods} days, as in the Daily column of Departmental Notice #1.`
    );
  }

  // Deduction constants (Tables A, B, C), each rounded to the cent like the printed tables.
  const constant = (count, annualAmount) => D(annualAmount).times(count).div(payPeriods).round(2, "half-up");
  const constantPersonal = constant(personal, params.personalExemption);
  const constantAdditionalDependent = constant(additionalDependent, params.additionalDependentExemption);
  const constantFirstTime = constant(firstTime, params.firstTimeDependentExemption);
  const constantAdopted = constant(adopted, params.adoptedDependentExemption);
  const totalConstant = constantPersonal
    .plus(constantAdditionalDependent)
    .plus(constantFirstTime)
    .plus(constantAdopted);

  const wages = Dec.fromCents(input.periodWagesCents);
  const taxableIncome = wages.minus(totalConstant).floorZero();
  const exempt = Boolean(cert.exempt);
  const hasWages = input.periodWagesCents > 0;

  // County of residence on January 1 (or, for an employee living outside Indiana on
  // January 1, the Indiana county of the principal place of work).
  let countyText;
  let countyBasis;
  if (cert.outOfStateResident) {
    countyText = cert.countyOfPrincipalEmployment || input.workLocality;
    countyBasis = "Indiana county of principal employment (employee lives outside Indiana)";
  } else {
    countyText = cert.county || input.residentLocality;
    countyBasis = "county of residence";
  }
  const match = resolveCounty(params.counties, countyText);

  const stateTax = taxableIncome.times(params.stateRate).round(2, "half-up");
  let stateWithholding = stateTax;
  if (exempt) {
    stateWithholding = Dec.zero();
    assumptions.push("certificate.exempt is set: no Indiana state or county income tax withheld.");
  } else if (hasWages && extraStateCents > 0) {
    stateWithholding = Dec.min(stateTax.plus(Dec.fromCents(extraStateCents)), wages);
  }

  const localComponents = [];
  let countyTax = Dec.zero();
  if (match && !exempt) {
    const { county } = match;
    countyTax = taxableIncome.times(county.rate).round(2, "half-up");
    let countyWithholding = countyTax;
    if (hasWages && extraCountyCents > 0) {
      countyWithholding = Dec.min(countyTax.plus(Dec.fromCents(extraCountyCents)), wages);
    }
    localComponents.push({
      code: "IN-COUNTY",
      label: `${county.name} County Tax`,
      withholdingCents: countyWithholding.toCents(),
    });
    const how =
      match.matchedAs === "city"
        ? `"${String(countyText).trim()}" read as the city or town of ${match.matchedText}, which is in ${county.name} County ` +
          `(write "<name> County" to name a county directly)`
        : `"${String(countyText).trim()}" read as a ${match.matchedAs}`;
    assumptions.push(
      `County tax: ${how}; withheld at the ${county.name} County rate ${D(county.rate).toString()} ` +
        `(code ${county.code}) as the ${countyBasis}. Indiana fixes the county on January 1 of the year; ` +
        "the locality given was taken to be the January 1 county."
    );
    if (params.countyRatesNote) assumptions.push(params.countyRatesNote);
  } else if (!exempt) {
    const given = String(countyText ?? "").trim();
    const wanted = cert.outOfStateResident
      ? "Indiana county of principal employment as of January 1"
      : "county of residence as of January 1";
    assumptions.push(
      (given ? `No Indiana county could be matched from "${given}"` : `No ${wanted} was given`) +
        ": no county income tax was withheld. Every Indiana county imposes the tax, so the pay stub is " +
        `missing it until the ${wanted} is supplied.`
    );
  }

  return result(
    stateWithholding,
    {
      method: "Indiana Departmental Notice #1 deduction-constant method",
      wages: wages.toFixed(2),
      payPeriodsPerYear: String(payPeriods),
      personalExemptions: String(personal),
      additionalDependentExemptions: String(additionalDependent),
      firstTimeDependentExemptions: String(firstTime),
      adoptedDependentExemptions: String(adopted),
      deductionConstantPersonal: constantPersonal.toFixed(2),
      deductionConstantAdditionalDependent: constantAdditionalDependent.toFixed(2),
      deductionConstantFirstTimeDependent: constantFirstTime.toFixed(2),
      deductionConstantAdoptedDependent: constantAdopted.toFixed(2),
      totalDeductionConstant: totalConstant.toFixed(2),
      taxableIncome: taxableIncome.toFixed(2),
      stateRate: D(params.stateRate).toString(),
      stateTax: stateTax.toFixed(2),
      additionalStateWithholding: Dec.fromCents(extraStateCents).toFixed(2),
      countyCode: match ? match.county.code : "",
      countyName: match ? match.county.name : "",
      countyRate: match ? D(match.county.rate).toString() : "",
      countyMatchedAs: match ? match.matchedAs : "",
      countyTax: countyTax.toFixed(2),
      additionalCountyWithholding: Dec.fromCents(extraCountyCents).toFixed(2),
      exempt: String(exempt),
    },
    { assumptions, localComponents }
  );
}

module.exports = { compute, defaultCertificate, resolveCounty, CITY_TO_COUNTY };
