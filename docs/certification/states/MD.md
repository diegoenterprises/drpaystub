# Maryland (MD) income tax withholding, State + county / Baltimore City: certification notes

Status: **DONE** for wages paid in 2026. No 2027 pack: the Comptroller has not published 2027 withholding guidance.
Prepared 2026-11-29. All numbers were read from the documents below on that date.

## Sources

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | Maryland Employer Withholding Guide | Comptroller of Maryland | Cover: "Revised December 2025"; "This guide is effective January 2026" | https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2026/withholding-guide.pdf | Percentage method (p. 6), single / joint rate rule (p. 6), default of one exemption when no MW507, lump-sum rate and graduated county rates (p. 9), tables for 2.25% (pp. 13-15) and 2.40% (pp. 16-18). Only pp. 1-19 of the PDF text were retrievable. |
| 2 | Percentage method tables, 3.20 percent local income tax | Comptroller of Maryland | 2026 guide pp. 37-39 | https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2026/pm320.pdf | Full tables, all payroll periods, both statuses |
| 3 | Percentage method tables, 2.25 percent local income tax | Comptroller of Maryland | 2026 guide pp. 13-15 | https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2026/pm225.pdf | Full tables |
| 4 | Percentage method tables, 3.30 percent local income tax | Comptroller of Maryland | 2026 guide pp. 40-42 | https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2026/pm330.pdf | Full tables |
| 5 | Withholding Tax Facts, January 2026 - December 2026 | Comptroller of Maryland | COM/RAD 098 Revised 12/25 | https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/legal-publications/facts/withholding-tax-facts-2026.pdf | 2026 local rates (24 jurisdictions), State rate schedules, $3,200 exemption, 4.75% minimum withholding rate |
| 6 | 2026 Maryland State and Local Income Tax Withholding Information (memo to all State agencies) | Comptroller of Maryland, Central Payroll Bureau | February 4, 2026 | https://www.marylandcomptroller.gov/content/dam/mdcomp/md/state-payroll/memos/2026/2026-maryland-state-and-local-withholding-information.pdf | "Local Income Tax Withholding Rates for 2026" with county codes; unknown county 3.30%; nonresident 7.0% |
| 7 | Form MW507, Employee's Maryland Withholding Exemption Certificate (2026) | Comptroller of Maryland | COM/RAD-036 07/25 | https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/forms/2026/mw507.pdf | Line 1, rate boxes, Personal Exemptions Worksheet |
| 8 | Tax Alert: Changes to Standard and Itemized Deductions and to State and Local Income Tax Rates from the 2025 Legislative Session | Comptroller of Maryland | Revised December 22, 2025 | https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/legal-publications/alerts/tax-alert-changes-to-standard-and-itemized-deductions-and-to-state-and-local-income-tax-rates-from-the-2025-legislative-session.pdf | Standard deduction indexing; 6.25% / 6.50% brackets; 3.30% local maximum; Allegany and Kent changes for 2026 |
| 9 | Maryland State and Counties Income Tax Withholding, bulletin NFC-26-1783003892 | USDA National Finance Center | Published July 16, 2026 | https://help.nfc.usda.gov/bulletins/2026/1783003892.htm | Cross-check of the whole formula; Anne Arundel and Frederick computation |
| 10 | Fiscal and Policy Note, HB 1238 (2026 session), Exhibit 3 | Maryland Department of Legislative Services | First Reader, March 4, 2026 | https://mgaleg.maryland.gov/2026RS/fnotes/bil_0008/hb1238.pdf | Independent list of tax year 2026 county rates (all agree) |

## Formula (percentage method, guide p. 6)

1. "Subtract an allowance for Standard Deduction from the employee's wages." For the percentage method "the Standard Deduction is $3,400" (a flat amount; there is no percentage-of-wages rule with a minimum and maximum in 2026).
2. "Multiply the amount of one withholding exemption for the payroll period by the number of exemptions claimed on the employee's Form MW507." One exemption is $3,200 a year.
3. Subtract step 2 from the wages. The result is taxable income.
4. Apply the percentage rate table for the payroll period, the filing status and the employee's county of residence.

