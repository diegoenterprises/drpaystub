# North Dakota (ND) state income tax withholding

> **VERIFIED 2026-11-30.** Section 2 of the 2026 booklet (pp. 45-56) was read in full. Its annual tables equal the pack, and all 868 rows of its wage bracket tables (weekly, biweekly, semimonthly, monthly, daily; married filing jointly, head of household, single) are reproduced at the bracket midpoint with whole-dollar rounding.
>
> Note for a reviewer: the worked example on p. 46 ($1,800 weekly, single, $734.00 a year, $14.00 a week) does not follow from the 2026 table on p. 45 (it gives $701.51). The 2026 wage bracket table gives $14 for the $1,800-$1,825 row, which the module reproduces; the example's annual figure appears to be left over from an earlier year's threshold.


Status: DONE for 2026, with one verification caveat a reviewer must close: Section 2 of the State booklet (Forms W-4 for 2020 and after, pp. 45-56) could not be read with the session's fetch tool. The 2020-or-later tables were taken from the USDA NFC bulletin that transcribes them and were checked against two State documents. No 2027 guidance is published.

Research date: 2026-11-29. Module files: `services/tax-engine/states/ND/formula.js`, `2026.js`, `tests/states/ND.test.js`.

## Sources

| # | Document | Publisher | Revision | URL | What was read |
|---|----------|-----------|----------|-----|---------------|
| 1 | Income Tax Withholding Rates and Instructions, 2026 Calendar Year ("For wages paid in 2026") | North Dakota Office of State Tax Commissioner | 2026 edition (listed under 2025 on tax.nd.gov/forms) | https://www.tax.nd.gov/sites/www/files/documents/forms/individual/2026-iit/2026-income-tax-withholding-rates-booklet.pdf | Contents, p. 1 Introduction, pp. 2-3 Section 1 percentage method and example, pp. 4-5 Tables 1-8, p. 6 wage bracket instructions, pp. 7-20 wage bracket spot rows |
| 2 | North Dakota State Income Tax Withholding, bulletin NFC-26-1767646699 | USDA National Finance Center | Published August 5, 2026, effective Pay Period 13, 2026 | https://help.nfc.usda.gov/bulletins/2026/1767646699.htm | formula steps 1-9, five annual tables |
| 3 | Form ND-1ES 2026, Estimated Income Tax - Individuals, "2026 Tax Rate Schedules" | North Dakota Office of State Tax Commissioner | SFN 28709 (12-2025) | https://www.tax.nd.gov/sites/www/files/documents/forms/software-developer/individual-income-forms/28709-form-nd-1es-2026%20final.pdf | p. 2 schedules for all four filing statuses |
| 4 | Income Tax Withholding (web page) | North Dakota Office of State Tax Commissioner | page as of 2026-11-29 | https://www.tax.nd.gov/income-tax-withholding | which booklet is in force, no 2027 link |
| 5 | Guideline - Income Tax Withholding & Information Returns | North Dakota Office of State Tax Commissioner | Content Revised 12/2025 (Updated Format 4-2026) | https://www.tax.nd.gov/sites/www/files/documents/guidelines/business/it-withhold/income-tax-withholding-information-returns-guideline.pdf | withholding is based on the federal Form W-4; two methods |
| 6 | Forms page | North Dakota Office of State Tax Commissioner | page as of 2026-11-29 | https://www.tax.nd.gov/forms | lists "2026 Income Tax Withholding Rates and Instructions" under 2025 |
| 7 | "North Dakota Updates Withholding Methods for 2026" (news, background only) | Bloomberg Tax | 2026-01-06 | https://news.bloombergtax.com/payroll/north-dakota-updates-withholding-methods-for-2026 | thresholds apply to "all Forms W-4" |

How the documents were read: through the session's web fetch tool, which returns the PDF text through a summarizing model. Every figure in the pack was read at least twice with differently worded requests.

### The Section 2 limitation

The fetch tool exposes only the first 50,093 characters of the booklet's text, which end partway through p. 22 (wage bracket tables for pre-2020 forms). The tool's `offset` option reports "this page's text is 50093 characters long". Section 2 starts on p. 45. The 2025 edition at the State's other address is cut off the same way. A third-party PDF reader address was rejected by the tool. The State's withholding page, forms page, FAQ page, developer page and guideline do not restate Section 2.

