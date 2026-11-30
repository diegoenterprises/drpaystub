# Missouri (MO) state income tax withholding: certification notes

Status: DONE for wages paid in 2026. No 2027 pack (the Department of Revenue has not published 2027 guidance; see "2027 status").

Prepared 2026-11-29. Every number in `services/tax-engine/states/MO/2026.js` was read in this session from the Missouri Department of Revenue documents listed below.

## Sources

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | 2026 Missouri Withholding Tax Formula (2 pages, printed as pp. 12-13 of Form 4282) | Missouri Department of Revenue | Forms index date 11/21/2025 | https://dor.mo.gov/forms/Withholding%20Formula_2026.pdf | Steps, standard deductions, rate table, rounding rule, worked example |
| 2 | Employer's Tax Guide, Form 4282, with Form MO W-4 (Revised 12-2025) | Missouri Department of Revenue | "Form-4282 (Revised 03-2026)", forms index date 3/20/2026 | https://dor.mo.gov/forms/4282_2026.pdf | Same formula (pp. 12-13), rounding sentences, Form MO W-4 lines 1-4, "withhold at a single tax rate" when no MO W-4 |
| 3 | 2026 Missouri Income Tax Withholding Table, Monthly | Missouri Department of Revenue | "Updated: 11/01/2025", forms index date 11/21/2025 | https://dor.mo.gov/forms/Withholding%20Table%20-%20Monthly_2026.pdf | Test vectors |
| 4 | 2026 Missouri Income Tax Withholding Table, Bi-Weekly | Missouri Department of Revenue | "Updated: 11/01/2025", forms index date 11/21/2025 | https://dor.mo.gov/forms/Withholding%20Table%20-%20Bi-Weekly_2026.pdf | Test vectors, column order |
| 5 | Forms and Manuals index, tax year 2026 | Missouri Department of Revenue | Read 2026-11-29 | https://dor.mo.gov/forms/index.php?year=2026 | Revision dates, absence of any 2027 document |
| 6 | Missouri State Income Tax Withholding, NFC-26-1773783048 (cross-check only) | USDA National Finance Center | Published 2026-05-14, effective pay period 08, 2026 | https://help.nfc.usda.gov/bulletins/2026/1773783048.htm | Second source for standard deductions and the cumulative "plus" amounts |
| 7 | RSMo 143.011 | Missouri Revisor of Statutes | Version effective January 2, 2023 | https://revisor.mo.gov/main/OneSection.aspx?section=143.011 | Top-rate reduction mechanism (2027 status) |
| 8 | Individual income tax year changes, and "2026 Tax Legislative Changes" | Missouri Department of Revenue | Read 2026-11-29 | https://dor.mo.gov/taxation/individual/tax-types/income/year-changes/ and https://dor.mo.gov/taxation/individual/tax-types/income/year-changes/documents/2026-Tax-Legislative-Changes.pdf | 2027 status |
| 9 | 2026 Ballot Measures | Missouri Secretary of State | Read 2026-11-29 | https://www.sos.mo.gov/elections/petitions/2026BallotMeasures | Amendment 5 (2027 status) |
| 10 | "Missouri Releases 2026 Withholding Methods" (secondary, context only) | Bloomberg Tax | Nov. 24, 2025 | https://news.bloombergtax.com/payroll/missouri-releases-2026-withholding-methods | Confirms release date Nov. 21, 2025 and unchanged 0% to 4.7% rates |

## The formula (sources 1 and 2)

1. Annual gross taxable income: wages for the payroll period multiplied by the number of periods in the year (260 daily, 52 weekly, 26 bi-weekly, 24 semi-monthly, 12 monthly). The module uses the same multiplication for quarterly (4), semiannual (2) and annual (1) payrolls.
2. Missouri taxable income: annual gross minus the annual standard deduction for the Form MO W-4 filing status.

   | Form MO W-4 status | 2026 annual standard deduction |
   |---|---|
   | Single | $16,100 |
   | Married and Spouse Works | $16,100 |
   | Married Filing Separate | $16,100 |
   | Married and Spouse Does Not Work | $32,200 |
   | Head of Household | $24,150 |

3. Annual withholding: apply the rate table to Missouri taxable income, lowest bracket first.

   | Annual taxable income | Rate | Withholding in "of excess over" form |
   |---|---|---|
   | $0.00 to $1,348.00 | 0.00% | $0 |
   | $1,348.01 to $2,696.00 | 2.00% | 2.0% of excess over $1,348 |
   | $2,696.01 to $4,044.00 | 2.50% | $27 plus 2.5% of excess over $2,696 |
   | $4,044.01 to $5,392.00 | 3.00% | $61 plus 3.0% of excess over $4,044 |
   | $5,392.01 to $6,740.00 | 3.50% | $101 plus 3.5% of excess over $5,392 |
   | $6,740.01 to $8,088.00 | 4.00% | $148 plus 4.0% of excess over $6,740 |
   | $8,088.01 to $9,436.00 | 4.50% | $202 plus 4.5% of excess over $8,088 |
   | $9,436.01 and over | 4.70% | $263 plus 4.7% of excess over $9,436 |

   The "plus" amounts are the Department's own. Its worked example prices each full $1,348 bracket in whole dollars (27, 34, 40, 47, 54, 61, total 263), and the NFC bulletin prints the same cumulative amounts (27, 61, 101, 148, 202, 263). The module therefore stores the table in "of excess over" form with those whole-dollar bases and does not round the partial top bracket before dividing.