Per-period amounts printed with every table:

| Payroll period | One exemption | Standard deduction | Do not withhold if gross wages are less than |
|---|---|---|---|
| Daily | $8.77 | $9.31 | $13.70 |
| Weekly | $61.54 | $65.38 | $96.00 |
| Bi-weekly | $123.08 | $130.76 | $192.00 |
| Semi-monthly | $133.33 | $141.66 | $208.00 |
| Monthly | $266.67 | $283.33 | $417.00 |
| Quarterly | $800.00 | $850.00 | $1,250.00 |
| Annual | $3,200.00 | $3,400.00 | $5,000.00 |

State rates used for withholding (annual taxable income). The 2%, 3% and 4% brackets of the tax return are not used: "Maryland law does not permit the use of a rate of less than 4.75% to be used for withholding tax purposes."

| (b) Single, Married Filing Separately, Dependent | (a) Married Filing Joint, Head of Household | State rate |
|---|---|---|
| $0 - $100,000 | $0 - $150,000 | 4.75% |
| $100,000 - $125,000 | $150,000 - $175,000 | 5.00% |
| $125,000 - $150,000 | $175,000 - $225,000 | 5.25% |
| $150,000 - $250,000 | $225,000 - $300,000 | 5.50% |
| $250,000 - $500,000 | $300,000 - $600,000 | 5.75% |
| $500,000 - $1,000,000 | $600,000 - $1,200,000 | 6.25% |
| over $1,000,000 | over $1,200,000 | 6.50% |

Each table row's percent is the State rate plus the local rate (3.20% local: 7.95, 8.20, 8.45, 8.70, 8.95, 9.45, 9.70%). State and local tax are one amount. The Central Payroll Bureau memo says the same of State pay stubs: "This combined tax appears under the heading of 'STATE TAX' on all payroll documents". The module returns the combined amount in `withholdingCents`, `localComponents` is empty, and `detail.localPortionInformational` shows the local share for information only.

Filing status: "The SINGLE rate is used by single employees; employees who are dependents ...; or employees who are Married planning to file separately. The JOINT rate is used by Married taxpayers who plan to file joint returns, employees who qualify for Head of Household status ..., or ... Widow or Widower with a dependent child." So `single` and `marriedSeparate` use table (b); `marriedJoint` and `headOfHousehold` use table (a).

Rounding: the guide has no rounding instruction. The pay-period amount is rounded to the nearest cent, half up.

### How the tables are rebuilt

The module does not store the 10 printed tables. It rebuilds the table for the payroll period from the annual brackets:

* row percent = State rate + local rate;
* "over" amount = annual bracket / divisor, rounded to the whole dollar;
* row amount = annual tax at the bracket / divisor, rounded to the cent;
* divisor = 52, 26, 24, 12, 4, 1, and 364 for the Daily table (the printed Daily brackets are the weekly ones divided by 7; the Daily standard deduction and exemption are 1/365 of the annual amounts).

Verification against the three printed tables retrieved in full (3.20%, 2.25%, 3.30%: 7 payroll periods x 2 statuses x 6 bracket rows each = 252 rows):

* all 252 printed "over" amounts and every printed percent are reproduced exactly;
* the row amounts are reproduced exactly for the first four bracket rows of every table (168 rows), which covers taxable income up to $500,000 a year single and $600,000 joint;
* for the two top rows (the 6.25% and 6.50% brackets added in 2025) the printed amounts differ from annual amount / divisor by 1 to 7 cents in the daily, weekly, bi-weekly and some monthly / semi-monthly tables (they agree exactly in the annual and quarterly tables). The printed figures in those rows are not consistent with one rule across payroll periods, so the module keeps annual amount / divisor. Effect: at most 7 cents per pay period, only for taxable income above $500,000 / $600,000 a year. Tests assert a 10-cent tolerance on those rows.
* the 2.40% annual table (guide p. 18) is reproduced exactly.

Semiannual pay: Maryland prints no table. The module divides the annual standard deduction, exemption, minimum and brackets by 2 and says so in `assumptions`.

