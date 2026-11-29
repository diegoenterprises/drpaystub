# Data contracts: state payroll taxes and local taxes

These two data sets are consumed by a generic calculator. They are **data only**
(plain CommonJS modules exporting frozen-able objects): no functions, no dependencies.
Every number must come from an official publication fetched and read in this session
(state agency rate notice, statute, ordinance, or the taxing body's own rate table).
Never fill a number from memory. Rates are decimal fractions (`0.013` = 1.3 %),
money is dollars. Dates are `YYYY-MM-DD` and refer to the wage **payment** date.

## A. Employee-paid state payroll taxes

File: `services/tax-engine/state-payroll/rules.js`

```js
"use strict";
module.exports = {
  retrievedOn: "2026-11-29",
  taxes: [
    {
      code: "CA-SDI",                 // unique, STATE-ABBREV
      stateCode: "CA",
      label: "CA SDI",                // short pay-stub label an employee would recognise
      name: "California State Disability Insurance",
      appliesBy: "work-state",        // which state's wages the tax follows
      // One entry per effective period, ascending, no gaps for the periods you cover.
      versions: [
        {
          effectiveFrom: "2026-01-01",
          effectiveTo: "2026-12-31",  // null if open-ended / next rate not yet announced
          status: "official",         // official = announced by the agency for this period
          employeeRate: 0.013,        // share actually deducted from the employee
          annualWageBase: null,       // dollars of wages subject per calendar year, or null (no limit)
          maxAnnualEmployeeAmount: null,   // dollars, when the agency states a dollar maximum
          maxWeeklyEmployeeAmount: null,   // dollars per week cap (e.g. NY SDI, HI TDI), else null
          minAnnualWagesBeforeTax: null,   // dollars exempt threshold, else null
          wageBaseKind: "state",      // "state" | "social-security" (follows the federal SS wage base) | "none"
          rounding: "cent-half-up",
          notes: "…anything a calculator must know (e.g. employer may pay employee share)…",
          sources: [ { title: "…", publisher: "…", url: "https://…", retrievedOn: "2026-11-29" } ],
        },
      ],
    },
  ],
};
```

Scope: every state-mandated contribution that is normally **withheld from a private-sector
employee's pay**: disability / temporary disability insurance, paid family and medical leave,
employee unemployment or workforce contributions, long-term-care programmes, statewide employee
transit taxes, child-care contribution employee shares. Exclude employer-only taxes and taxes that
need facts the wizard does not have (risk class, hours for salaried staff) but list each exclusion
in the notes. Where the law lets the employer choose the split, record the **maximum share the
employer may deduct from the employee** and say so in `notes`.

Cover wages paid 2026-01-01 through 2026-12-31, and 2027 wherever the agency has officially
announced the 2027 rate / wage base (`status: "official"`). Do not invent 2027 values: leave the
2026 version's `effectiveTo` as `"2026-12-31"` and simply omit a 2027 version that is not announced;
list those in the notes as "2027 not yet announced as of <date>".

Tests: `tests/state-payroll-rules.test.js` (`node:test`) asserting the structure (unique codes,
ascending non-overlapping versions, https sources) and at least one official numeric anchor per tax
taken from the agency's own notice (for example the stated maximum annual contribution).

## B. Local income / wage / occupational taxes

File: `services/tax-engine/local/rules.js`

```js
"use strict";
module.exports = {
  retrievedOn: "2026-11-29",
  jurisdictions: [
    {
      code: "PA-PHILADELPHIA",
      stateCode: "PA",
      name: "Philadelphia",
      label: "Philadelphia Wage Tax",          // pay-stub label
      matchNames: ["philadelphia", "phila"],   // lower-case names a user might type as the city
      kind: "percent",                         // "percent" | "flat-per-month" | "flat-per-week" | "flat-per-year"
      versions: [
        {
          effectiveFrom: "2025-07-01",
          effectiveTo: "2026-06-30",           // null when open-ended
          status: "official",
          residentRate: 0.0374,                // on wages of residents (wherever they work, if that is the rule)
          nonResidentRate: 0.0343,             // on wages earned in the jurisdiction by non-residents
          flatAmount: null,                    // dollars per month/week/year for flat kinds (employee share)
          flatMinMonthlyWages: null,           // dollars of monthly wages below which the flat tax does not apply
          annualWageCap: null,
          sources: [ { title: "…", publisher: "…", url: "https://…", retrievedOn: "2026-11-29" } ],
        },
      ],
      // How an employer applies it. Use exactly one of these rule ids and explain in notes:
      //  "work-location-only"            tax follows where the work is done; same rate for everyone working there
      //  "resident-and-nonresident"      residents taxed at residentRate wherever they work; non-residents working
      //                                  in the jurisdiction taxed at nonResidentRate
      //  "pa-act32-higher-of"            Pennsylvania earned income tax: withhold the higher of the employee's
      //                                  resident rate and the work location's non-resident rate
      //  "resident-only"                 only residents are taxed
      withholdingRule: "resident-and-nonresident",
      residentCreditForWorkCityTax: null,      // decimal cap of credit a resident gets for tax paid to the work city, or null
      notes: "…",
    },
  ],
};
```

Do **not** include: New York City and Yonkers (handled inside the New York state module),
Maryland counties (inside the Maryland module), Indiana counties (inside the Indiana module),
school-district income taxes, or employer-only payroll taxes. Record what you excluded in the notes.

Because many local rates change on dates other than January 1 (Philadelphia: July 1), give dated
versions covering wages paid from 2026-01-01 onward, plus any officially adopted future rate.

Tests: `tests/local-tax-rules.test.js` asserting structure plus official numeric anchors.
