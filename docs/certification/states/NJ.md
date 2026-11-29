# New Jersey (NJ) - state income tax withholding, wages paid in 2026

Status: DONE. Researched and implemented 2026-11-29.

Files: `services/tax-engine/states/NJ/formula.js`, `services/tax-engine/states/NJ/2026.js`,
`tests/states/NJ.test.js`. No `2027.js` (see "2027 status").

## Sources

All read on 2026-11-29 through the WebFetch tool (PDF text extraction; the files were not
downloaded). The percentage tables were read twice, from two different nj.gov URLs of the
same document, and the two readings agree on every row.

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | Tables for Percentage Method of Withholding ("Withholding Rates and Tables") | NJ Division of Taxation | Header: "Applicable to Wages, Salaries, and Commissions Paid on and after October 1, 2020"; no revision date printed | https://nj.gov/treasury/taxation/pdf/withholdingtables.pdf (same document: https://www.nj.gov/njbonds/treasury/taxation/pdf/NJWithholdingRateTablesPercentageMethod.pdf) | Every table row and allowance value in the rule pack |
| 2 | Form NJ-WT, New Jersey Income Tax Withholding Instructions | NJ Division of Taxation | September 2025 | https://www.nj.gov/treasury/taxation/pdf/current/njwt.pdf | pp. 10-11 (Form NJ-W4, supplemental wages), p. 24 (which rate table, allowance values, steps, wage rounding) |
| 3 | Form NJ-W4, Employee's Withholding Allowance Certificate | NJ Division of Taxation | (1-21) | https://nj.gov/treasury/taxation/pdf/current/njw4.pdf | Line 2 filing status boxes, Line 3 wage chart letter, Line 4 allowances, Line 6 exemption |
| 4 | Payroll Tax Filing Information | NJ Division of Taxation | Last updated 05/27/25 | https://nj.gov/treasury/taxation/businesses/payroll/payroll-filinginfo.shtml | Shows which NJ-WT and rate-table PDFs are in force |
| 5 | Supplemental NJ-WT, Supplemental Withholding Tables (wage-bracket tables) | NJ Division of Taxation | January 1, 2018; "Effective on and after January 1, 2005" | https://nj.gov/treasury/taxation/pdf/current/njwtsp.pdf | Rate A (pp. 1-2) and Rate B (pp. 9-11) weekly wage-bracket rows used as test spot values |
| 6 | 2020 Income Tax Rate and Withholding Instruction for Income Between $1 Million and $5 Million | NJ Division of Taxation | Last updated 04/08/25 | https://www.nj.gov/njbonds/treasury/taxation/git2020taxrate.shtml | History of the top withholding rate |
| 7 | TAXES 21-13, New Jersey State Income Tax Withholding | USDA National Finance Center | Published March 9, 2021 | https://www.nfc.usda.gov/Publications/HR_Payroll/Taxes/Bulletins/2021/TAXES-21-13.htm | Cross-check of the annual tables only |
| 8 | NJ-WT (R-9, 12/08), 2009 edition | NJ Division of Taxation | January 1, 2009 | https://www.nj.gov/treasury/taxation/pdf/other_forms/git-er/07njwt.pdf | Historical: wording of the steps and worked examples (old constants, not used as test values) |
| 9 | Latest News and Updates | NJ Division of Taxation | Items through 11/20/2026 | https://nj.gov/treasury/taxation/whatsnew.shtml | Checked for 2026 withholding changes (none) |
| 10 | ICYMI: Governor Sherrill Signs FY 2027 Appropriations Act | NJ Department of the Treasury | Press release, July 1, 2026 | https://nj.gov/treasury/news/2026/07012026.shtml (list: https://nj.gov/treasury/news.shtml) | 2027 status: no income tax rate or bracket change in the FY 2027 budget |

Revision in force for 2026: NJ-WT September 2025 plus the percentage tables of source 1.
Source 1 still carries its October 1, 2020 header, but its rows show 11.8% on wages over
$1,000,000 a year and no 21.3% rate. The 21.3% rate applied only to the rest of 2020
(source 6); the National Finance Center records the change from 21.3% to 11.8% in early
2021 (source 7). The tables have not changed since then.

## Formula (NJ-WT p. 24)

1. Multiply the value of one withholding allowance for the payroll period by the number of
   allowances on Form NJ-W4 Line 4.
2. Subtract that amount from the period's wages. The result is wages subject to withholding.
3. Find the amount to withhold in the percentage table for the payroll period and the
   employee's rate table.