Daily pay: Maryland's printed Daily table is used as printed ($9.31 and $8.77 per day). It is built on calendar days, so an employee paid 260 days a year is withheld about 3% more over a year than under the other frequencies. `scripts/check-state-module.js` reports this as its one warning for Maryland ($65,000 salary: $4,854 daily against $4,701). This follows the contract rule "annualize with this number unless the state prescribes otherwise"; Maryland prescribes the Daily table.

## 2026 local income tax rates

Sources 5, 6, 9 and 10 agree on every rate. "Printed table" is the table an employer using the printed tables must pick ("We have calculated 10 local income tax rates. Use the rate that equals or slightly exceeds the actual local income tax rate to ensure that sufficient tax is withheld."). Printed tables exist for 2.25, 2.40, 2.65, 2.75, 2.85, 3.00, 3.05, 3.10, 3.20 and 3.30%.

| Code | Jurisdiction | 2026 rate | Printed table |
|---|---|---|---|
| 01 | Allegany County | 3.20% (was 3.03%) | 3.20 |
| 02 | Anne Arundel County | graduated, see below | none |
| 03 | Baltimore County | 3.20% | 3.20 |
| 04 | Baltimore City | 3.20% | 3.20 |
| 05 | Calvert County | 3.20% | 3.20 |
| 06 | Caroline County | 3.20% | 3.20 |
| 07 | Carroll County | 3.03% | 3.05 |
| 08 | Cecil County | 2.74% | 2.75 |
| 09 | Charles County | 3.03% | 3.05 |
| 10 | Dorchester County | 3.30% | 3.30 |
| 11 | Frederick County | graduated, see below | none |
| 12 | Garrett County | 2.65% | 2.65 |
| 13 | Harford County | 3.06% | 3.10 |
| 14 | Howard County | 3.20% | 3.20 |
| 15 | Kent County | 3.30% (was 3.20%) | 3.30 |
| 16 | Montgomery County | 3.20% | 3.20 |
| 17 | Prince George's County | 3.20% | 3.20 |
| 18 | Queen Anne's County | 3.20% | 3.20 |
| 19 | St. Mary's County | 3.20% | 3.20 |
| 20 | Somerset County | 3.20% | 3.20 |
| 21 | Talbot County | 2.40% | 2.40 |
| 22 | Washington County | 2.95% | 3.00 |
| 23 | Wicomico County | 3.20% | 3.20 |
| 24 | Worcester County | 2.25% | 2.25 |
| ** | Unknown Maryland county | 3.30% | 3.30 |
| 25-76 | Nonresident ("Out of State") | 2.25% special nonresident rate, no local tax | 2.25 |

Graduated counties:

* **Anne Arundel County.** Single, Married Filing Separately, Dependent: .0270 of taxable net income of $1 through $50,000; .0294 of $50,001 through $400,000; .0320 over $400,000. Married Filing Jointly, Head of Household, Qualifying Surviving Spouse: .0270 of $1 through $75,000; .0294 of $75,001 through $480,000; .0320 over $480,000. Each rate applies to the income inside its bracket.
* **Frederick County.** Single, Married Filing Separately, Dependent: .0225 for taxpayers with taxable net income of $1 to $25,000; .0275 for $25,001 to $50,000; .0296 for $50,001 to $150,000; .0320 for $150,001 or more. Married Filing Jointly, Head of Household, Qualifying Surviving Spouse: .0225 to $25,000; .0275 for $25,001 to $100,000; .0296 for $100,001 to $250,000; .0320 for $250,001 or more. One rate, set by the level of taxable income, applies to all of the taxable income.

How withholding handles them: the Employer Withholding Guide lists the graduated rates (p. 9) but prints no table and gives no instruction for them beyond the general "equals or slightly exceeds" rule. The Central Payroll Bureau lists the same brackets as its 2026 withholding rates, and the NFC formula computes them on annualized taxable wages: Anne Arundel `$1,350 + (wages - $50,000) x 2.94%`, `$11,640 + (wages - $400,000) x 3.20%` (married: $2,025 and $13,932 at $75,000 and $480,000); Frederick "multiply annualized wages by" the rate of the bracket. The module does the same: steps 1-3 as usual, then State tax from the State brackets plus the county tax from the county's own brackets on the annual scale of the payroll period's table, divided back to the pay period.

