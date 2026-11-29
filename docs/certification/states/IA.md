# Iowa (IA) state income tax withholding

Status: **DONE for 2026. 2027 pack written with one flagged number (head-of-household deduction).**
Certified on 2026-11-29. Files: `services/tax-engine/states/IA/formula.js`, `2026.js`, `2027.js`, `tests/states/IA.test.js`.

## Sources read in this session

| # | Document | Publisher | Revision | URL | What was read |
|---|----------|-----------|----------|-----|---------------|
| 1 | Iowa Individual Income Tax Withholding Formula, for taxable wages paid beginning January 1, 2026 ("Withholding Formula and Instructions") | Iowa Department of Revenue | Released November 2025 | https://revenue.iowa.gov/media/53/download?inline | Whole document: Steps 1-4, Step 1A and 1B deduction tables, pay-period table, "Pay period not provided", Examples 1-10. Read three times with different questions. |
| 2 | 2026 Withholding Tax Information (index page) | Iowa Department of Revenue | 2026 page | https://revenue.iowa.gov/taxes/tax-guidance/withholding-tax/iowa-withholding-tax-information/2026-withholding-tax-information | "Effective January 1, 2026 - December 31, 2026". Links to the formula, the table instructions and the tables. |
| 3 | 2026 IA W-4, Employee Withholding Allowance Certificate | Iowa Department of Revenue | 44-019a (11/13/2025), instructions 44-019b / 44-019c (11/13/2025) | https://revenue.iowa.gov/media/4324/download?inline | Step 1 filing status, lines 1-8, instructions. |
| 4 | IDR Issues New Income Withholding Tax Tables for 2026 (press release) | Iowa Department of Revenue | November 3, 2025 | https://revenue.iowa.gov/press-release/2025-11-03/idr-issues-new-income-withholding-tax-tables-2026 | Whole release. |
| 5 | Impact of One Big Beautiful Bill Act on Employee Withholding | Iowa Department of Revenue | Updated December 31, 2025 | https://revenue.iowa.gov/taxes/tax-guidance/withholding-tax/impact-one-big-beautiful-bill-act-employee-withholding | Whole page. |
| 6 | Iowa Individual Income Tax Withholding Formula, effective January 1, 2027 | Iowa Department of Revenue | Released November 2026 | https://revenue.iowa.gov/media/61/download?inline | Text layer only: Steps 1-4, rate, $40 rule for old IA W-4s, Examples 9-10 with full arithmetic. The Step 1A / 1B tables and the arithmetic of Examples 1-8 are not in the text layer. Read three times. |
| 7 | Iowa Withholding Tables for Wages Paid Beginning January 1, 2027 ("Instruction for Iowa Withholding Tables") | Iowa Department of Revenue | Released November 2026 | https://revenue.iowa.gov/media/60/download?inline | Whole document (Steps 1-6, "Pay Period Not Provided", rounding). |
| 8 | Iowa Withholding Tax Information (current index page, section "Effective January 1, 2027") | Iowa Department of Revenue | Page as of 2026-11-29 | https://revenue.iowa.gov/taxes/tax-guidance/withholding-tax/iowa-withholding-tax-information | Link list. |
| 9 | IDR Releases 2027 Individual Income Tax Withholding Formulas & Tables (press release) | Iowa Department of Revenue | November 17, 2026 | https://revenue.iowa.gov/press-release/2026-11-17/idr-releases-2027-individual-income-tax-withholding-formulas-tables | Whole release. |
| 10 | Regulatory Analysis RA 26-367, proposed new chapter 701-307 "Withholding" | Iowa Department of Revenue (Iowa Administrative Bulletin) | October 28, 2026 | https://www.legis.iowa.gov/docs/aco/bulletincontent/10-28-2026.Regulatory%20Analysis_1791490543671.pdf | IA W-4 allowance amounts ($40, $80 head of household, $20 age 65, $20 blind, $40 per dependent). No formula numbers. |
| 11 | Iowa Administrative Code chapter 701-307 (as of 02-18-2026) | Iowa Legislature | IAC 2/18/26 | https://www.legis.iowa.gov/docs/iac/chapter/02-18-2026.701.307.pdf | Rule 307.2 (tables or formulas from the Department's guide, supplemental wages). No formula numbers. |
| 12 | Iowa Withholding Forms (forms list) | Iowa Department of Revenue | Page as of 2026-11-29 | https://revenue.iowa.gov/forms/common-forms/withholding-tax | Lists the 2026 IA W-4 only. No 2027 IA W-4 posted. |
| 13 | Iowa State Income Tax Withholding (NFC's current Iowa page on its tax map) | USDA National Finance Center | NFC-23-1683113919, published April 12, 2023, effective Pay Period 04, 2023 | https://help.nfc.usda.gov/bulletins/2023/1683113919.htm?taxmap=true | Whole bulletin. Cross-check only. |

Not readable: the withholding table files themselves (`media/54`-`59` for 2026, `media/62`-`67` for 2027) come back from the fetch tool as binary data. No table cell could be used as a test value.

NFC cross-check, disagreement noted: NFC's current Iowa bulletin (source 13) is still the 2023 formula. It deducts federal withholding, uses a standard deduction of $13,850 / $27,700, graduated rates of 4.40% to 6.00% and $40 per allowance. NFC has not updated Iowa for the flat-rate formulas of later years, so it cannot confirm the 2026 numbers. The only point of agreement is the $40 allowance amount. The Department of Revenue's own 2026 formula (source 1) governs and was read directly.

Secondary, not used for any number: Bloomberg Tax, "Iowa Updates 2027 Income Tax Withholding Formulas, Tables" (Nov. 18, 2026), which says the 2027 formula keeps the 3.8 percent rate and annual deductions "range from $13,400 to $26,800".

## Formula (2026 and 2027 use the same steps)

1. `T1 = G - D`. G is gross taxable wages for the pay period. D is the deduction for the pay period from the Step 1A table (IA W-4 from 2024 or later) or Step 1B table (IA W-4 from 2023 or earlier).
2. `T2 = T1 x R`. R is 3.80% (0.038) in both 2026 and 2027.
3. `T3 = T2 - W / P`. W is the total allowance amount in dollars on the IA W-4. P is the number of pay periods per year. For an IA W-4 from 2023 or earlier, W is the number of allowances times $40.
4. `T4 = T3 + A`. A is the additional withholding per pay period requested on the IA W-4. T4 is the amount to withhold.

Pay period not in the table (the table lists daily 260, weekly 52, biweekly 26, semimonthly 24, monthly 12, annually 1): multiply wages by the number of pay periods, run Steps 1-3 with the annual deduction, divide the annual T3 by the number of pay periods, then add A. The module does this for quarterly (4) and semiannual (2).

### Step 1A deduction table, 2026, as printed

| Pay period | (A) Other. Also married filing jointly / qualifying surviving spouse whose spouse has earned income, and no status | (B) Head of household | (C) Married filing jointly / qualifying surviving spouse, spouse has no earned income |
|---|---|---|---|
| Daily | 50.00 | 75.00 | 100.00 |
| Weekly | 250.00 | 375.00 | 500.00 |
| Biweekly | 500.00 | 750.00 | 1,000.00 |
| Semimonthly | 541.67 | 812.50 | 1,083.33 |
| Monthly | 1,083.33 | 1,625.00 | 2,166.67 |
| Annually | 13,000.00 | 19,500.00 | 26,000.00 |

Step 1B (IA W-4 from 2023 or earlier): Single uses the column (A) amounts and Married uses the column (C) amounts. Official Examples 8 and 10 show D = $1,000.00 biweekly and $2,166.67 monthly for Married. One of the three readings of the PDF attributed the $19,500 column to Step 1B "Married". The worked examples, read identically three times, settle it in favour of $26,000.

The formula document states: "Note that the deduction amount in this calculation step is not the same as the federal standard deduction amount." The 2026 IA W-4 line 3 uses the federal standard deduction ($16,100 / $24,150 / $32,200) only to compute an itemized-deduction allowance. It is not D.

Every printed cell equals the annual amount divided by P and rounded to the cent. The pack stores the annual amounts and the module derives the period amount the same way. A test proves all 18 printed 2026 cells.

### Rounding

The formula text has no rounding sentence. Its examples show two decimals at every step and the table instructions say "withholding amounts in the tables are rounded to the nearest cent". The module carries full precision through Steps 1-3 and rounds the final amount to the nearest cent, half up. All ten 2026 examples and both readable 2027 examples reproduce to the cent. If T2 is less than W / P the result is zero.

## Default certificate (wizard facts only)

The IA W-4 takes dollar amounts, so the default is built from the 2026 form's own standard amounts.

| Wizard status | IA W-4 Step 1 | Deduction column | Line 1 personal allowance |
|---|---|---|---|
| single | Other | A | $40 |
| marriedSeparate | Other (the form says Other "covers Single, Married filing separately") | A | $40 |
| headOfHousehold | Head of household | B | $80 ("$80 if unmarried and eligible for head of household status") |
| marriedJoint | Married filing jointly, spouse earned income "No" | C | $40 + $40 for the spouse |

Plus $20 for each age-65 / blind exemption (line 1) and $40 for each dependent (line 2). Lines 3-6 are zero. Line 8 (additional withholding) is zero.

Why: the contract treats married filing jointly as one job in the household. On the IA W-4 that is spouse earned income "No", which selects column (C), and the spouse allowance of $40 applies when the "spouse does not work or does not claim allowances on a separate W-4". The official examples use exactly these totals: Other $40, married $80, head of household $160 ($80 + two dependents).

Not applied by default: line 6, the allowance for the federal $6,000 senior deduction ($6,000 x 3.8% = $228). The wizard's count mixes age and blindness, the deduction is only for age 65 and it phases out with income. Pass `certificate.totalAllowanceAmount` to include it.

Certificate keys accepted: `stateFilingStatus` (`other`, `headOfHousehold`, `marriedJointOneEarner`, `marriedJointTwoEarners`, and for old forms `single` / `married`), `totalAllowanceAmount` (dollars, IA W-4 line 7), `legacyAllowances` (count on a 2023-or-earlier form), `additionalWithholdingCents`, `exempt`.

## Mid-year changes in 2026

None found. The 2026 index page gives one effective span, January 1 to December 31, 2026.

## Tests

`node --test tests/states/IA.test.js`: 22 tests. Official Examples 1-10 of the 2026 formula (Other, married, head of household, old-form single and married, biweekly and monthly) with D, T1, T2 and the final amount. All 18 printed deduction cells. Weekly, semimonthly, daily, annual, quarterly and semiannual cases worked by hand from the formula. Six default-mapping tests. 2027 Examples 9 and 10. `node scripts/check-state-module.js IA` passes.

## 2027 status

Published. The Department released the 2027 formula, table instructions and tables on November 17, 2026, effective January 1, 2027 (sources 6-9). The press release says the 2027 formulas "reflect inflation adjustments to the deduction amounts used to calculate withholding" and that employers may keep using the most recent IA W-4 on file.

Read from the 2027 formula text:

* Rate 3.80% (0.038). Unchanged.
* Example 9, monthly $5,000, Single, 1 allowance: D $1,116.67, T1 $3,883.33, T2 $147.57, T3 $144.23. Annual deduction for Other / Single = $13,400.
* Example 10, monthly $5,000, Married, 2 allowances: D $2,233.33, T1 $2,766.67, T2 $105.13, T3 $98.47. Annual deduction for married with spouse without earned income = $26,800.
* Old IA W-4 allowances are still multiplied by $40. Examples 1-6 use the same $40 / $80 / $160 totals as 2026.

**Open item, must be checked by a person:** the 2027 Step 1A table is not in the PDF's text layer and the table files are binary to the fetch tool. The head-of-household deduction (column B) was therefore not read. `2027.js` enters it as $20,100, which is 1.5 x the Other amount. In 2026 the printed column B is exactly 1.5 x column A, and the 2 x relationship of column C holds in both years. The pack lists it under `unverifiedParams` and the module adds a warning to `assumptions` on every head-of-household computation that uses the 2027 pack. Open the 2027 formula PDF, read Step 1A column (B) "Annually", then either delete the flag or correct the number.

Also not confirmed for 2027: the printed weekly, biweekly, semimonthly and daily deduction cells (derived as annual / P as in 2026, only the monthly cells were read), and the 2027 IA W-4, which was not yet on the forms page on 2026-11-29. The 2026 IA W-4 amounts are used.

No rate change is enacted for 2027. The 2027 formula keeps 3.80%.

Iowa normally publishes the next year's formula and tables in November (November 3, 2025 for 2026, November 17, 2026 for 2027).