NJ-WT p. 24 also points to the Supplemental Withholding Tables (wage-bracket tables, source 5)
for wages within their range and to the rate tables for all other wage amounts. The module
always uses the percentage method. Inside a wage bracket the two methods can differ by up to
half the bracket width times the marginal rate, because the wage-bracket table prints one
amount per bracket.

Allowance values (NJ-WT p. 24 and source 1): weekly $19.20, biweekly $38.40, semimonthly
$41.60, monthly $83.30, quarterly $250, semiannual $500, annual $1,000, daily or
miscellaneous $2.70.

Which rate table (NJ-WT p. 24, Form NJ-W4):

| Form NJ-W4 | Rate table |
|------------|-----------|
| Line 2 box 1 Single | A |
| Line 2 box 3 Married/Civil Union Partner Separate | A |
| Line 2 box 2 Married/Civil Union Couple Joint, Line 3 blank | B |
| Line 2 box 4 Head of Household, Line 3 blank | B |
| Line 2 box 5 Qualifying Widow(er)/Surviving Civil Union Partner, Line 3 blank | B |
| Line 3 completed (wage chart letter A-E) | The letter the employee entered |

Annual tables (allowance $1,000). Each row is "over the amount: base + rate of the excess".

| Rate A | Rate B | Rate C | Rate D | Rate E |
|--------|--------|--------|--------|--------|
| $0: 1.5% | $0: 1.5% | $0: 1.5% | $0: 1.5% | $0: 1.5% |
| $20,000: $300 + 2.0% | $20,000: $300 + 2.0% | $20,000: $300 + 2.3% | $20,000: $300 + 2.7% | $20,000: $300 + 2.0% |
| $35,000: $600 + 3.9% | $50,000: $900 + 2.7% | $40,000: $760 + 2.8% | $40,000: $840 + 3.4% | $35,000: $600 + 5.8% |
| $40,000: $795 + 6.1% | $70,000: $1,440 + 3.9% | $50,000: $1,040 + 3.5% | $50,000: $1,180 + 4.3% | $100,000: $4,370 + 6.5% |
| $75,000: $2,930 + 7.0% | $80,000: $1,830 + 6.1% | $60,000: $1,390 + 5.6% | $60,000: $1,610 + 5.6% | $500,000: $30,370 + 9.9% |
| $500,000: $32,680 + 9.9% | $150,000: $6,100 + 7.0% | $150,000: $6,430 + 6.6% | $150,000: $6,650 + 6.5% | $1,000,000: $79,870 + 11.8% |
| $1,000,000: $82,180 + 11.8% | $500,000: $30,600 + 9.9% | $500,000: $29,530 + 9.9% | $500,000: $29,400 + 9.9% | |
| | $1,000,000: $80,100 + 11.8% | $1,000,000: $79,030 + 11.8% | $1,000,000: $78,900 + 11.8% | |

The rule pack holds all eight period tables for all five rates exactly as printed.

### Period tables are applied as printed

New Jersey prints a table for each payroll period. They are not exact fractions of the
annual table, so the module looks up the period table instead of annualizing:

* Row starts are rounded to whole dollars (weekly $385 = $20,000 / 52).
* Rates A, B and E print whole-dollar base amounts for biweekly, monthly and (A and E)
  semimonthly periods, for example biweekly Rate A "$12.00 + 2.0%" where $300 / 26 is $11.54.
* Semimonthly Rate B prints $12.50, $37.50, $59.99, $76.25, $254.19, $1,275.00, $3,338.00.
* Monthly Rate C prints $535.85 on the row over $12,500 (the annual base / 12 is $535.83).
* Monthly Rate E prints "over $1,667 but not over $2,916" and then "over $2,917". The pack
  stores the $2,917 row start, so a wage between $2,916 and $2,917 falls in the lower row.
* The Daily or Miscellaneous table is the annual table divided by 365.

A script compared every transcribed row with the annual table divided by the pay periods.
Only the printed values listed above differ by more than whole-dollar rounding.

Row boundaries: rows read "over X but not over Y", so a wage exactly equal to X is taxed in
the row below X.

### Rounding

NJ-WT p. 24: "Wage amounts may be rounded to the nearest dollar for these calculations."
This is optional and is not applied; wages are used to the cent. NJ-WT gives no rounding rule
for the tax. The per-period amount is rounded to the nearest cent, half up.

## Default certificate (wizard facts only)

| Wizard status | NJ-W4 Line 2 | Rate table | Allowances (Line 4) |
|---------------|--------------|-----------|---------------------|
| single | box 1 Single | A | 1 + dependents + age 65 / blind count |
| marriedJoint | box 2 Married/Civil Union Couple Joint | B (Line 3 blank) | 2 + dependents + age 65 / blind count |
| marriedSeparate | box 3 Married/Civil Union Partner Separate | A | 1 + dependents + age 65 / blind count |
| headOfHousehold | box 4 Head of Household | B (Line 3 blank) | 1 + dependents + age 65 / blind count |