### Decision: actual county rate, not the next printed table

`localRateBasis: "actual"` (the default) adds each county's actual 2026 rate to the State rate. `localRateBasis: "published-table"` raises each rate to the next printed table rate instead.

* The two give the same result for 17 of the 22 single-rate jurisdictions. They differ only for Carroll and Charles (3.03 against 3.05), Cecil (2.74 against 2.75), Harford (3.06 against 3.10), Washington (2.95 against 3.00), and for the Anne Arundel / Frederick bracket rates (2.70 against 2.75; 2.94 and 2.96 against 3.00). The difference is 0.01 to 0.06% of taxable wages (Washington County, $50,000 taxable: $25 a year).
* Why "actual" is the default: the Comptroller's own payroll bureau publishes the actual rates as its "Local Income Tax Withholding Rates for 2026", the NFC formula uses them, the graduated counties cannot be withheld from a single printed table in any case, and the guide's stated purpose ("to ensure that sufficient tax is withheld") is met exactly.
* Why a reviewer might prefer "published-table": it is the literal instruction to employers who use the printed tables. It is one parameter in the pack and is covered by a test. `certificate.localRate` also accepts any single rate.

### Unknown county and nonresidents

* No county matched: 3.30%. Central Payroll Bureau memo: "Unknown Maryland County ... 3.30"; employees who do not supply the information "are defaulted to the highest rate of local tax, which for the year 2026 will be 3.30%". This is the State payroll bureau's rule; the Employer Withholding Guide itself has no unknown-county instruction. The result says so in `assumptions`.
* Nonresidents (`certificate.nonResident: true`): "the Nonresident rate (7.0%) is used, which includes no local tax, but does include the Special 2.25% Nonresident rate". Not applied by default (the default employee is a Maryland resident). Residents of reciprocal states, and Maryland residents working in Delaware (separate "Delaware / nonreciprocal" tables in the guide), are not modelled.

### County matching (`residentLocality`)

Accepted: "X County", the county name alone, "X Co.", county names with a state or ZIP suffix, "Baltimore" / "Baltimore City" (the City) and "Baltimore County". Longer text is handled too: the words in front of "County" ("Rockville, Montgomery County") and each comma-separated part ("123 Main St, Rockville, MD 20850"). County names win over place names ("Washington" is Washington County). Text that ends in another state (", DC", ", VA", ", PA" ...) is never matched and gets the unknown-county rate. About 440 cities and places are mapped to their county as a best-effort convenience; places that straddle a county line (for example Mount Airy, Woodbine, Hanover) are left out on purpose and fall to the unknown-county rate. A place match is flagged in `assumptions`. The place list is general geography, not tax data.

## Default certificate (wizard facts only): Form MW507

MW507 line 1 is "Total number of exemptions you are claiming not to exceed line f in Personal Exemption Worksheet on page 2". The worksheet:

* line a: personal exemptions (employee, spouse not claimed elsewhere, dependents) x the value of one exemption. The value depends on expected federal adjusted gross income:

  | Federal AGI | Single / Married Filing Separately | Joint / Head of Household / Qualifying Widow(er) |
  |---|---|---|
  | $100,000 or less | $3,200 | $3,200 |
  | over $100,000, not over $125,000 | $1,600 | $3,200 |
  | over $125,000, not over $150,000 | $800 | $3,200 |
  | over $150,000, not over $175,000 | $0 | $1,600 |
  | over $175,000, not over $200,000 | $0 | $800 |
  | over $200,000 | $0 | $0 |
* line d: "$1,000 for additional exemptions for taxpayer and/or spouse age 65 or over and/or blind";
* line f: divide the total by $3,200; "Drop any fraction. Do not round up."

Mapping:

