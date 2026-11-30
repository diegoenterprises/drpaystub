# Georgia (GA) - state income tax withholding

> **VERIFIED 2026-11-30.** The 2026 Employer's Tax Guide (revised September 2026) was read in full: Tables E and F (pp. 51-52) give 4.99%, standard deduction $30,000 married filing jointly and $15,000 single, head of household or married filing separately, $5,000 per dependent; both worked examples ($27.03 and $0.00) are reproduced and are tests.


Certified 2026-11-29. Status: **DONE with a verification gap.** Every number in the rule packs is stated by the
Georgia Department of Revenue in a document read on 2026-11-29. The gap: the guide's wage-bracket tables and its
percentage-method Tables E and F could not be read, so the formula has not been compared with a printed table row
and the Georgia tests are hand-computed. Details under "What is not verified".

Files: `services/tax-engine/states/GA/formula.js`, `2026.js` (two packs), `tests/states/GA.test.js`. No `2027.js`.

## Sources (all fetched on 2026-11-29)

Georgia Department of Revenue:

| # | Document | Revision | URL | Read | Used for |
|---|----------|----------|-----|------|----------|
| 1 | Employer's Withholding Tax Guide 2026 | REVISED: September 2026 | https://dor.georgia.gov/document/document/2026-employers-tax-guide-updated-september-2026/download | pp. 1-23 of about 54 | HB 463 changes (p. 3), methods and bonuses (pp. 14-15), Form G-4 rules (pp. 15-17), contents page |
| 2 | Employer's Withholding Tax Guide 2026 | REVISED: June 2026 | https://dor.georgia.gov/document/document/2026-employers-tax-guide-updated-june-2026/download | pp. 1-23 | Same p. 3 statements; first edition with the revised formula |
| 3 | Employer's Withholding Tax Guide 2026 | REVISED: December 2025 | https://dor.georgia.gov/document/document/2026-employers-tax-guide/download | pp. 1-19 | Rate in force from January 1, 2026 (p. 3), methods (pp. 12-14) |
| 4 | Form G-4, Employee's Withholding Allowance Certificate | Rev. 06/03/26 | https://dor.georgia.gov/document/form/tsdemployeeswithholdingallowancecertificateg-4pdf/download | whole form | Marital status letters, allowance lines, worksheet amounts |
| 5 | Employer's Withholding Tax Guide 2025 | cover "April 2025 REVISED" (posted as updated June 2025) | https://dor.georgia.gov/document/document-document/2025-employers-tax-guide-updated-june-2025/download | p. 3 | Standard deductions and dependent deduction before HB 463 |
| 6 | Employer's Tax Guide 2024 | REVISED: May 2024 | https://dor.georgia.gov/document/document/2024-employers-tax-guide/download | p. 3 | Origin of the $12,000 / $24,000 deductions, $4,000 dependent deduction, end of age-65/blind deductions |
| 7 | Employer's Tax Guide index page | page as of 2026-11-29 | https://dor.georgia.gov/employers-tax-guide | whole page | Lists the 2026 guide (updated September 2026) as the newest; no 2027 guide |

Cross-checks (federal payroll providers) and other sources:

| # | Document | Date | URL | Used for |
|---|----------|------|-----|----------|
| 8 | USDA NFC bulletin NFC-26-1784643404, Georgia State Income Tax Withholding | Published July 21, 2026; effective Pay Period 13, 2026 | https://help.nfc.usda.gov/bulletins/2026/1784643404.htm | New amounts and the annualized formula steps |
| 9 | USDA NFC bulletin NFC-25-1751391155, Georgia State Income Tax Withholding | Published July 31, 2025; effective Pay Period 14, 2025 | https://help.nfc.usda.gov/bulletins/2025/1751391155.htm | Amounts and steps in force until HB 463 |
| 10 | DOI Interior Business Center, Tax Changes Implemented Pay Period 2026-15 | July 16, 2026 | https://ibc.doi.gov/node/685 | "The state income tax withholding formula has changed effective May 11, 2026." |
| 11 | Governor's press release on signing HB 463 | May 11, 2026 | https://gov.georgia.gov/press-releases/2026-05-11/gov-kemp-signs-legislation-lowering-taxes-and-supporting-economic-growth | Signing date; "provisions for further annual reductions of the state income tax rate" |
| 12 | EY Tax News 2026-1249 and 2026-1294 (secondary) | June 10 and June 17, 2026 | https://taxnews.ey.com/news/2026-1249-georgia-law-lowers-individual-personal-income-tax-rate-retroactive-to-january-1-2026 , https://taxnews.ey.com/news/2026-1294-georgia-department-of-revenue-releases-revised-withholding-formula-reflecting-lower-income-tax-rate-for-2026 | Future reductions as described by EY |
| 13 | BDO, Georgia Enacts Income Tax Reduction Bill (secondary) | June 5, 2026 | https://www.bdo.com/insights/tax/georgia-enacts-income-tax-reduction-bill | Future reductions depend on revenue targets |
| 14 | Bloomberg Tax (secondary) | June 9, 2026 | https://news.bloombergtax.com/payroll/georgia-reduces-withholding-rate-creates-tip-ot-deductions | Department announced the revised guide on June 8, 2026 |
| 15 | Bloomberg Tax (secondary) | January 2, 2026 | https://news.bloombergtax.com/daily-tax-report-state/georgia-dor-publishes-updated-employers-withholding-tax-guide | Publication timing of the December 2025 edition |