Why:

* The rate table mapping is the NJ-W4 / NJ-WT rule for an employee who does not use the wage
  chart.
* Married filing jointly is treated as one job in the household, so the wage chart (meant
  for two earners with combined wages over $50,000) is not used and the spouse allowance is
  claimed.
* Form NJ-W4 Line 4 is a single number with no worksheet. NJ-WT calls it "the number of
  exemptions the employee claimed". The contract's default policy was applied: 1 for the
  employee, 1 for the spouse (joint), 1 per dependent, 1 per age-65 / blind exemption. Each
  is worth one allowance of the same value.

Certificate keys accepted: `rateTable` ("A" to "E", the Line 3 letter), `filingStatusBox`
(1 to 5; selects Rate A or B when no `rateTable` is given), `allowances`,
`additionalWithholdingCents` (Line 5), `exempt` (Line 6).

## Tests

`tests/states/NJ.test.js`, 18 tests:

* Printed rows of every period table: a wage a round amount above a row start must return
  the printed base plus the printed percentage of the excess (weekly A to E, biweekly,
  semimonthly, monthly, quarterly, semiannual, annual, daily).
* The printed irregular values (semimonthly Rate B, monthly Rate C, monthly Rate E).
* NJ-WT steps with allowances; row-boundary behaviour.
* Forty values from the Rate A and thirty from the Rate B weekly wage-bracket tables
  (Supplemental NJ-WT pp. 1-2 and 9-11), asserted within $0.10 at the bracket midpoint. The
  wage-bracket tables print one amount per bracket to the nearest 10 cents. Their rows stop
  below the wage levels where the 2018 and 2020 rate changes apply, so they still match.
* Four wizard-only tests, the default certificate mapping and the Line 2 box rule.

## Not verified / open questions

* NJ-WT p. 25 "Examples of Percentage Method Calculations" is an image in the PDF. No text
  could be extracted, so the official worked examples of the current edition were not read.
  The 2009 edition's examples are readable but use older rounded constants ($384, $5.76,
  $15.28) and differ from the current tables by about a cent, so they are not used as tests.
* The percentage tables print no revision date. Their header still says October 1, 2020.
* Form NJ-W4 has no allowance worksheet. The allowance default is a policy choice.
* NJ-WT does not say what to withhold when an employee gives no NJ-W4. The 2009 edition
  used the federal W-4 marital status (Single to Rate A, Married to Rate B).
* Supplemental wages paid separately from regular wages are withheld without allowances
  (NJ-WT p. 11). The module computes one aggregate payment and does not model that case.
* `node scripts/check-state-module.js NJ` prints one warning: a $65,000 salary paid daily
  withholds $2,857 a year against $2,259 on the other frequencies. This is the printed
  Daily or Miscellaneous table (annual table / 365) applied to 260 pay days. It is the
  official table for a daily payroll period.
* Statutes and session laws were not searched (the session's web search budget ran out).

## Mid-year changes in 2026

None found. The Division's "Latest News and Updates" list (items through 11/20/2026) has no
item on Gross Income Tax rates, withholding tables, NJ-WT or NJ-W4. One pack with
`effectiveFrom: "2026-01-01"` covers the year.

## 2027 status

* No 2027 withholding tables or revised NJ-WT were published as of 2026-11-29
  (https://nj.gov/treasury/taxation/whatsnew.shtml,
  https://nj.gov/treasury/taxation/businesses/payroll/payroll-filinginfo.shtml).
* New Jersey does not issue yearly tables. It reissued them in 2018 and 2020 when the law
  changed the top rates. The percentage tables are open-ended ("paid on and after") and
  were last changed when the 21.3% rate ended after 2020 (sources 6 and 7). They stay in
  force for wages paid in 2027 unless the Division issues new ones.
* No enacted 2027 rate or threshold change was found. The Treasury release on the signed
  FY 2027 Appropriations Act (July 1, 2026) mentions no Gross Income Tax rate or bracket
  change and says the budget raises no taxes on individual New Jerseyans. Its income tax
  item is a larger Child Tax Credit for tax years 2026 to 2028, which does not affect
  withholding. The Division's 2026 notices contain nothing on withholding. Session laws
  were not searched.
* `2027.js` was not written, because nothing 2027-specific is published and the tables are
  set by the Division, not by statute. If the 2026 pack is carried forward, re-check the two
  Division pages above before the first 2027 payroll.
