# Indiana (IN) — state and county income tax withholding, wages paid in 2026 and 2027

Status: **DONE** for 2026 (two packs: January 1 and October 1). A 2027 pack exists with status `carried-forward`: the 2027 state rate is enacted and official, the 2027 county table is not yet published.
Prepared 2026-11-29. Files: `services/tax-engine/states/IN/formula.js`, `services/tax-engine/states/IN/2026.js`, `services/tax-engine/states/IN/2027.js`, `tests/states/IN.test.js`.

## Sources

| # | Document | Publisher | Revision | Used for | URL |
|---|----------|-----------|----------|----------|-----|
| 1 | Departmental Notice #1, How to Compute Withholding for State and County Income Tax, "Effective Oct. 1, 2026" (5 pages) | Indiana Department of Revenue | R47 / 10-26 | State rate, exemption amounts, deduction-constant Tables A-C, worked example, county rate table, county-of-residence rule | https://www.in.gov/dor/files/reference/dn01.pdf (the older address https://www.in.gov/dor/files/dn01.pdf serves the same revision) |
| 2 | Departmental Notices index | Indiana Department of Revenue | page read 2026-11-29 | Notice #1 listed with publication 09/26, effective 10/26; no later edition | https://www.in.gov/dor/legal-resources/tax-library/departmental-notices/ |
| 3 | Income tax rates | Indiana Department of Revenue | page read 2026-11-29 | "The Indiana Individual adjusted gross income tax rate for 2026 is 2.95%"; "will adjust in 2027 to 2.90%"; county rates "may be adjusted in January and October" | https://www.in.gov/dor/resources/tax-rates-and-reports/rates-fees-and-penalties/ |
| 4 | 2025 Indiana County Income Tax Rates and County Codes | Indiana Department of Revenue | R24 / 9-25 | Boone County .017 before the October 2026 change; independent check of the other 85 unchanged rates | https://www.in.gov/dor/files/2025-county-tax-rates-and-codes.pdf |
| 5 | Form WH-4 (State Form 48845), Employee's Withholding Exemption and County Status Certificate | Indiana Department of Revenue | R10 / 8-23 | Certificate lines 1-10 (default mapping) | https://forms.in.gov/Download.aspx?id=2702 |
| 6 | 2026 Legislative Synopsis | Indiana Department of Revenue | last revised April 2026 | No 2026 act changes the individual rate or exemption amounts; local income tax restructuring takes effect 2028 or later | https://www.in.gov/dor/files/legislative-synopsis-2026.pdf |
| 7 | Indiana Code 6-3-2-1, as amended by P.L.80-2025, SEC.1 (reproductions; the official site iga.in.gov needs JavaScript and could not be read) | FindLaw ("Current as of January 01, 2026"); Counsel Stack | 2026 code | (b)(7): 2026, 2.95%; (b)(8): 2027 through 2029, 2.9%; conditional reductions from 2030 | https://codes.findlaw.com/in/title-6-taxation/in-code-sect-6-3-2-1/ and https://law.counselstack.com/statute/in/6-3-2-1 |
| 8 | Indiana State Income Tax Withholding, NFC-26-1774379018; Indiana Counties (Local) Income Tax Withholding, NFC-26-1775234392 | USDA National Finance Center | April 6 and April 8, 2026 | Cross-check only | https://help.nfc.usda.gov/bulletins/2026/1774379018.htm and https://help.nfc.usda.gov/bulletins/2026/1775234392.htm |
| 9 | "Six Indiana Counties, State Have Tax Rate Changes in 2026" (Dec. 12, 2025); "One Indiana County Has Tax Rate Change Effective October 1" (Sept. 30, 2026) | PayrollOrg (secondary) | | Which counties changed on Jan. 1 and Oct. 1, 2026 | https://payroll.org/news-resources/news/news-detail/2025/12/12/six-indiana-counties-state-have-tax-rate-changes-in-2026 and https://payroll.org/news-resources/news/news-detail/2026/09/30/one-indiana-county-has-tax-rate-change-effective-october-1 |

## What Departmental Notice #1 says (R47 / 10-26)

Page references as reported by the reader tool: county-of-residence rule p. 1; state rate and Tables A-C p. 2; worked example p. 3; county rate table p. 5.