4. Period withholding: annual withholding divided by the number of payroll periods.
5. Rounding: "You must round the amounts that you withhold from your employees to the nearest whole dollar." 1 to 49 cents round down, 50 to 99 cents round up ($32.49 becomes $32.00, $32.50 becomes $33.00).

Official worked example (source 1, pp. 12-13), reproduced by the tests: married, spouse works, annual gross $35,000. $35,000 minus $16,100 is $18,900. Withholding is $263.00 plus 4.70% of $9,464.00 ($444.81), or $707.81 a year. $707.81 divided by 12 is $59 a month after rounding.

Missouri has no withholding allowances. Form MO W-4 has a filing status (line 1), additional withholding (line 2), reduced withholding (line 3) and exempt status (line 4).

The Department's wage-bracket tables print the formula result for the midpoint of each wage bracket. The tests reproduce 13 table rows in all three filing-status columns plus both "AND OVER" rows.

## Certificate fields and default mapping

`certificate` keys accepted by `compute`:

| Key | Form MO W-4 | Default |
|---|---|---|
| `stateFilingStatus` | Line 1. One of `single`, `marriedSpouseWorks`, `marriedFilingSeparate`, `marriedSpouseDoesNotWork`, `headOfHousehold` | From the wizard status (below) |
| `additionalWithholdingCents` | Line 2 | 0 |
| `reducedWithholdingCents` | Line 3. When set, this amount is withheld in place of the formula amount | null |
| `exempt` | Line 4 | false |

Form MO W-4 line 1 has three boxes: "Single or Married Spouse Works or Married Filing Separate", "Married (Spouse does not work)", "Head of Household". The first box covers three of the five labels in the formula's standard deduction list. All three use $16,100.

| Wizard status | MO W-4 box | Standard deduction | Why |
|---|---|---|---|
| single | Single | $16,100 | Direct |
| marriedJoint | Married (Spouse does not work) | $32,200 | Contract default: one job in the household. The guide says this status "is determined by the check box on Form MO W-4, Line 1, and is not a separate filing status" |
| marriedSeparate | Married Filing Separate | $16,100 | Direct |
| headOfHousehold | Head of Household | $24,150 | Direct |

Dependents and the age-65/blind count do not change Missouri withholding, because the certificate has no allowance line. The module says so in `assumptions` when either count is above zero.

Additional withholding is added to the rounded formula amount and the sum is rounded to the whole dollar (the NFC bulletin does the same in its step 8). Withholding is capped at the period wages.

## Mid-year changes in 2026

None found. Form 4282 was revised in March 2026, but it carries the same standard deductions, brackets and 4.7% top rate as the formula dated 11/21/2025. The guide does not list what changed in March 2026. The NFC bulletin dated 2026-05-14 is the federal payroll provider's own late implementation of the same 2026 values (it changed from the 2025 deductions of $15,000 / $30,000 / $22,500).

## Not computed here

Kansas City and St. Louis earnings taxes are city taxes and are handled elsewhere in the engine. `localComponents` is always empty.

The optional flat 4.7% on supplemental wages paid separately from regular wages is recorded in the pack as `supplementalFlatRate` for reference. The module uses the aggregate method the contract prescribes.

## Could not verify

- What exactly changed in the March 2026 revision of Form 4282 (the guide has no change list). The formula pages are identical in substance to the November 2025 formula.
- The Form MO W-4 line 3 text was read only in part ("Reduced withholding: If you expect to receive a refund" and "Your employer will not use the standard calculations for withholding."). The module treats a line 3 amount as replacing the formula amount.
- The result of Amendment 5 on the August 4, 2026 ballot (see below).
- WebSearch became unavailable partway through the session (shared budget exhausted), and the WebFetch budget also ran out several times. Everything above comes from documents fetched before or between those limits.

## 2027 status

- Not published. On 2026-11-29 the Department's forms index lists a Withholding Tax Formula for 2026 (11/21/2025) and 2025 (11/21/2024) only, the tax year selector has no 2027 entry, and the 2027 formula file name returns an error (source 5; https://dor.mo.gov/forms/?formName=tax+formula).
- Timing. The last two formulas carry revision dates of 11/21/2024 and 11/21/2025, so the 2027 formula and tables are due any day. Check the forms index again before the first 2027 pay date.
- Top rate. The 2026 formula's top rate is 4.7%. RSMo 143.011 (source 7) allows further 0.1 point reductions, at most one per calendar year and three in total, each only if net general revenue in the prior fiscal year exceeds the highest of the three prior fiscal years by at least $200 million (inflation adjusted) and also exceeds the inflation-adjusted amount of five fiscal years earlier. No announcement of a reduction for 2027 appears in the Department's 2026 news releases through November 19, 2026 (https://dor.mo.gov/news/). Whether the 2027 top rate is 4.7% or 4.6% is not confirmed.
- Brackets and standard deduction. The bracket width is adjusted for inflation every year under RSMo 143.011.5 (the Department's page shows $1,313 for tax year 2025; the 2026 formula uses $1,348). The standard deductions also moved between the last two formulas ($15,000 / $30,000 / $22,500 for 2025, $16,100 / $32,200 / $24,150 for 2026, per the NFC bulletin's change note). No statute read in this session fixes either 2027 value, so no 2027 pack was written.
- Legislation. The Department's "2026 Tax Legislative Changes" summary lists no change to individual rates, the standard deduction or withholding (source 8).
- Amendment 5 (August 4, 2026 primary): "Require legislative phase-out of the individual state income tax based on revenue growth". The Secretary of State page shows no result, and any phase-out depends on future implementing legislation (source 9). It does not set a 2027 withholding number.