| Wizard fact | Worksheet entry |
|---|---|
| any filing status | 1 personal exemption + dependents |
| `marriedJoint` | + 1 for the spouse (one-job household) |
| `age65OrBlindCount` | $1,000 each on line d |
| expected federal AGI | this pay period's wages annualized (the wizard has no other income figure) |
| `single`, `marriedSeparate` | rate box Single: table (b) |
| `marriedJoint`, `headOfHousehold` | rate box Married / Head of Household: table (a) |

Consequences a reviewer should know:

* One or two age-65/blind exemptions usually change nothing: $3,200 + $1,000 = $4,200 is still one exemption. Married with both spouses 65 and blind (count 4) gains one exemption.
* Above $100,000 of annualized wages (single) or $150,000 (joint) the worksheet reduces the exemption value, so a single employee with no dependents has 0 exemptions for withholding. This follows the form. To use a fixed count pass `certificate.exemptions`.
* Worksheet lines b and c (dependents age 65 or over; itemized deductions above the standard deduction) are not modelled.
* If an employee files no MW507 the employer must withhold "as if the employee had claimed one withholding exemption" (guide). That is `certificate: { exemptions: 1 }`.

Certificate keys accepted: `exemptions`, `personalExemptions`, `age65OrBlindExemptions`, `expectedFederalAgi`, `rateSchedule` ("single" / "joint"; "Married, but withhold at Single rate" is "single"), `county`, `localRate`, `nonResident`, `additionalWithholdingCents`, `exempt`.

## Not implemented

* Lump-sum distribution of an annual bonus: the tables print a flat rate (6.50% + local: 8.75%, 9.70%, 9.80% for the 2.25%, 3.20%, 3.30% tables). The contract uses the aggregate method, so supplemental pay goes through the regular table.
* Wage-bracket ("regular") tables: not in the guide ("The withholding regular tables are not located in this guide"); not retrieved.
* Maryland residents working in Delaware or another nonreciprocal state.

## Mid-year changes in 2026

None found. The guide at the official 2026 URL is the December 2025 revision, effective January 2026. The NFC bulletin dated July 16, 2026 implements the $3,350 to $3,400 standard deduction change from NFC's pay period 12; that is NFC's implementation date, not a Maryland effective date.

## 2027 status

**Not published.**

* No 2027 Employer Withholding Guide existed at the Comptroller's 2027 path on 2026-11-29 (the 2026 guide was issued in December 2025, so the 2027 guide is expected in December 2026 or January 2027).
* Enacted items that will change 2027 numbers once published: the standard deduction is indexed to the cost of living each year (Tax Alert, source 8: $3,350 for 2025; the 2026 guide uses $3,400), so a new amount is expected for 2027; counties and Baltimore City may set any local rate up to 3.30% for tax years after 2025 and announce changes before the year starts.
* No 2027 county rate list was found. No enacted change to the State brackets for 2027 was found; the 6.25% / 6.50% brackets have no sunset in the Tax Alert.
* No `2027.js` was written. Re-check in December 2026 / January 2027: the guide, the pm tables, Withholding Tax Facts 2027 and the Central Payroll Bureau memo.

## Open questions / not verified

* Pages 20-40 of the guide PDF were not retrievable as one document; the tables for 2.65, 2.75, 2.85, 3.00, 3.05 and 3.10% were not read (the 3.20% and 3.30% tables were read from their separate files). They follow from the same construction and are only used by `localRateBasis: "published-table"`.
* Guide p. 9 introduces the Anne Arundel and Frederick rates with "for taxable year 2025"; the 2026 Tax Facts, the February 2026 payroll memo, the July 2026 NFC bulletin and the March 2026 legislative note all give the same brackets for 2026.
* The Comptroller's online withholding calculator could not be run in this session, so which local rate it applies to Carroll, Cecil, Charles, Harford and Washington counties is not confirmed.
* Form MW507 was read in two separate passes; both agree on the worksheet and the exemption-value table.
* Web search and fetch budgets were exhausted during the session.

## Files

* `services/tax-engine/states/MD/formula.js`
* `services/tax-engine/states/MD/2026.js`
* `tests/states/MD.test.js` (34 tests)