What was read about Section 2 from the State booklet itself (p. 1 Introduction): "If withholding is based on a Form W-4 (Employee's Withholding Certificate for 2020 or later), or if a newly hired employee has not submitted a Form W-4, use the methods and tables in Section 2 of this booklet."

What is therefore not read from the State's own text: the Section 2 step list, the Section 2 per-payroll-period tables, and whatever Section 2 says about Form W-4 Step 2 (multiple jobs), Step 3 (dependents) and Step 4 amounts.

## What the official documents say

### Section 1, Percentage Method (Forms W-4 before 2020), booklet pp. 2-3

1. "Using the table below, find the amount of one withholding allowance for the applicable payroll period."
2. "Multiply the amount (from step 1) by the number of withholding allowances claimed on Form W-4."
3. "Subtract the result (in step 2) from the employee's gross wages for the payroll period."
4. Find the table for the payroll period and calculate the amount on the result in step 3 "using the Single Person or Married Person table, whichever applies. Round the result to the nearest whole dollar amount."

One withholding allowance, as printed: Weekly $97.00. Biweekly $194.00. Semimonthly $210.00. Monthly $420.00. Quarterly $1,268.00. Semiannually $2,525.00. Annually $5,050.00. Daily or Miscellaneous $19.00.

"Minimum withholding amount. If the withholding amount is less than $1.00, it does not have to be withheld."

Official example (p. 3): Form W-4 from before 2020, Single, two allowances, weekly wages $1,800. $1,800.00 - 2 x $97.00 = $1,606.00. Amount from Table 1, Single Person, rounded to the nearest whole dollar: $10.00.

### 2026 Percentage Method Tables 1-8 (booklet pp. 4-5)

Column heading: "If the amount of wages (after subtracting withholding allowances) is:". Table 8 divides the wages by the number of days in the payroll period. Rates are 1.95% and 2.50% in every table.

| Table | Payroll period | (a) SINGLE person (including head of household): not over / over | plus over second threshold | (b) MARRIED person: not over / over | plus over second threshold |
|---|---|---|---|---|---|
| 1 | Weekly | $1,108 / $4,970 | $75.31 | $1,106 / $3,241 | $41.63 |
| 2 | Biweekly | $2,216 / $9,940 | $150.62 | $2,212 / $6,482 | $83.27 |
| 3 | Semimonthly | $2,401 / $10,769 | $163.18 | $2,396 / $7,022 | $90.21 |
| 4 | Monthly | $4,802 / $21,538 | $326.35 | $4,792 / $14,044 | $180.41 |
| 5 | Quarterly | $14,406 / $64,613 | $979.04 | $14,375 / $42,131 | $541.24 |
| 6 | Semiannual | $28,813 / $129,225 | $1,958.03 | $28,750 / $84,263 | $1,082.50 |
| 7 | Annual | $57,625 / $258,450 | $3,916.09 | $57,500 / $168,525 | $2,164.99 |
| 8 | Daily or Miscellaneous | $222 / $994 | $15.05 | $221 / $648 | $8.33 |

Reading: not over the first figure, $0. Over the first but not over the second, 1.95% of the excess over the first. Over the second, the base shown plus 2.50% of the excess over the second.

Transcription check: in all 16 sub-tables each threshold equals the Table 7 threshold divided by the pay periods and rounded to the dollar, and each base equals 1.95% of the bracket width rounded to the cent. A test repeats this.

### Forms W-4 for 2020 or later: NFC bulletin NFC-26-1767646699