## Official numbers for wages paid in 2026

| Item | January 1 - May 10, 2026 | From May 11, 2026 (HB 463) |
|------|--------------------------|-----------------------------|
| Flat rate | 5.19% | 4.99% |
| Standard deduction: Single; Head of Household; Married Filing Separate or Married Filing Joint with both spouses working | $12,000 | $15,000 |
| Standard deduction: Married Filing Joint, one spouse working | $24,000 | $30,000 |
| Each dependent allowance / Georgia adjustments allowance | $4,000 | $5,000 |

What the Department's documents say:

* Source 3, p. 3: "The income tax rate remains a flat rate of 5.19%." "Employers must withhold at the rate of 5.19%."
* Source 5, p. 3: "Georgia standard deductions have increased to $24,000 for taxpayers filing Married Filing Joint and
  $12,000 for Single, Head of Household, and Married Filing Separate taxpayers." "The dependent deduction was raised
  from $3000 to $4000." The changes section of source 3 mentions neither amount, only that the rate "remains"
  5.19%.
* Source 1, p. 3: "The following changes are effective upon signature of HB 463, but retroactive to taxable years
  beginning on or after January 1, 2026:" "The income tax rate has been reduced from a flat rate of 5.19% to a flat
  rate of 4.99%." "Note: Employers must continue to withhold at the rate of 5.19% before the effective date of the
  change and can begin withholding at the new rate of 4.99%, starting May 11, 2026." "Georgia standard deductions
  have increased to $30,000 for taxpayers filing Married Filing Jointly and $15,000 for Single, Head of Household,
  and Married Filing Separate taxpayers." "The dependent deduction was raised from $4,000 to $5,000."
* Source 4: worksheet line B, "Single/Head of Household $15,000", "Married Filing Joint $30,000", "Married Filing
  Separate $15,000"; line H, "Divide the Amount on Line G by $5,000."
* Sources 8, 9 and 10 give the same old and new amounts. They assign the single-size deduction to married
  employees filing separately or filing jointly with both spouses working, and the joint-size deduction to married
  employees filing jointly with one spouse working.

## The formula in plain steps

The Department allows two methods (source 1, pp. 14-15): the withholding tax tables "found on pages 31-50" or the
percentage method. "The tax tables calculate withholding tax based on an income range." "The percentage method
calculates withholding tax based on a specific dollar amount." "As a result, tax amounts derived from one method
will differ slightly from those derived from the other." The module implements the percentage method in the
annualized form published by NFC (source 8):

1. Annual wages = wages for the pay period x pay periods per year.
2. Subtract the standard deduction for the Form G-4 marital status letter.
3. Subtract the allowance amount x (dependent allowances + Georgia adjustments allowances).
4. Multiply the result (not below zero) by the flat rate.
5. Divide by the pay periods per year.

Rounding: none of the readable pages gives a rule. The module rounds the per-period amount to the nearest cent, half
up (contract default).

Bonuses: "For tax year 2026, bonuses and other compensation are subject to Georgia withholding at the applicable
income tax rate in effect at the time the compensation is paid." (source 1, pp. 14-15). The module follows the
contract's aggregate method: supplemental pay is part of `periodWagesCents`.

## Default certificate mapping

Form G-4 (Rev. 06/03/26), line 3:

| Letter | Form wording | Wizard filing status mapped to it |
|--------|--------------|-----------------------------------|
| A | Single | `single` |
| B | Married Filing Separate or Married Filing Joint, both spouses working | `marriedSeparate` |
| C | Married Filing Joint, one spouse working | `marriedJoint` (contract policy: one job in the household) |
| D | Head of Household | `headOfHousehold` |

* Line 4, dependent allowances = wizard `dependents`.
* Line 5, Georgia adjustments allowance (worksheet line H) = 0.
* Line 6, additional withholding = 0. Line 8, exempt = no.
* `age65OrBlindCount` is not used: Form G-4 has no such allowance, and the 2024 guide (source 6, p. 3) says "The
  additional deductions for taxpayers who are over age of 65 and/or blind have been eliminated."
