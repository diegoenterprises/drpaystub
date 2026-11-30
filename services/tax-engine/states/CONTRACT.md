# State withholding module contract

This repository is the DrPaystub / Saurellius paystub generator (Node.js, CommonJS,
no new npm dependencies allowed). The paystub wizard collects only these facts about
an employee: state, marital status (single / married filing jointly / married filing
separately / head of household), number of dependents, and a count of "age 65+ / blind"
exemptions. Each state module turns those facts plus the period wages into the state
income tax to withhold, using the state's **official employer withholding formula**
(percentage / annualized / computer method) for the period in question.

Every number in a rule pack must come from an official publication that you actually
fetched and read in this session (state revenue department employer withholding guide,
withholding tables, formula bulletin, or statute). Never fill a number from memory.
If you cannot obtain the official 2026 source for a state, do not guess: write the
notes file explaining exactly what you tried, and report the state as BLOCKED.

## Files to produce for state `XX` (USPS code, e.g. `CA`)

| Path | Purpose |
|------|---------|
| `services/tax-engine/states/XX/formula.js` | The computation. Year-independent wherever possible. |
| `services/tax-engine/states/XX/2026.js` | Rule pack(s): every number for wages paid in 2026. |
| `services/tax-engine/states/XX/2027.js` | ONLY if the state has officially published 2027 withholding tables/formula (or a statute fixes every 2027 number). Never extrapolate. |
| `tests/states/XX.test.js` | `node:test` tests built from official examples / official tables. |
| `docs/certification/states/XX.md` | Notes: sources, page references, defaults chosen, open questions, 2027 status. |

Do not edit any other file. Do not run `git` commands. Other agents are writing sibling
state folders at the same time.

## formula.js

```js
"use strict";
const { D, Dec, annualize, deannualize, normalizeInput, result,
        taxFromExcessTable, taxFromMarginalBrackets, localityKey } = require("../_lib");

/** Certificate values assumed when the wizard supplies only the three facts. */
function defaultCertificate(params, { filingStatus, dependents, age65OrBlindCount }) {
  return { /* e.g. stateFilingStatus: "S", allowances: 1 + dependents */ };
}

/** @returns {{withholdingCents:number, localComponents:Array, assumptions:string[], detail:object}} */
function compute(params, rawInput) {
  const input = normalizeInput(rawInput);
  const cert = { ...defaultCertificate(params, input), ...(input.certificate || {}) };
  // ... official formula, using Dec for every money/rate operation ...
  return result(perPeriodTaxDec, { /* intermediate values as strings */ }, {
    assumptions: [/* plain-English statements of any default you applied */],
    localComponents: [/* see below; usually [] */],
  });
}

module.exports = { compute, defaultCertificate };
```

### Input (already validated by `normalizeInput`)

| Field | Meaning |
|-------|---------|
| `periodWagesCents` | Integer cents of wages subject to state income tax withholding this pay period (gross regular + supplemental pay, aggregate method). |
| `payPeriodsPerYear` | One of `1, 2, 4, 12, 24, 26, 52, 260` (annual, semiannual, quarterly, monthly, semimonthly, biweekly, weekly, daily). Support all eight: annualize with this number unless the state prescribes otherwise. |
| `filingStatus` | `"single"`, `"marriedJoint"`, `"marriedSeparate"`, `"headOfHousehold"`. |
| `dependents` | Integer >= 0. |
| `age65OrBlindCount` | Integer >= 0: number of age-65-or-over / blind exemptions claimed. |
| `federalWithholdingCents` | This period's federal income tax withholding (only for states whose formula deducts it). |
| `ytdWagesCents` | Prior year-to-date wages (only if the formula needs it). |
| `residentLocality`, `workLocality` | Free-text city/county typed by the user (employee home city, employer city). May be empty. Use `localityKey()` to match. |
| `certificate` | Optional explicit state-certificate values that override `defaultCertificate` (same keys you define there, e.g. `allowances`, `additionalWithholdingCents`, `exempt`). |

### Output

Use `result(withholdingDecOrCents, detail, { assumptions, localComponents })`.

* `withholdingCents`: the state income tax to withhold for the period, integer cents, never negative.
  Follow the state's own rounding instruction (many say whole dollars; some say cents). If the guide is
  silent, round the final per-period amount to the nearest cent, half up.
* `localComponents`: only for local income taxes that the **state revenue agency itself** administers
  through the same withholding system and that appear as a separate line on a pay stub
  (examples: Indiana county tax, New York City resident tax, Yonkers). Each item:
  `{ code: "IN-COUNTY", label: "Marion County Tax", withholdingCents: 1234 }`.
  Taxes merged into the state figure by the official formula (example: Maryland county tax) stay
  inside `withholdingCents`; say so in `assumptions`.
* `detail`: intermediate values (annual wages, deductions, taxable income, annual tax …) as strings,
  so a reviewer can reproduce the arithmetic.

### How wizard facts map to a state certificate (default policy)

Apply this unless the state's form makes it impossible, and state what you did in `assumptions`:

* Filing status follows the wizard value. Where the state certificate has fewer statuses, use the
  state's own mapping (for example married-filing-separately usually uses the single schedule).
* `marriedJoint` is treated like the federal default (Form W-4 Step 2 unchecked): one job in the
  household, so the employee claims the allowances/exemptions for self **and** spouse where the state
  form grants one for a spouse.
* Personal allowances/exemptions: 1 for self (+1 spouse for `marriedJoint` as above), plus one per
  dependent where the state certificate counts dependents, plus the state's additional
  allowance/exemption per `age65OrBlindCount` where the certificate has one. Use the state's dollar
  values for each kind (they often differ).
