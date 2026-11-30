"use strict";

// Form W-2 for tax year 2026: what may be entered and the limits checked
// before a form is produced.
//
// Sources (read 2026-11-30):
//  - IRS, 2026 General Instructions for Forms W-2 and W-3 (iw2w3.pdf, final,
//    released January 2026): box 12 codes including the new TA, TP and TT;
//    box 14a "Other"; box 14b "Treasury Tipped Occupation Code(s)" ("Enter up
//    to two code(s)"; "If any tips were received in a nonqualifying occupation,
//    then '000' must be input as one of the occupation code(s)"); box 9 left
//    blank (reduced in size to make room for box 14a).
//  - IRS, "Occupations that customarily and regularly received tips on or
//    before Dec. 31, 2024" (IRS.gov/TippedOccupations): the 71 Treasury Tipped
//    Occupation Codes below.
//  - The 2026 Form W-2 (templates/fw2.pdf, titled "2026 Form W-2").
//  - Social Security wage base and rates: SSA, 2026 ($184,500).

const TAX_YEAR = 2026;

const SOCIAL_SECURITY = Object.freeze({
  wageBase: 184500,
  employeeRate: 0.062,
  maxEmployeeTax: 11439, // 184,500 x 6.2%
});

const MEDICARE = Object.freeze({
  employeeRate: 0.0145,
  additionalRate: 0.009,
  additionalThreshold: 200000,
});

// Box 12 codes valid on the 2026 Form W-2 (code CC is no longer used).
const BOX12_CODES = Object.freeze({
  A: "Uncollected social security or RRTA tax on tips",
  B: "Uncollected Medicare tax on tips",
  C: "Taxable cost of group-term life insurance over $50,000",
  D: "Elective deferrals to a section 401(k) plan",
  E: "Elective deferrals under a section 403(b) salary reduction agreement",
  F: "Elective deferrals under a section 408(k)(6) salary reduction SEP",
  G: "Elective deferrals and employer contributions to a section 457(b) plan",
  H: "Elective deferrals to a section 501(c)(18)(D) plan",
  J: "Nontaxable sick pay",
  K: "20% excise tax on excess golden parachute payments",
  L: "Substantiated employee business expense reimbursements",
  M: "Uncollected social security or RRTA tax on group-term life insurance over $50,000",
  N: "Uncollected Medicare tax on group-term life insurance over $50,000",
  P: "Excludable moving expense reimbursements (armed forces and intelligence community)",
  Q: "Nontaxable combat pay",
  R: "Employer contributions to an Archer MSA",
  S: "Employee salary reduction contributions under a section 408(p) SIMPLE plan",
  T: "Adoption benefits",
  V: "Income from exercise of nonstatutory stock options",
  W: "Employer contributions to a health savings account",
  Y: "Deferrals under a section 409A nonqualified deferred compensation plan",
  Z: "Income under a nonqualified deferred compensation plan that fails section 409A",
  AA: "Designated Roth contributions under a section 401(k) plan",
  BB: "Designated Roth contributions under a section 403(b) plan",
  DD: "Cost of employer-sponsored health coverage",
  EE: "Designated Roth contributions under a governmental section 457(b) plan",
  FF: "Permitted benefits under a qualified small employer health reimbursement arrangement",
  GG: "Income from qualified equity grants under section 83(i)",
  HH: "Aggregate deferrals under section 83(i) elections as of the close of the calendar year",
  II: "Medicaid waiver payments excluded from gross income",
  TA: "Employer contributions to a Trump account (section 128 program)",
  TP: "Total cash tips reported to the employer",
  TT: "Total qualified overtime compensation",
});

// Treasury Tipped Occupation Codes (IRS.gov/TippedOccupations), plus "000"
// for tips received in an occupation that does not qualify.
const TIPPED_OCCUPATION_CODES = Object.freeze({
  "000": "Nonqualifying occupation",
  101: "Bartenders", 102: "Wait staff", 103: "Food or beverage servers, non-restaurant",
  104: "Dining room and cafeteria attendants and bartender helpers", 105: "Chefs and cooks",
  106: "Food preparation workers", 107: "Fast food and counter workers", 108: "Dishwashers",
  109: "Host staff, restaurant, lounge, and coffee shop", 110: "Bakers",
  201: "Gambling dealers", 202: "Gambling change persons and booth cashiers", 203: "Gambling cage workers",
  204: "Gambling and sports book writers and runners", 205: "Dancers", 206: "Musicians and singers",
  207: "Disc jockeys, except radio", 208: "Entertainers and performers", 209: "Digital content creators",
  210: "Ushers, lobby attendants, and ticket takers", 211: "Locker room, coatroom, and dressing room attendants",
  301: "Baggage porters and bellhops", 302: "Concierges", 303: "Hotel, motel, and resort desk clerks",
  304: "Maids and housekeeping cleaners",
  401: "Home maintenance and repair workers", 402: "Home landscaping and groundskeeping workers",
  403: "Home electricians", 404: "Home plumbers", 405: "Home heating and air conditioning mechanics and installers",
  406: "Home appliance installers and repairers", 407: "Home cleaning service workers", 408: "Locksmiths",
  409: "Roadside assistance workers",
  501: "Personal care and service workers", 502: "Private event planners", 503: "Private event and portrait photographers",
  504: "Private event videographers", 505: "Event officiants", 506: "Pet and show animal caretakers", 507: "Tutors",
  508: "Nannies and babysitters", 509: "Visual artists", 510: "Floral designers",
  601: "Skincare specialists", 602: "Massage therapists", 603: "Barbers, hairdressers, hairstylists, and cosmetologists",
  604: "Shampooers", 605: "Manicurists and pedicurists", 606: "Eyebrow and eyelash technicians", 607: "Makeup artists",
  608: "Exercise trainers and group fitness instructors", 609: "Tattoo artists and piercers", 610: "Tailors",
  611: "Shoe and leather workers and repairers",
  701: "Golf caddies", 702: "Self-enrichment teachers", 703: "Recreational and tour pilots", 704: "Tour guides",
  705: "Travel guides", 706: "Sports and recreation instructors",
  801: "Parking and valet attendants", 802: "Taxi and rideshare drivers and chauffeurs", 803: "Shuttle drivers",
  804: "Goods delivery people", 805: "Personal vehicle and equipment cleaners", 806: "Private and charter bus drivers",
  807: "Water taxi operators and charter boat workers", 808: "Rickshaw, pedicab, and carriage drivers",
  809: "Home movers", 810: "Gas pump attendants",
});

const STATE_ABBREVIATIONS = Object.freeze([
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "DC", "FL", "GA", "HI", "ID", "IL", "IN", "IA", "KS", "KY",
  "LA", "ME", "MD", "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ", "NM", "NY", "NC", "ND", "OH",
  "OK", "OR", "PA", "RI", "SC", "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
  "AS", "GU", "MP", "PR", "VI",
]);

module.exports = {
  TAX_YEAR,
  SOCIAL_SECURITY,
  MEDICARE,
  BOX12_CODES,
  TIPPED_OCCUPATION_CODES,
  STATE_ABBREVIATIONS,
};