* There is no personal allowance for the employee or spouse (source 6, p. 3: "Effective January 1, 2024, personal
  exemptions have been eliminated.").

Certificate keys accepted by `compute`: `maritalStatus` ("A" to "D"), `dependentAllowances`, `additionalAllowances`,
`additionalWithholdingCents`, `exempt`. The letters follow the 06/03/26 revision of the form for both packs.

The Department's fallback when an employee files no Form G-4 is "single with zero allowances" (sources 1 and 4). The
module does not apply that fallback; it uses the wizard facts as above.

## What is not verified

1. **Tables E and F and the wage-bracket tables were not read.** The contents page of source 1 lists "TAX TABLE 31",
   "PERCENTAGE METHOD for EMPLOYEE WITHHOLDING 51", "TABLE E 51", "TABLE F 52". The fetch tool returned text only
   through p. 23 of sources 1 and 2 and p. 19 of source 3 for these PDFs, on every attempt. The legislature's bill
   text for HB 463 was also unreadable (the site returned a script-only page and a binary file).
2. **Consequence.** The annual amounts are the Department's own, and (wages - per-period deduction - per-period
   allowances) x rate is the same arithmetic as the annualized form, so the only possible difference is the rounding
   of the per-period entries in Tables E and F. If those entries are the annual amounts divided by the pay periods
   and rounded to the cent, each entry is off by at most half a cent, which changes the tax by at most 0.025 cent per
   entry used (rate x half a cent): the final cent can differ only in rare cases. Coarser rounding in the printed
   tables would scale as rate x rounding difference. A third-party page that says it transcribes the June
   2026 tables (taxexperttoday.com, not official, not used) shows cent-rounded quotients, for example weekly $288.46 /
   $576.92 and $96.15 per allowance.
3. **Tests are hand-computed.** The readable pages contain no worked withholding example, so
   `tests/states/GA.test.js` pins the Department's parameters and hand-computed results of the five steps. It does not
   contain an official table row. This falls short of the contract's test rule and is the reason for the gap label.
4. **What a reviewer with the PDF should check** (about ten minutes): source 1, p. 51 (Table E: standard deduction
   per pay period by marital status), p. 52 (Table F: allowance per pay period), any rounding sentence and the
   daily pay-period basis on those pages, and two or three rows of the tables on pp. 31-50; source 3, pp. 46-47, for
   the January 1 - May 10 pack.
5. **What changed between the June and September 2026 editions** was not identified. The p. 3 statements are
   identical in both.
6. **The switch date.** The Department's wording is permissive ("can begin ... starting May 11, 2026"). The revised
   guide was announced on June 8, 2026 (source 14), NFC switched in Pay Period 13 and the Interior Business Center in
   Pay Period 2026-15. A real pay stub dated between May 11 and the employer's system update may show the 5.19%
   formula. The pack boundary is May 11, 2026, the first date the Department allows.

19 tests in `tests/states/GA.test.js`; `node --test tests/states/GA.test.js` and
`node scripts/check-state-module.js GA` pass.

## Mid-year changes in 2026

One. HB 463 ("The Georgia Economic Growth and Tax Relief Act of 2026") was signed on May 11, 2026. `2026.js` exports
two complete packs with `effectiveFrom` 2026-01-01 and 2026-05-11. HB 463 also created Georgia subtractions for
qualified overtime and cash tips; source 1 says reporting those amounts "does not, by itself, reduce Georgia income
tax withholding", so they do not enter the formula.

## 2027 status

* **Not published.** The Department's guide index (source 7) lists the 2026 guide updated September 2026 as the
  newest edition and no 2027 guide. No `2027.js` is provided.
* **Enacted for later years.** HB 463 contains "provisions for further annual reductions of the state income tax
  rate" (source 11). Secondary sources describe them as 0.125 percentage points a year down to 3.99% (source 12) and
  as depending on the state meeting revenue targets, with the advice not to assume a decrease for tax years
  beginning January 1, 2027 (source 13). The statute text and any determination for 2027 were not read, so the 2027
  rate (4.99% or lower) is not confirmed. The standard deductions and dependent amount set by HB 463 are not
  described as changing in 2027.
* **Other 2027 items in source 1** concern reporting only: "Beginning in 2027, the G-7 forms will be updated" to
  collect overtime and tip totals.
* **Usual timing.** The 2026 guide is dated December 2025; source 15 (January 2, 2026) describes it as current as
  of January 1, 2026. Expect the 2027 guide in late December 2026 or early January 2027; read its p. 3 for the rate
  before any wages paid in 2027 are computed.