* Head of household: use the state's head-of-household treatment if it has one; otherwise the
  state's instruction for unmarried heads of household.
* No additional withholding, not exempt, resident employee working in the state.
* If the state's certificate takes dollar amounts instead of allowances (like the federal W-4),
  use the state's standard/default amounts for the filing status.

## 2026.js (rule pack)

```js
"use strict";
module.exports = {
  stateCode: "XX",
  stateName: "EXAMPLE",              // upper-case name, exactly as listed at the end of this file
  taxYear: 2026,
  effectiveFrom: "2026-01-01",       // first PAYMENT date these numbers apply to
  status: "official",
  hasWageIncomeTax: true,
  sources: [
    { title: "…", publisher: "… Department of Revenue", url: "https://…", revision: "Rev. 12/2025",
      retrievedOn: "2026-11-29", pages: "pp. 12-15" },
  ],
  params: { /* every table, rate, deduction and allowance the formula uses, in dollars / decimal rates */ },
};
```

* If the state changed its withholding tables during 2026 (for example on July 1), export an **array**
  of packs, one per effective date, each complete.
* Rates are decimal fractions (`0.0495`), money is dollars (`2850`), never pre-rounded beyond the source.
* If the most recent official withholding guidance is older than 2026 but still in force (the state
  did not reissue it), that is fine: keep `taxYear: 2026`, cite the in-force publication and its
  revision date, and say so in the notes.

## Arithmetic rules

* Use `Dec` (`require("../_lib")`) for every money or rate operation: `D(x).plus(y).times(rate)`,
  `.minus`, `.div`, `.round(places, mode)`, `.roundToDollar()`, `.floorZero()`, `Dec.max`, `Dec.min`,
  comparisons `.gt/.gte/.lt/.lte/.eq`. Modes: `"half-up"` (default), `"down"`, `"up"`, `"half-even"`.
  Never use `Math.round`, `toFixed`, or `*`/`/` on money.
* `annualize(periodWagesCents, payPeriodsPerYear)` returns annual wages as Dec dollars;
  `deannualize(annualTax, payPeriodsPerYear)` returns the unrounded per-period amount.
* `taxFromExcessTable(amount, [{ over, base, rate }, …])` for "of excess over" tables;
  `taxFromMarginalBrackets(amount, [{ upTo, rate }, …, { upTo: null, rate }])` for plain brackets.
* The function must be pure and must never throw for valid input (zero wages return zero).

## Tests (`tests/states/XX.test.js`)

```js
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { compute } = require("../../services/tax-engine/states/XX/formula");
const pack = require("../../services/tax-engine/states/XX/2026");

test("XX 2026: official example 1 (guide p. 14)", () => {
  const out = compute(pack.params, { periodWagesCents: 180000, payPeriodsPerYear: 26,
    filingStatus: "single", dependents: 0, age65OrBlindCount: 0,
    certificate: { allowances: 1 } });
  assert.equal(out.withholdingCents, 6234);
});
```

* Minimum 8 assertions per state, taken from **official worked examples** in the guide and/or
  spot values from the state's **official wage-bracket tables** (name the table, page and row in the
  test title; where a bracket table is only accurate to a tolerance, assert within that tolerance and
  say why). Cover every filing status the state distinguishes, low / middle / high wages, and at
  least two pay frequencies. Pass `certificate` explicitly when reproducing an official example.
* Add at least 3 tests that use only the wizard facts (no `certificate`) to pin the default mapping.
* Run `node --test tests/states/XX.test.js` and `node scripts/check-state-module.js XX`; both must pass.

## Notes (`docs/certification/states/XX.md`)

Include: every source (title, URL, revision date, pages), the formula in plain steps, the default
certificate mapping and why, anything you could not verify, mid-year changes, and a section
`## 2027 status` stating — with citations — whether 2027 withholding guidance is published, which
rate/threshold changes are enacted for 2027, and when the state normally publishes new tables.

## Research tools and rules

* Use WebSearch and WebFetch (and the Read tool for saved PDFs). Do not use curl/wget or any other
  HTTP client for web content. If a site blocks fetching, look for the same official document on
  another official host; if none is reachable, report BLOCKED for that state.
* A second official source for cross-checking formulas is the USDA National Finance Center
  state tax formula bulletins (nfc.usda.gov, "Tax Formulas"). Use them to cross-check, not as the
  only source, and note any disagreement.
* Today's date is 2026-11-29. Wages paid in 2026 use the guidance in force on the payment date.

## Final message back to the coordinator

Keep it under 120 words per state: status (DONE / BLOCKED), source used (title + revision date),
number of tests and that both commands pass, 2027 status in one line, and any caveat a reviewer
must know. Do not paste code or tables.

## State names (use exactly these for `stateName`)

ALABAMA, ALASKA, ARIZONA, ARKANSAS, CALIFORNIA, COLORADO, CONNECTICUT, DELAWARE, FLORIDA, GEORGIA,
HAWAII, IDAHO, ILLINOIS, INDIANA, IOWA, KANSAS, KENTUCKY, LOUISIANA, MAINE, MARYLAND, MASSACHUSETTS,
MICHIGAN, MINNESOTA, MISSISSIPPI, MISSOURI, MONTANA, NEBRASKA, NEVADA, NEW HAMPSHIRE, NEW JERSEY,
NEW MEXICO, NEW YORK, NORTH CAROLINA, NORTH DAKOTA, OHIO, OKLAHOMA, OREGON, PENNSYLVANIA,
RHODE ISLAND, SOUTH CAROLINA, SOUTH DAKOTA, TENNESSEE, TEXAS, UTAH, VERMONT, VIRGINIA, WASHINGTON,
WASHINGTON DC, WEST VIRGINIA, WISCONSIN, WYOMING