* "For 2026, the state adjusted gross income tax rate for individuals is 2.95%."
* "The rates in this notice are effective for withholding purposes for periods beginning on or after Oct. 1, 2026."
* Exemptions claimed on Form WH-4 and their annual amounts: personal exemptions, line 5, **$1,000** each (Table A); additional dependent exemptions, line 6, **$1,500** each (Table B); first-time additional dependent exemptions, line 7, **$1,500** each (Table B); adopted dependent exemptions, line 8, **$3,000** each (Table C).
* "These tables divide the dollar amount of the exemption/dependent exemption by the number of pay periods." The result is the "deduction constant" to deduct each pay period. Tables cover Daily, Weekly, Bi-Weekly, Semi-Monthly and Monthly.
* Worked example: weekly $800; 5 personal, 3 additional dependent, 1 first-time, 2 adopted; county rate .01. Constants $96.15 + $86.54 + $28.85 + $115.38 = $326.92. Taxable income $473.08. State tax $473.08 x .0295 = **$13.96**. County tax $473.08 x .01 = **$4.73**.
* "For one-time or non-periodic payments, such as a bonus check, withholding should be computed without exemptions."
* County: "Withholding agents should withhold county tax based on the employee's Indiana county of residence as of Jan. 1". If the employee lives outside Indiana on January 1 but has the principal place of work or business in an Indiana county on that date, "the withholding agent should withhold for the Indiana county of the principal place of work or business."
* County table heading: "Indiana County Tax Rates: Effective Oct. 1, 2026". Footnote: "A county with an asterisk (*) has changed its rate since Departmental Notice #1 was issued on Jan. 1, 2026." Only Boone (0.0171*) carries an asterisk. One rate per county (no separate nonresident rate).
* No rounding instruction. No rule for more exemptions than the tables list (6 personal, 5 of each other kind).

## How the module computes

1. Deduction constant for each kind of exemption = annual amount x number claimed / pay periods, **rounded to the cent** (this reproduces all 80 printed table cells; for counts beyond the printed rows the same division is used).
2. The four constants are added (each kind looked up separately, as in the example: 3 additional dependents $86.54 plus 1 first-time dependent $28.85, not 4 x Table B).
3. Taxable income = wages for the period minus the total constant, not below zero.
4. State tax = taxable income x state rate, to the cent. Returned in `withholdingCents` (plus Form WH-4 line 9, if any).
5. County tax = taxable income x the county's rate, to the cent. Returned as `localComponents: [{ code: "IN-COUNTY", label: "<County> County Tax", withholdingCents }]` (plus line 10, if any).

Decisions and the evidence for them:

* **Rounding to the cent, half up**, for constants and for each tax: the tables print cents ($1,000 x 4 / 26 = 153.846 printed 153.85) and the example prints $13.96 (13.9559) and $4.73 (4.7308).
* **Daily pay period divides by 365**: Table A's Daily column is $2.74 for one exemption ($1,000 / 365), $16.44 for six. The contract's `payPeriodsPerYear: 260` is mapped to `dailyPayPeriodsPerYear: 365`.
* Annual, semiannual and quarterly periods (not in the tables) divide by 1, 2 and 4.

## County tax: which county, and how free text is matched

* Resident employee (the default): county of residence, read from `certificate.county` if given, otherwise from `residentLocality`.
* `certificate: { outOfStateResident: true }`: the Indiana county of principal employment, read from `certificate.countyOfPrincipalEmployment`, otherwise from `workLocality`.
* Indiana fixes the county as of January 1 of the year. The wizard has no January 1 address, so the locality given is taken to be the January 1 county (stated in `assumptions`).
* Matching (`resolveCounty`), in order: a trailing ZIP code, ", IN" or "Indiana" is ignored, and a trailing other state ("Marion, Ohio", "Chicago, IL") means no match; a two-digit county code ("49"); any part that says "County" or ends in "Co." is matched to county names only; otherwise the text is looked up in a city map; otherwise it is read as a bare county name ("Vanderburgh").
* City map: 173 names of Indiana cities and towns, including every county seat, each mapped to the county holding most of the municipality. This is general geography entered from knowledge, not read from an official list in this session, and it is best effort. It decides only which county row is used; the rate always comes from the official table.
* **Ambiguous names.** Several cities share a name with a different county. Because the wizard field is the home city, a bare name is read as the city: "Marion" is the city in Grant County (2.75%), not Marion County (2.02%); likewise Franklin (Johnson), Lawrence (Marion), Madison (Jefferson), Jasper (Dubois), Washington (Daviess), Decatur (Adams), Clinton (Vermillion), Knox (Starke), Spencer (Owen). Writing "Marion County" selects the county. The interpretation used is always written into `assumptions`.
* If nothing matches, **no county tax is withheld** and `assumptions` says so. Every one of the 92 counties has a rate above zero, so a stub produced that way is missing a tax. Small towns outside the city map fall in this case unless the county is supplied.

