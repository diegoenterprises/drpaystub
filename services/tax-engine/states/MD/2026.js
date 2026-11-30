"use strict";

// Maryland income tax withholding (State + county / Baltimore City): wages paid in 2026.
//
// Every number was read on 2026-11-29 from the Comptroller of Maryland publications in
// `sources`. The 2026 Employer Withholding Guide is "Revised December 2025", "effective
// January 2026"; no revision during 2026 was found.
//
// Place-to-county entries (`places`) are a best-effort geographic convenience, not tax
// data: the county of residence on Form MW507 always governs.

const FLAT = (rate) => ({ kind: "flat", rate });

module.exports = {
  stateCode: "MD",
  stateName: "MARYLAND",
  taxYear: 2026,
  effectiveFrom: "2026-01-01",
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    {
      title: "Maryland Employer Withholding Guide (percentage method of withholding)",
      publisher: "Comptroller of Maryland",
      url: "https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2026/withholding-guide.pdf",
      revision: "Revised December 2025 (effective January 2026)",
      retrievedOn: "2026-11-29",
      pages:
        "p. 6 (percentage method steps, rate selection, single/joint rates), p. 9 (lump-sum rate; Anne Arundel and Frederick graduated rates), pp. 13-40 (percentage tables for 10 local rates)",
    },
    {
      title: "Maryland Employer Withholding: percentage method tables, 3.20 percent local income tax",
      publisher: "Comptroller of Maryland",
      url: "https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2026/pm320.pdf",
      revision: "2026 guide pp. 37-39",
      retrievedOn: "2026-11-29",
      pages: "pp. 37-39 (all payroll periods, both filing statuses)",
    },
    {
      title: "Maryland Employer Withholding: percentage method tables, 3.30 percent local income tax",
      publisher: "Comptroller of Maryland",
      url: "https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2026/pm330.pdf",
      revision: "2026 guide pp. 40-42",
      retrievedOn: "2026-11-29",
      pages: "pp. 40-42 (all payroll periods, both filing statuses)",
    },
    {
      title: "Maryland Employer Withholding: percentage method tables, 2.25 percent local income tax",
      publisher: "Comptroller of Maryland",
      url: "https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2026/pm225.pdf",
      revision: "2026 guide pp. 13-15",
      retrievedOn: "2026-11-29",
      pages: "pp. 13-15 (all payroll periods, both filing statuses)",
    },
    {
      title: "Withholding Tax Facts, January 2026 - December 2026",
      publisher: "Comptroller of Maryland",
      url: "https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/legal-publications/facts/withholding-tax-facts-2026.pdf",
      revision: "COM/RAD 098 Revised 12/25",
      retrievedOn: "2026-11-29",
      pages: "2026 local rates for 23 counties and Baltimore City; State rate schedules; $3,200 exemption; 4.75% minimum withholding rate",
    },
    {
      title: "2026 Maryland State and Local Income Tax Withholding Information (memo to all State agencies)",
      publisher: "Comptroller of Maryland, Central Payroll Bureau",
      url: "https://www.marylandcomptroller.gov/content/dam/mdcomp/md/state-payroll/memos/2026/2026-maryland-state-and-local-withholding-information.pdf",
      revision: "February 4, 2026",
      retrievedOn: "2026-11-29",
      pages: "Attachment 1: Local Income Tax Withholding Rates for 2026 (county codes, unknown-county and nonresident rates)",
    },
    {
      title: "Form MW507, Employee's Maryland Withholding Exemption Certificate (2026)",
      publisher: "Comptroller of Maryland",
      url: "https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/forms/2026/mw507.pdf",
      revision: "COM/RAD-036 07/25",
      retrievedOn: "2026-11-29",
      pages: "p. 1 lines 1-2 and rate boxes; p. 2 Personal Exemptions Worksheet",
    },
    {
      title: "Maryland State and Counties Income Tax Withholding (bulletin NFC-26-1783003892)",
      publisher: "USDA National Finance Center",
      url: "https://help.nfc.usda.gov/bulletins/2026/1783003892.htm",
      revision: "Published July 16, 2026 (cross-check: $3,400 standard deduction, $3,200 exemption, State tables, county rates, Anne Arundel and Frederick tables)",
      retrievedOn: "2026-11-29",
      pages: "Withholding formula steps 3-9",
    },
  ],
  params: {
    // "For the purpose of the percentage method calculation the Standard Deduction is $3,400."
    standardDeductionAnnual: 3400,
    // "Employers will use $3,200 as the value of an exemption when using the withholding tables."
    exemptionAnnual: 3200,

    // Per-payroll-period amounts exactly as printed with every percentage table:
    // "Amount of one exemption", "Standard Deduction" and "Do not withhold if gross wages
    // are less than". bracketDivisor is the divisor that reproduces the printed bracket
    // amounts (the Daily table is the Weekly table divided by 7, i.e. 364).
    // Maryland prints no semiannual table: that row is the annual figures divided by 2.
    payrollPeriods: {
      260: { label: "Daily", exemption: 8.77, standardDeduction: 9.31, minimumWages: 13.7, bracketDivisor: 364, official: true },
      52: { label: "Weekly", exemption: 61.54, standardDeduction: 65.38, minimumWages: 96, bracketDivisor: 52, official: true },
      26: { label: "Bi-weekly", exemption: 123.08, standardDeduction: 130.76, minimumWages: 192, bracketDivisor: 26, official: true },
      24: { label: "Semi-monthly", exemption: 133.33, standardDeduction: 141.66, minimumWages: 208, bracketDivisor: 24, official: true },
      12: { label: "Monthly", exemption: 266.67, standardDeduction: 283.33, minimumWages: 417, bracketDivisor: 12, official: true },
      4: { label: "Quarterly", exemption: 800, standardDeduction: 850, minimumWages: 1250, bracketDivisor: 4, official: true },
      2: { label: "Semiannual", exemption: 1600, standardDeduction: 1700, minimumWages: 2500, bracketDivisor: 2, official: false },
      1: { label: "Annual", exemption: 3200, standardDeduction: 3400, minimumWages: 5000, bracketDivisor: 1, official: true },
    },

    // State rates used for withholding. The lower 2% / 3% / 4% brackets are not used:
    // "Maryland law does not permit the use of a rate of less than 4.75% to be used for
    // withholding tax purposes." Annual taxable income, marginal rates.
    stateBrackets: {
      // (b) Single, including Married Filing Separately or Dependent
      single: [
        { over: 0, rate: 0.0475 },
        { over: 100000, rate: 0.05 },
        { over: 125000, rate: 0.0525 },
        { over: 150000, rate: 0.055 },
        { over: 250000, rate: 0.0575 },
        { over: 500000, rate: 0.0625 },
        { over: 1000000, rate: 0.065 },
      ],
      // (a) Married Filing Joint or Head of Household
      joint: [
        { over: 0, rate: 0.0475 },
        { over: 150000, rate: 0.05 },
        { over: 175000, rate: 0.0525 },
        { over: 225000, rate: 0.055 },
        { over: 300000, rate: 0.0575 },
        { over: 600000, rate: 0.0625 },
        { over: 1200000, rate: 0.065 },
      ],
    },

    // "The SINGLE rate is used by single employees; employees who are dependents ...; or
    // employees who are Married planning to file separately. The JOINT rate is used by
    // Married taxpayers who plan to file joint returns, employees who qualify for Head of
    // Household status ..., or ... Widow or Widower with a dependent child."
    filingStatusSchedule: {
      single: "single",
      marriedSeparate: "single",
      marriedJoint: "joint",
      headOfHousehold: "joint",
    },

    // Form MW507 Personal Exemptions Worksheet (page 2).
    mw507: {
      exemptionDivisor: 3200, // line f: divide line e by $3,200, drop any fraction
      age65OrBlindAmount: 1000, // line d: $1,000 per additional exemption (age 65 or over / blind)
      // Value of each personal exemption by expected federal adjusted gross income.
      exemptionValueByFederalAgi: {
        single: [
          { upTo: 100000, value: 3200 },
          { upTo: 125000, value: 1600 },
          { upTo: 150000, value: 800 },
          { upTo: null, value: 0 },
        ],
        joint: [
          { upTo: 150000, value: 3200 },
          { upTo: 175000, value: 1600 },
          { upTo: 200000, value: 800 },
          { upTo: null, value: 0 },
        ],
      },
    },

    // Local rates the Comptroller prints percentage tables for (2026 guide pp. 13-40).
    // "We have calculated 10 local income tax rates. Use the rate that equals or slightly
    // exceeds the actual local income tax rate to ensure that sufficient tax is withheld."
    publishedLocalTableRates: [0.0225, 0.024, 0.0265, 0.0275, 0.0285, 0.03, 0.0305, 0.031, 0.032, 0.033],
    // "actual": each county's own 2026 rate is added to the State rate (what the
    //   Comptroller's Central Payroll Bureau lists as "Local Income Tax Withholding Rates
    //   for 2026" and what the NFC formula uses).
    // "published-table": each rate is raised to the next printed table rate (the guide's
    //   rule for employers who use the printed tables: 3.03 -> 3.05, 2.74 -> 2.75,
    //   3.06 -> 3.10, 2.95 -> 3.00, and for the graduated counties 2.70 -> 2.75,
    //   2.94 and 2.96 -> 3.00).
    localRateBasis: "actual",

    // "Unknown Maryland County ... 3.30": employees whose county is not known "are
    // defaulted to the highest rate of local tax, which for the year 2026 will be 3.30%".
    unknownCountyRate: 0.033,
    // Nonresidents: "the Nonresident rate (7.0%) is used, which includes no local tax, but
    // does include the Special 2.25% Nonresident rate" (4.75% + 2.25%).
    nonResidentRate: 0.0225,

    baltimoreCountyId: "baltimore-county",
    baltimoreCityId: "baltimore-city",

    // 2026 local income tax rates (Withholding Tax Facts 2026; Central Payroll Bureau
    // memo of February 4, 2026, whose two-digit county codes are kept as cpbCode).
    counties: {
      allegany: {
        name: "Allegany County",
        cpbCode: "01",
        local: FLAT(0.032),
        aliases: ["Allegany", "Alleghany", "Allegheny"],
        places: ["Cumberland", "Frostburg", "LaVale", "La Vale", "Cresaptown", "Westernport", "Lonaconing", "Rawlings", "Mount Savage", "Ellerslie", "Flintstone", "Oldtown"],
      },
      "anne-arundel": {
        name: "Anne Arundel County",
        cpbCode: "02",
        // Graduated: each rate applies to the taxable net income inside its bracket.
        local: {
          kind: "marginal",
          brackets: {
            // Single, Married Filing Separately, Dependent
            single: [
              { over: 0, rate: 0.027 }, // $1 through $50,000
              { over: 50000, rate: 0.0294 }, // $50,001 through $400,000
              { over: 400000, rate: 0.032 }, // over $400,000
            ],
            // Married Filing Jointly, Head of Household, Qualifying Surviving Spouse
            joint: [
              { over: 0, rate: 0.027 }, // $1 through $75,000
              { over: 75000, rate: 0.0294 }, // $75,001 through $480,000
              { over: 480000, rate: 0.032 }, // over $480,000
            ],
          },
        },
        aliases: ["Anne Arundel", "Ann Arundel", "Arundel"],
        places: [
          "Annapolis", "Glen Burnie", "Severn", "Severna Park", "Odenton", "Pasadena", "Arnold", "Crofton",
          "Edgewater", "Millersville", "Gambrills", "Linthicum", "Linthicum Heights", "Brooklyn Park",
          "Fort Meade", "Fort George G Meade", "Crownsville", "Davidsonville", "Deale", "Shady Side", "Mayo",
          "Riva", "Harwood", "Lothian", "Galesville", "Churchton", "Tracys Landing", "Lake Shore", "Ferndale",
          "Parole", "Riviera Beach", "Cape St Claire", "Herald Harbor", "Harmans", "Gibson Island",
        ],
      },
      "baltimore-county": {
        name: "Baltimore County",
        cpbCode: "03",
        local: FLAT(0.032),
        aliases: ["Baltimore Co"],
        places: [
          "Towson", "Dundalk", "Catonsville", "Essex", "Parkville", "Pikesville", "Owings Mills", "Randallstown",
          "Woodlawn", "Middle River", "Perry Hall", "Reisterstown", "Cockeysville", "Lutherville", "Timonium",
          "Lutherville Timonium", "Rosedale", "White Marsh", "Arbutus", "Lansdowne", "Milford Mill", "Lochearn",
          "Carney", "Overlea", "Nottingham", "Halethorpe", "Windsor Mill", "Hunt Valley", "Edgemere",
          "Sparrows Point", "Gwynn Oak", "Rossville", "Bowleys Quarters", "Kingsville", "Glen Arm", "Sparks",
          "Sparks Glencoe", "Monkton", "Parkton", "Hereford", "Upperco", "Glyndon", "Brooklandville", "Ruxton",
          "Riderwood", "Mays Chapel", "Fort Howard",
        ],
      },
      "baltimore-city": {
        name: "Baltimore City",
        cpbCode: "04",
        local: FLAT(0.032),
        aliases: ["Baltimore", "City of Baltimore"],
        places: [],
      },
      calvert: {
        name: "Calvert County",
        cpbCode: "05",
        local: FLAT(0.032),
        aliases: ["Calvert"],
        places: ["Prince Frederick", "Chesapeake Beach", "North Beach", "Lusby", "Solomons", "Huntingtown", "Dunkirk", "Owings", "St. Leonard", "Port Republic", "Broomes Island", "Sunderland", "Dowell", "Chesapeake Ranch Estates"],
      },
      caroline: {
        name: "Caroline County",
        cpbCode: "06",
        local: FLAT(0.032),
        aliases: ["Caroline"],
        places: ["Denton", "Federalsburg", "Greensboro", "Ridgely", "Preston", "Goldsboro", "Marydel", "Hillsboro"],
      },
      carroll: {
        name: "Carroll County",
        cpbCode: "07",
        local: FLAT(0.0303),
        aliases: ["Carroll"],
        places: ["Westminster", "Eldersburg", "Sykesville", "Hampstead", "Taneytown", "Manchester", "Finksburg", "New Windsor", "Union Bridge", "Lineboro"],
      },
      cecil: {
        name: "Cecil County",
        cpbCode: "08",
        local: FLAT(0.0274),
        aliases: ["Cecil"],
        places: ["Elkton", "North East", "Perryville", "Rising Sun", "Chesapeake City", "Port Deposit", "Charlestown", "Cecilton", "Conowingo", "Colora", "Earleville"],
      },
      charles: {
        name: "Charles County",
        cpbCode: "09",
        local: FLAT(0.0303),
        aliases: ["Charles"],
        places: ["Waldorf", "La Plata", "St. Charles", "Indian Head", "Bryans Road", "Hughesville", "White Plains", "Bensville", "Pomfret", "Nanjemoy", "Newburg", "Port Tobacco", "Cobb Island", "Bel Alton"],
      },
      dorchester: {
        name: "Dorchester County",
        cpbCode: "10",
        local: FLAT(0.033),
        aliases: ["Dorchester"],
        places: ["Cambridge", "Hurlock", "East New Market", "Secretary", "Church Creek", "Taylors Island"],
      },
      frederick: {
        name: "Frederick County",
        cpbCode: "11",
        // Graduated: ONE rate, chosen by the taxpayer's taxable net income, applies to all
        // of the taxable net income ("for taxpayers who have a taxable net income of ...").
        local: {
          kind: "tier",
          brackets: {
            // Single, Married Filing Separately, Dependent
            single: [
              { over: 0, rate: 0.0225 }, // $1 to $25,000
              { over: 25000, rate: 0.0275 }, // $25,001 to $50,000
              { over: 50000, rate: 0.0296 }, // $50,001 to $150,000
              { over: 150000, rate: 0.032 }, // $150,001 or more
            ],
            // Married Filing Jointly, Head of Household, Qualifying Surviving Spouse
            joint: [
              { over: 0, rate: 0.0225 }, // $1 to $25,000
              { over: 25000, rate: 0.0275 }, // $25,001 to $100,000
              { over: 100000, rate: 0.0296 }, // $100,001 to $250,000
              { over: 250000, rate: 0.032 }, // $250,001 or more
            ],
          },
        },
        aliases: ["Frederick"],
        places: [
          "Urbana", "Thurmont", "Brunswick", "Walkersville", "Middletown", "Emmitsburg", "Myersville",
          "New Market", "Ballenger Creek", "Linganore", "Lake Linganore", "Ijamsville", "Adamstown", "Woodsboro",
          "Libertytown", "Point of Rocks", "Monrovia", "Braddock Heights", "Buckeystown", "Burkittsville",
          "Sabillasville", "Spring Ridge", "Fort Detrick",
        ],
      },
      garrett: {
        name: "Garrett County",
        cpbCode: "12",
        local: FLAT(0.0265),
        aliases: ["Garrett"],
        places: ["Oakland", "Mountain Lake Park", "Grantsville", "McHenry", "Friendsville", "Accident", "Deer Park", "Swanton", "Loch Lynn Heights", "Kitzmiller", "Deep Creek Lake"],
      },
      harford: {
        name: "Harford County",
        cpbCode: "13",
        local: FLAT(0.0306),
        aliases: ["Harford"],
        places: ["Bel Air", "Aberdeen", "Havre de Grace", "Edgewood", "Joppatowne", "Joppa", "Abingdon", "Fallston", "Forest Hill", "Jarrettsville", "Aberdeen Proving Ground", "Churchville", "Darlington", "Whiteford", "Pylesville", "Belcamp", "Perryman", "Bel Air North", "Bel Air South"],
      },
      howard: {
        name: "Howard County",
        cpbCode: "14",
        local: FLAT(0.032),
        aliases: ["Howard"],
        places: ["Columbia", "Ellicott City", "Elkridge", "North Laurel", "Savage", "Fulton", "Clarksville", "Glenwood", "Glenelg", "West Friendship", "Scaggsville", "Ilchester", "Cooksville", "Maple Lawn"],
      },
      kent: {
        name: "Kent County",
        cpbCode: "15",
        local: FLAT(0.033),
        aliases: ["Kent"],
        places: ["Chestertown", "Rock Hall", "Galena", "Betterton", "Kennedyville", "Worton", "Still Pond"],
      },
      montgomery: {
        name: "Montgomery County",
        cpbCode: "16",
        local: FLAT(0.032),
        aliases: ["Montgomery"],
        places: [
          "Rockville", "Gaithersburg", "Germantown", "Silver Spring", "Bethesda", "Wheaton", "Aspen Hill",
          "Potomac", "North Bethesda", "Olney", "Montgomery Village", "Takoma Park", "Chevy Chase", "Clarksburg",
          "Damascus", "Burtonsville", "Kensington", "Poolesville", "North Potomac", "Colesville", "White Oak",
          "Fairland", "Glenmont", "Redland", "Travilah", "Derwood", "Boyds", "Darnestown", "Sandy Spring",
          "Ashton", "Brookeville", "Laytonsville", "Barnesville", "Dickerson", "Cabin John", "Glen Echo",
          "Garrett Park", "Washington Grove", "Spencerville", "Cloverly", "Four Corners", "Forest Glen",
          "Leisure World", "Kemp Mill", "North Kensington", "South Kensington", "Friendship Heights", "Layhill",
          "Norbeck", "Beallsville",
        ],
      },
      "prince-georges": {
        name: "Prince George's County",
        cpbCode: "17",
        local: FLAT(0.032),
        aliases: ["Prince George's", "Prince Georges", "Prince George", "PG"],
        places: [
          "Bowie", "College Park", "Laurel", "Greenbelt", "Hyattsville", "Upper Marlboro", "Marlboro", "Clinton",
          "Fort Washington", "Oxon Hill", "Landover", "Landover Hills", "Largo", "Suitland", "Temple Hills",
          "Capitol Heights", "District Heights", "Lanham", "Beltsville", "Riverdale", "Riverdale Park",
          "New Carrollton", "Glenarden", "Bladensburg", "Mount Rainier", "Cheverly", "Camp Springs", "Accokeek",
          "Brandywine", "Seat Pleasant", "Mitchellville", "Chillum", "Langley Park", "Adelphi", "Seabrook",
          "Glenn Dale", "Forestville", "Kettering", "Lake Arbor", "Hillcrest Heights", "Marlow Heights",
          "Joint Base Andrews", "Andrews AFB", "Andrews Air Force Base", "University Park", "Berwyn Heights",
          "Brentwood", "Colmar Manor", "Cottage City", "Edmonston", "Fairmount Heights", "Forest Heights",
          "Morningside", "North Brentwood", "Walker Mill", "Coral Hills", "Silver Hill", "Rosaryville", "Marlton",
          "Aquasco", "Cheltenham", "Springdale", "Woodmore", "South Laurel", "West Laurel", "National Harbor",
          "Glassmanor", "East Riverdale", "Lanham Seabrook", "Westphalia",
        ],
      },
      "queen-annes": {
        name: "Queen Anne's County",
        cpbCode: "18",
        local: FLAT(0.032),
        aliases: ["Queen Anne's", "Queen Annes", "Queen Anne"],
        places: ["Stevensville", "Centreville", "Chester", "Grasonville", "Queenstown", "Kent Island", "Kent Narrows", "Sudlersville", "Church Hill", "Barclay", "Crumpton", "Romancoke"],
      },
      "st-marys": {
        name: "St. Mary's County",
        cpbCode: "19",
        local: FLAT(0.032),
        aliases: ["St. Mary's", "St Marys", "Saint Mary's", "Saint Marys", "St Mary"],
        places: ["Lexington Park", "California", "Leonardtown", "Great Mills", "Hollywood", "Mechanicsville", "Callaway", "Patuxent River", "Piney Point", "Tall Timbers", "Valley Lee", "Loveville", "Chaptico", "Bushwood", "Dameron", "Park Hall", "St. Inigoes", "Wildewood"],
      },
      somerset: {
        name: "Somerset County",
        cpbCode: "20",
        local: FLAT(0.032),
        aliases: ["Somerset"],
        places: ["Princess Anne", "Crisfield", "Deal Island", "Marion Station", "Westover", "Smith Island", "Ewell", "Tylerton"],
      },
      talbot: {
        name: "Talbot County",
        cpbCode: "21",
        local: FLAT(0.024),
        aliases: ["Talbot"],
        places: ["Easton", "St. Michaels", "Oxford", "Trappe", "Tilghman", "Tilghman Island", "Cordova", "Royal Oak", "Bozman", "Neavitt", "Wittman", "Claiborne"],
      },
      washington: {
        name: "Washington County",
        cpbCode: "22",
        local: FLAT(0.0295),
        aliases: ["Washington"],
        places: ["Hagerstown", "Williamsport", "Boonsboro", "Smithsburg", "Hancock", "Halfway", "Maugansville", "Funkstown", "Keedysville", "Sharpsburg", "Clear Spring", "Big Pool", "Cascade", "Rohrersville", "Fairplay", "Robinwood", "Leitersburg", "Cavetown"],
      },
      wicomico: {
        name: "Wicomico County",
        cpbCode: "23",
        local: FLAT(0.032),
        aliases: ["Wicomico"],
        places: ["Salisbury", "Fruitland", "Delmar", "Hebron", "Pittsville", "Willards", "Mardela Springs", "Sharptown", "Parsonsburg", "Bivalve", "Tyaskin"],
      },
      worcester: {
        name: "Worcester County",
        cpbCode: "24",
        local: FLAT(0.0225),
        aliases: ["Worcester"],
        places: ["Ocean City", "Ocean Pines", "Berlin", "Snow Hill", "Pocomoke City", "Pocomoke", "West Ocean City", "Bishopville", "Girdletree", "Whaleyville", "Showell"],
      },
    },
  },
};
