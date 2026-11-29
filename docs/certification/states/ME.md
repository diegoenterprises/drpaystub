# Maine (ME) — state income tax withholding, certification notes

Status: **DONE** for wages paid in 2026, in two rule packs (January 1 and the August 2026 revision).
No 2027 pack. Researched and written on 2026-11-29. Files: `services/tax-engine/states/ME/formula.js`,
`services/tax-engine/states/ME/2026.js` (array of two packs), `tests/states/ME.test.js`.

Reviewer caveats, in order of weight:

1. The August 2026 edition was read from a copy of the Maine Revenue Services (MRS) PDF hosted by
   Wolters Kluwer CCH. The maine.gov file returned an error on all four attempts. Every number in that
   pack also appears in a document on an official host (see "Mid-year change").
2. MRS prints no day for the August revision. The second pack starts on `2026-08-01`.
3. Whether a 2027 booklet is already posted could not be confirmed (see "2027 status").

## Sources (all fetched 2026-11-29)

| # | Document | Publisher / host | Revision | What was read |
|---|----------|------------------|----------|---------------|
| 1 | [Withholding Tables for Individual Income Tax, 2026](https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_wh_tab_instr.pdf) | MRS, maine.gov | Revised: October 2025 | p. 2 IMPORTANT box (exemption $5,300, basic standard deduction $15,300 / $30,600 and footnote). p. 4 supplemental wages. p. 7 "Maine Income Tax Withholding — Percentage Method — 2026" Steps 1-6, rate schedules, Examples 1-3. p. 9 wage bracket table SINGLE - WEEKLY. |
| 2 | Withholding Tables for Individual Income Tax, 2026, revised edition. Official address: `https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_wh_tab_instr_August2026.pdf` (did not load). Copy read: [CCH-hosted PDF](https://prod.resource.cch.com/docmedia/attach/WKUS-TAL-DOCS-PHC/12/Maine%202026%20(updated)%20Withholding%20Tables.pdf) | MRS document, copy on prod.resource.cch.com | Revised: August 2026. Cover: "REVISED - to reflect the increased Maine standard deduction amounts and the new income tax surcharge." | IMPORTANT box (exemption $5,300, basic standard deduction $15,700 / $31,400). Percentage method Steps 1-6, rate schedules, Note (1) income tax surcharge, Examples 1-3. Three rows of the SINGLE - WEEKLY table. |
| 3 | [Maine Tax Alert, August 2026, Vol. 36, Issue 10](https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/ta_august2026_vol36_iss10.pdf) and [Issue 12 ("August 2026 - #3")](https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/ta_august2026_vol36_iss12.pdf) | MRS, maine.gov | August 2026 (no day printed) | "MRS has published the revised 2026 Maine Income Tax Withholding Tables". "Please discard previous copies of these forms and tables." Surcharge thresholds and the 2026 basic standard deduction amounts. |
| 4 | [State of Maine 2026 Individual Income Tax Rates](https://www.maine.gov/revenue/sites/maine.gov.revenue/files/2026-05/ind_tax_rate_sched_2026_rev.pdf) | MRS, maine.gov | Revised May 20, 2026 | Rate schedules, Note (1) surcharge (2% above $1,000,000 single, $750,000 married separate, $1,500,000 joint and head of household), exemption $5,300, basic standard deduction $15,700 / $31,400 / $23,550. States that these schedules must not be used for withholding. |
| 5 | [Form W-4ME, Employee's Maine Withholding Allowance Certificate](https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_form_w-4me_fillable.pdf) | MRS, maine.gov | Revised: December 2025 | Line 3 boxes, Personal Allowances Worksheet lines A-E, lines 5-7, employer instructions. |
| 6 | [Withholding Tables for Individual Income Tax, 2024](https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/24_wh_tab_instr.pdf) | MRS, maine.gov | 2024 edition | Examples 2 and 3 only, to settle the rounding convention (see "Rounding"). No 2024 number is used. |
| 7 | [NFC-26-1771620053](https://help.nfc.usda.gov/bulletins/2026/1771620053.htm) (published March 13, 2026, Pay Period 04) and [NFC-26-1787745725](https://help.nfc.usda.gov/bulletins/2026/1787745725.htm) (published September 23, 2026, Pay Period 17) | USDA National Finance Center | 2026 | Cross-check of both editions. |
| 8 | [EY Tax News 2026-1830](https://taxnews.ey.com/news/2026-1830) | Ernst & Young (secondary) | 26 August 2026 | Timing only: the change applies retroactively to January 1, 2026 under L.D. 2212, and employers must implement the revised tables as soon as possible. |

## Formula (percentage method, booklet p. 7)

1. Annualized wages = wages x payroll frequency. The booklet lists 52 weekly, 26 biweekly, 24 semimonthly,
   12 monthly, 260 daily or miscellaneous. It lists nothing for quarterly, semiannual or annual periods.
   The module annualizes those with 4, 2 and 1.
2. Allowance amount = Form W-4ME allowances x **$5,300**.
3. Maine standard deduction for withholding purposes, by the single or married status on line 3:

   | | Oct 2025 edition | Aug 2026 edition | Full amount when Step 1 is | Zero when Step 1 is |
   |---|---|---|---|---|
   | Single | $12,450 | $12,850 | $102,250 or less | $177,250 or more |
   | Married | $27,750 | $28,550 | $204,550 or less | $354,550 or more |

   Between the thresholds: single `amount x ($177,250 - Step 1) / $75,000`, married
   `amount x ($354,550 - Step 1) / $150,000`.
4. Annualized income = Step 1 - Step 2 - Step 3. If it is less than $0 the withholding is zero (Example 1).
5. Annualized withholding from the schedule:

   | Single: annualized income | Tax | Married: annualized income | Tax |
   |---|---|---|---|
   | Less than $27,400 | 5.8% | Less than $54,850 | 5.8% |
   | $27,400 but less than $64,850 | $1,589 + 6.75% of excess over $27,400 | $54,850 but less than $129,750 | $3,181 + 6.75% of excess over $54,850 |
   | $64,850 or more | $4,117 + 7.15% of excess over $64,850 | $129,750 or more | $8,237 + 7.15% of excess over $129,750 |

   Aug 2026 edition only, Note (1): "the tax calculated above is increased by a surcharge of 2% on the
   portion of the taxpayer's annualized income greater than $1,000,000 for single taxpayers, or $1,500,000
   for married taxpayers."
6. Divide by the payroll frequency and round to the nearest dollar.

The withholding standard deduction is not the return's basic standard deduction. The cover footnote says
the amounts "differ slightly". In both editions the withholding amount is $2,850 below the basic amount.

### Rounding

Step 6 says "round to the nearest dollar". Step 3 carries a footnote "*Round to 4 decimals (see Example 3
below)". The worked examples show how MRS actually carries the figures, and the module follows them:

* Phased-out standard deduction: the exact product, rounded to the nearest whole dollar. Three editions
  agree: 2026 October $27,750 x $120,550 / $150,000 = 22,301.75, printed $22,302. 2026 August $28,550 x
  $120,550 / $150,000 = 22,944.68, printed $22,945. 2024 $26,350 x $110,300 / $150,000 = 19,376.03,
  printed $19,376. Rounding the fraction to 4 decimals first would give $22,303, $22,946 and $19,375,
  which the booklets do not print. The 4-decimal footnote is therefore not applied to the fraction.
* Annualized withholding (Step 5): whole dollars, half up, before the division. Example 2 of the October
  edition prints $1,550 x 6.75% = $105 (104.625), $1,694, then $1,694 / 52 = $32.58. Example 3 prints
  $13,338 / 52 = $256.50, rounded to $257. The 2024 Example 2 prints $283.50 as $284. Dividing unrounded
  amounts would print $32.57 and $256.51.
* With the surcharge the module rounds the sum (schedule tax + surcharge) once. MRS gives no worked
  surcharge example. NFC prints the same rule as a row "$70,980 + 9.15% of excess over $1,000,000"
  (married: $106,210 over $1,500,000), which can differ from the module by $1 a year before Step 6.

## Default certificate mapping (Form W-4ME, Revised December 2025)

Line 3 boxes: "Single or Head of Household", "Married", "Married, but withholding at higher single rate".
The form tells an employee who selected married filing separately on the federal Form W-4 to select
Single, and adds: "If married but legally separated, or spouse is a nonresident alien, check the single box."

| Wizard filing status | Schedule | Allowances assumed (worksheet line E) |
|---|---|---|
| single | Single | 1 (line A) + dependents (line D) |
| marriedJoint | Married | 1 (line A) + 1 spouse (line B, married filing jointly) + dependents |
| marriedSeparate | Single | 1 + dependents |
| headOfHousehold | Single | 1 (line A) + 1 (line C, head of household) + dependents |

* Line D counts children and dependents eligible for the federal child tax credit or credit for other
  dependents. The wizard's dependents count is used as that number.
* The worksheet has no age or blindness line, so `age65OrBlindCount` does not change Maine withholding.
  The assumption list says so when the count is above zero.
* No valid Form W-4ME (not the wizard default): withhold as single with no allowances. Pass
  `certificate: { stateFilingStatus: "S", allowances: 0 }`.

Certificate keys: `stateFilingStatus` ("S" or "M"), `allowances`, `additionalWithholdingCents` (line 5),
`exempt` (line 6). The result is capped at the wages paid.

## Mid-year change: the August 2026 revision

* What changed: the withholding standard deduction rose by $400 (single $12,450 to $12,850) and $800
  (married $27,750 to $28,550), and the 2% surcharge was added. The allowance, thresholds and schedules
  did not change.
* Why: the law applies to tax years beginning on or after January 1, 2026. The surcharge and the higher
  basic standard deduction already appear in the MRS rate sheet revised May 20, 2026.
* When: MRS's Tax Alert of August 2026 (Issue 10, the first of three August issues) announced the revised
  tables and told employers to discard earlier copies. The booklet says only "Revised: August 2026". EY
  reported it on August 26, 2026. NFC applied it from Pay Period 17, 2026. No document read gives the day,
  so the second pack's `effectiveFrom` is **2026-08-01**. Pay dates from January 1 to July 31, 2026 use
  the October 2025 edition. If the true release day is later in August, stubs dated before it differ from
  what an employer actually withheld by at most the effect of the $400 / $800 deduction (about $0.50 a
  week single, $1 a week married) plus the surcharge for annualized income above $1,000,000.
* Official-host support for each August number: allowance $5,300, thresholds and schedules are in the
  October edition (maine.gov) and NFC-26-1787745725. Standard deduction $12,850 / $28,550 is in
  NFC-26-1787745725, and equals the maine.gov basic amounts $15,700 / $31,400 less the same $2,850 as in
  the October edition. Surcharge rate and thresholds are in the maine.gov rate sheet and Tax Alert, and
  NFC prints them as a 9.15% row above $1,000,000 / $1,500,000.
* Wage bracket tables in the revised edition: the three SINGLE - WEEKLY rows sampled from the copy show
  the same amounts as the October edition. Those amounts match the October parameters, not the August
  ones. The August pack is therefore tested only against the percentage-method examples and Note (1).

## Tests (`tests/states/ME.test.js`, 18 tests)

* October 2025 edition: Examples 1-3 ($0, $33, $257) with intermediate figures. Three rows of the SINGLE -
  WEEKLY wage bracket table (14 printed amounts), which MRS computes at the top of each bracket, so the
  module is asserted exactly at one cent below the "but less than" amount. Biweekly, semimonthly and
  monthly spot values. Step 3 thresholds.
* August 2026 edition: Examples 1-3 ($0, $32, $256). Surcharge spot values for single and married,
  matching the NFC row arithmetic.
* Additional withholding, exemption, zero wages.
* Four wizard-only tests pinning the default mapping for all four filing statuses.

## Not verified

* The official maine.gov file of the August 2026 edition (see caveat 1).
* The release day of the August 2026 edition.
* Page numbers of the August edition (the October edition's are listed above).
* Sources were read through the fetch tool's text extraction, not from the raw PDFs. The worked examples,
  the recomputed base amounts ($1,589, $4,117, $3,181, $8,237, $70,980, $106,210) and the 14 wage bracket
  amounts guard against transcription error.
* The enacting chapter of L.D. 2212 and its signing date were not read.

## 2027 status

**No 2027 pack. I could not confirm whether MRS has posted the 2027 booklet.**

* Searches run before the shared search budget ran out returned only 2026 Maine documents.
* MRS timing: the first 2026 edition is "Revised: October 2025". The
  [Maine Tax Alert of November 2025 (Vol. 35, Issue 15)](https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/ta_november2025_vol35_iss15.pdf)
  says "The 2026 Maine Withholding Tables for Individual Income Tax have been published" and points to
  `maine.gov/tax-return-forms/employment-tax-returns-2026`. A 2027 edition is therefore due about now.
* The 2027 counterpart of that page (`.../tax-return-forms/employment-tax-returns-2027`) and the
  counterpart booklet address (`.../inline-files/27_wh_tab_instr.pdf`) both returned errors on 2026-11-29,
  as did guessed addresses for October and November 2026 Tax Alerts. The 2026 page and every other
  maine.gov web page requested did load, which points to "not posted yet". It is not proof: the August
  2026 booklet file also returns an error although it exists.
* Check `maine.gov/revenue/tax-return-forms`, category "Employment Taxes", before any 2027 pay date.
* Enacted for 2027: the surcharge thresholds are indexed for inflation for tax years beginning on or
  after January 1, 2027 (rate sheet Note (1), Tax Alert). The rate brackets, standard deduction and
  personal exemption are indexed each year (the 2026 rate sheet cites its inflation factors). The 2027
  withholding numbers will differ from 2026 and cannot be derived from what was read.
* To finish 2027: read the 2027 booklet's percentage method page, add `ME/2027.js` with the allowance
  value, the two standard deduction rows, both schedules and the indexed surcharge thresholds, and add
  its three examples as tests. `formula.js` needs no change unless the steps change.