## County rate table and the two 2026 packs

* `2026.js` exports two complete packs, each with all 92 counties: `effectiveFrom: "2026-01-01"` and `effectiveFrom: "2026-10-01"`. They differ in one number: Boone County 0.017 before October 1, 2026 and 0.0171 from October 1, 2026.
* The October table is revision R47 / 10-26, read twice (through both addresses) with identical results.
* The January 1, 2026 edition is no longer served (both addresses return R47). The January table was established as: the October table, with the single asterisked county (Boone) set to its earlier rate .017. Evidence: the notice's own footnote that only asterisked counties changed since January 1, 2026; the Department's 2025 chart (source 4) printing Boone .017; PayrollOrg reporting six January 1, 2026 changes that do not include Boone, and reporting the October change as 0.017 to 0.0171.
* Independent check of the whole table: the 2025 chart and the October 2026 table were compared row by row. Exactly seven counties differ: Carroll (.022733 to 0.024733), Grant (.0255 to 0.0275), Greene (.0215 to 0.0235), Howard (.0195 to 0.0235), Shelby (.016 to 0.017), Union (.02 to 0.0275), which are the six January 1, 2026 changes PayrollOrg lists with the same figures, and Boone. The other 85 rates are identical in both documents. The NFC county bulletin's nine listed rates (Allen 1.59, Clay 2.35, Grant 2.75, Greene 2.35, Marion 2.02, Martin 2.50, Miami 2.54, Tippecanoe 1.28, Vanderburgh 1.25) agree.
* Lowest rate Porter 0.005; highest Randolph 0.03. (The client file `client/src/data/stateTaxData.js` still says "3.05% flat" and "Pulaski County highest at 3.38%"; both are out of date. Not edited: outside this task's files.)
* **Effective-date wording.** The notice ties the October rates to "periods beginning on or after Oct. 1, 2026", while a pack's `effectiveFrom` is a payment date. A period that began in September and was paid in October keeps the earlier rate under the notice. Only Boone is affected, by 0.01% of taxable wages (one cent per $100).

## Default certificate (wizard facts -> Form WH-4)

| Certificate key | Default | Basis |
|---|---|---|
| `personalExemptions` (line 5) | 1 + 1 if `marriedJoint` + dependents + `age65OrBlindCount` | Line 1 self; line 2 spouse who does not claim their own; line 3 one per dependent; line 4 one per box (employee or spouse 65 or older, blind) |
| `additionalDependentExemptions` (line 6) | dependents | Line 6: an additional exemption for each qualifying dependent child (under 19, or under 24 and a full-time student) |
| `firstTimeDependentExemptions` (line 7) | 0 | Valid only for the year a child is first claimed |
| `adoptedDependentExemptions` (line 8) | 0 | |
| `additionalStateWithholdingCents` (line 9), `additionalCountyWithholdingCents` (line 10) | 0 | |
| `county`, `outOfStateResident`, `countyOfPrincipalEmployment` | none / false / none | See county section |
| `exempt` | false | Caller-set switch: no state or county tax |

* **Judgment call to review: each wizard dependent is treated as a qualifying dependent child**, so it counts on line 3 ($1,000) and on line 6 ($1,500). If the dependents are not children under 19 (or under 24 and students) the true certificate has a smaller line 6 and withholding should be higher by $1,500 x (2.95% + county rate) per dependent per year, about $52 to $89 depending on the county rate. To withhold on the stricter reading pass `certificate: { additionalDependentExemptions: 0 }`.
* Indiana has no filing-status tables; married filing jointly differs only by the spouse exemption. Married filing separately and head of household map like single.
* Form WH-4's nonresident-alien rule (one exemption only) is not applied; the wizard has no such fact.

## Tests (`tests/states/IN.test.js`, 22 tests)

* The notice's worked example, including every intermediate constant, the state tax and the county component.
* All 80 cells of Tables A, B and C (B checked for both additional and first-time exemptions).
* Pack structure: 92 counties, codes 01-92, the two 2026 tables differing only in Boone; 23 printed county rates.
* Bonus rule (no exemptions), low/middle/high wages on weekly, bi-weekly, semi-monthly, monthly and annual periods, WH-4 lines 9 and 10, exempt.
* Cross-check against the NFC annualized formula.
* County lookup: about 60 inputs (county names, codes, cities, ambiguous names, other states), and every mapped city resolving to its county.
* Five wizard-only tests (home city Indianapolis; "Allen County" with dependents; "South Bend, IN" head of household with an age-65/blind exemption; no county matched; out-of-state resident).
* Two tests for the 2027 pack.

`node --test tests/states/IN.test.js` and `node scripts/check-state-module.js IN` both pass.

## Cross-check

USDA NFC bulletins (April 2026): annual wages less $1,000 x personal exemptions, less $1,500 x additional dependent exemptions, less $1,500 x 2 x adopted, less $1,500 x first-time, x 2.95% (state) or the county rate, divided by pay dates. Same numbers. NFC annualizes instead of using per-period constants rounded to the cent, so results can differ from the notice's method by a cent; the notice's method is implemented. NFC notes the state rate "decreased from 3.00% to 2.95%".

## Conflicts and items not verified

* A tax-news article (EY Tax News 2025-0991) was summarised by the reader tool as saying Senate Bill 451 of 2025 "accelerates the 2.90% tax rate to 2026". That conflicts with the Department's notice and rates page (2.95% for 2026, 2.90% in 2027) and with both reproductions of IC 6-3-2-1(b). The Department's publications were followed.
* The official statute site (iga.in.gov) could not be read (JavaScript only). The statute text was read from two reproductions that agree with each other and with the Department's page.
* The January 1, 2026 edition of Departmental Notice #1 was not read directly (see above). A search for an archived or Indiana Register copy was cut short when the session's shared web-search limit was reached; an archive site was blocked.
* Documents were read through a tool that returns a model-written answer, not the file. Checks applied: the notice read twice; all table cells reproduced by arithmetic; county table compared with a second official document and with NFC.
* Departmental Notice #1 does not say what to do when no Form WH-4 is on file. Pass zero exemptions in `certificate` for that case.

## 2027 status

* **State rate: enacted and official, 2.90% from January 1, 2027.** IC 6-3-2-1(b)(8) as amended by P.L.80-2025, SEC.1: 2.9% for taxable years beginning in 2027 through 2029 (2026: 2.95%). The Department's rates page: "will adjust in 2027 to 2.90%". Further 0.05-point reductions from 2030 are conditional on revenue tests and do not affect 2027.
* **Exemption amounts: no change enacted.** The Department's 2026 Legislative Synopsis lists no amendment to the rate or to the exemption amounts.
* **County rates effective January 1, 2027: not yet published.** On 2026-11-29 the latest Departmental Notice #1 was still R47 / 10-26 (index: publication 09/26, effective 10/26). The January edition normally appears in December (the 2026 edition was reported on December 12, 2025; PayrollOrg expects the next revision "in December"). At least one change is reported locally and not yet in a Department publication: Monroe County adopting 2.205% (from 2.14%) effective January 1, 2027 (B Square Bulletin, Sept. 9, 2026, https://bsquarebulletin.com/monroe-county-income-tax-rate-to-rise-to-2-205-in-2027/). It is **not** applied.
* **What `2027.js` contains:** state rate 0.029; the same exemption amounts; the October 1, 2026 county table carried forward; `status: "carried-forward"`; and a `countyRatesNote` that the module adds to `assumptions` whenever county tax is computed from this pack. It was written, although the county table is not a 2027 publication, because without it a January 2027 pay stub would carry the 2026 state rate, which is known to be wrong. If the coordinator prefers strictly "official only", delete `IN/2027.js`; nothing else depends on it.
* **To do when Departmental Notice #1 "Effective Jan. 1, 2027" is published:** replace the county table with the published one, confirm the printed state rate, set `status: "official"`, remove `countyRatesNote`, update the two 2027 tests.
* Wording to watch: the notice applies new rates to "periods beginning on or after" the effective date, while packs are selected by payment date.
* Later years: the 2026 Legislative Synopsis shows the local income tax restructuring (HEA 1210 of 2026, building on SEA 1 of 2025) taking effect in 2028 and 2029, not 2027.