Steps (after NFC's own pre-tax adjustments): multiply by the pay dates in the year to get gross annual wages. For a pre-2020 W-4 only, subtract the number of exemptions times $5,050. "If the employee has submitted a Federal W-4 form dated 2020 or later, apply the gross annual wages" to the tables. Divide the annual amount by the pay dates "and round to the nearest dollar". Add any additional amount elected by the employee.

| NFC table | $0 up to | 1.95% up to | then |
|---|---|---|---|
| Prior to 2020 W-4: Single (including Head of Household) | $57,625 | $258,450 | $3,916.09 + 2.50% |
| Prior to 2020 W-4: Married | $57,500 | $168,525 | $2,164.99 + 2.50% |
| 2020 or later W-4: Single (Including Married Filing Separate) | $57,625 | $258,450 | $3,916.09 + 2.50% |
| 2020 or later W-4: Married Filing Jointly (Including Married) | $57,500 | $168,525 | $2,164.99 + 2.50% |
| 2020 or later W-4: Head of Household | $78,475 | $289,675 | $4,118.40 + 2.50% |

NFC also states that no State certificate exists, and that an employee with no W-4 defaults to Single.

### Check of the NFC tables against State documents

1. The two pre-2020 NFC tables equal the State booklet's Table 7 exactly, so NFC transcribed this booklet.
2. The 2020-or-later Single and Married tables are the same figures as Table 7. Bloomberg Tax (2026-01-06) describes the thresholds as $57,625 for single and $57,500 for married employees "in both percentage methods covering all Forms W-4".
3. All three 2020-or-later tables equal the State's 2026 Form ND-1ES tax rate schedules with a constant added to both thresholds, and the same base amount to the cent:

| Withholding table | ND-1ES 2026 schedule | Schedule thresholds | Shift | Withholding thresholds | Base in both |
|---|---|---|---|---|---|
| Single | Single | $49,575 / $250,400 | $8,050 | $57,625 / $258,450 | $3,916.09 |
| Married | Married filing separately | $41,400 / $152,425 | $16,100 | $57,500 / $168,525 | $2,164.99 |
| Head of household | Head of household | $66,400 / $277,600 | $12,075 | $78,475 / $289,675 | $4,118.40 |

The head-of-household table, which appears only in the NFC bulletin, therefore has the State's own bracket width and base amount. The three shifts are in the ratio 2 : 4 : 3, like the federal standard deductions for single, joint and head of household filers (observation only).

## Formula as implemented

Common: `certificate.exempt: true` returns zero. The result is rounded to the nearest whole dollar, half up. `certificate.additionalWithholdingCents` is added after rounding.

Form W-4 for 2020 or later (`certificate.w4Version: "2020+"`, the default):

1. No allowances are subtracted.
2. Single table (wizard single and marriedSeparate) or Married table (wizard marriedJoint): the State's Table 1-8 for the payroll period, applied to the period wages. A wage exactly equal to a threshold stays in the lower row, as the printed wording says.
3. Head of household: annual wages = period wages x pay periods. Apply the annual head-of-household table. Divide by the pay periods.

Form W-4 before 2020 (`certificate.w4Version: "pre2020"`):

1. Subtract `certificate.allowances` x the allowance amount for the payroll period.
2. Apply the State's Table 1-8 for the payroll period. `table: "married"` uses (b). Anything else uses (a), which includes head of household.

Why head of household is annualized while Single and Married use period tables: the State's per-period tables for Single and Married were read from the booklet, and they reproduce the State's wage bracket tables exactly. The per-period head-of-household tables are in the unread Section 2. Rather than derive them, the module uses the annual table through the NFC method. The two methods differ by at most $1 per pay period in rare rounding cases (a test sweeps this).

## Rounding

"Round the result to the nearest whole dollar amount" (booklet p. 3). NFC: "round to the nearest dollar". The State's own wage bracket table prints $1 where the percentage method gives $0.58, so amounts under $1.00 are rounded like any other amount and are not zeroed. The "less than $1.00 does not have to be withheld" sentence is permissive.

## Default certificate mapping (wizard facts only)

The wizard employee is treated as having a federal Form W-4 for 2020 or later (the booklet's Section 2 method). This is the assignment's instruction and also the booklet's rule for a new hire with no W-4.

| Wizard filing status | Table | Why |
|---|---|---|
| single | Single | W-4 Step 1(c) box |
| marriedSeparate | Single | NFC: "Single (Including Married Filing Separate)" |
| marriedJoint | Married | NFC: "Married Filing Jointly (Including Married)", Step 2 not checked |
| headOfHousehold | Head of household | NFC: separate table for 2020-or-later forms |

Dependents and the age-65/blind count are not used. The NFC formula applies gross annual wages straight to the table for a 2020-or-later form, with no dependent or credit step. Whether the State's Section 2 text uses Form W-4 Step 3 or Step 4 amounts could not be read. The wizard does not collect those amounts in any case.

Note on the Married table: its zero bracket ($57,500 a year) is lower than the Single table's ($57,625) because it is built on the married-filing-separately schedule. That is how the State and NFC print it.

Certificate keys a caller may pass: `w4Version` ("2020+" or "pre2020"), `table` ("single", "married", "headOfHousehold"), `allowances`, `additionalWithholdingCents`, `exempt`.

## Mid-year changes in 2026

None found. The State's withholding page links one booklet, the 2026 edition. The NFC bulletin dated August 5, 2026 (effective Pay Period 13, 2026) carries the same figures as the booklet's Table 7, so its date is NFC's own implementation date, not a second State table.

## Tests

`tests/states/ND.test.js`: 30 tests. The official example. Fourteen spot values from the State's wage bracket tables (0-allowance column, Single and Married, weekly and biweekly, low rows and last rows), asserted exactly at the midpoint of the wage line and within $1 across the line. One or more rows from each of Tables 1-8. Pre-2020 forms with allowances. Head of household on a 2020-or-later form at seven frequencies, worked from the NFC steps. Structure checks (Tables 1-6 and 8 against Table 7. NFC tables against Table 7 and Form ND-1ES). NFC annualized cross-check within $1. Wizard-only default mapping for all four filing statuses.

## Not verified / open questions

1. Section 2 of the booklet (pp. 45-56) was not read. A person should open the PDF and confirm: (a) the Section 2 annual tables equal the three 2020-or-later tables above, (b) the Section 2 Single and Married period tables equal Tables 1-8, (c) the printed head-of-household period tables, so they can replace the annualized calculation, and (d) whether Section 2 adjusts for Form W-4 Step 2, Step 3 or Step 4 amounts.
2. Wage bracket tables for pre-2020 forms with one or more allowances do not match the percentage method. I transcribed 12 rows (Single and Married, weekly and biweekly). In the columns for 1 to 10 allowances, 120 of 120 cells equal the percentage method at the midpoint of the wage line with an allowance of $4,300 a year ($82.69 a week, $165.38 biweekly). Only 34 of 120 match with the $5,050 a year ($97 / $194) printed in the percentage method step 1 and used by NFC. Example: SINGLE weekly 1,500-1,525 prints 8, 6, 5, 3, 1, 0 for 0 to 5 allowances. The percentage method with $97 gives 8, 6, 4, 2, 0, 0. The 0-allowance column matches in 12 of 12 rows and is unaffected. The module follows the percentage method as printed. This affects only callers that pass a pre-2020 certificate with allowances, never the wizard default.
3. The printed allowance amounts are not all $5,050 divided by the pay periods: Monthly prints $420.00 (5,050 / 12 = 420.83) and Quarterly prints $1,268.00 (5,050 / 4 = 1,262.50). Both were read twice with the same result and are used as printed. Worth a visual check of p. 3.
4. No State statute or session law was searched for 2027 changes after the session's search budget ran out.

## 2027 status

Not published. No `2027.js` was written.

* The State's withholding page (https://www.tax.nd.gov/income-tax-withholding) links only the 2026 booklet on 2026-11-29 and does not mention 2027. The forms page and the software developer page have no 2027 withholding document.
* North Dakota's thresholds change every year (2025 single and married zero brackets were $55,975 and $55,488 per Bloomberg Tax, against $57,625 and $57,500 for 2026), so 2027 figures cannot be carried forward or estimated.
* No enacted 2027 rate or bracket change was found in the documents read. Statutes were not searched.
* Timing: the 2026 booklet is listed under 2025 on the State's forms page, Form ND-1ES 2026 is dated 12-2025, and Bloomberg Tax reported the 2026 methods on January 6, 2026. Expect the 2027 booklet in late December 2026 or the first days of January 2027.

Reviewer action: check the State's withholding page again in late December 2026 and add `2027.js` from the 2027 booklet before the first 2027 pay date.
