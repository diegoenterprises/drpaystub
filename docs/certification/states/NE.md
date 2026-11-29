# Nebraska (NE) state income tax withholding: certification notes

Status: DONE for wages paid in 2026 and for wages paid on or after January 1, 2027. Both years are official Department of Revenue publications.

Prepared 2026-11-29. Every number in `services/tax-engine/states/NE/2026.js` and `2027.js` was read in this session from the Nebraska Department of Revenue documents listed below.

## Sources

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | Nebraska Circular EN, Income Tax Withholding on Wages, Pensions and Annuities, and Gambling Winnings Paid on or after January 1, 2026 | Nebraska Department of Revenue | Form 8-429-1998 Rev. 11-2025, supersedes Rev. 11-2024 | https://revenue.nebraska.gov/sites/default/files/doc/business/Cir_En_2025/2026cir_en_whole.pdf | p. 2 notice to employers; p. 9 Percentage Method, Withholding Allowance Table, Wage Bracket Method; p. 10 supplemental wages |
| 2 | 2026 Percentage Method Tables (Circular EN pp. 12-13) | Nebraska Department of Revenue | "(For Wages Paid on or After January 1, 2026)" | https://revenue.nebraska.gov/sites/revenue.nebraska.gov/files/doc/business/Cir_En_2025/2026_percent.pdf | Tables 1-8 |
| 3 | 2026 Wage Bracket Tables, weekly and biweekly (Circular EN pp. 14-21) | Nebraska Department of Revenue | Same | https://revenue.nebraska.gov/sites/revenue.nebraska.gov/files/doc/business/Cir_En_2025/2026_weekly.pdf and `.../2026_biweekly.pdf` | Test vectors |
| 4 | Nebraska Circular EN, same title, Paid on or after January 1, 2027 | Nebraska Department of Revenue | Form 8-429-1998 Rev. 8-2026, supersedes Rev. 11-2025 | https://revenue.nebraska.gov/sites/default/files/doc/business/Cir_En_2026/2027cir_en_whole.pdf | Cover, p. 2 notice, p. 9 text and allowance table |
| 5 | 2027 Percentage Method Tables, Instructions, and notice on special withholding procedures | Nebraska Department of Revenue | "(For Wages Paid on or After January 1, 2027)" | https://revenue.nebraska.gov/sites/revenue.nebraska.gov/files/doc/business/Cir_En_2026/2027_percent.pdf, `.../2027_instruct.pdf`, `.../2027_letter_only.pdf` | Tables 1-8, allowance table effective January 1, 2027 |
| 6 | 2027 Wage Bracket Tables, biweekly and monthly | Nebraska Department of Revenue | Same | https://revenue.nebraska.gov/sites/revenue.nebraska.gov/files/doc/business/Cir_En_2026/2027_biweekly.pdf and `.../2027_monthly.pdf` | Test vectors |
| 7 | Form W-4N, Nebraska Withholding Allowance Certificate | Nebraska Department of Revenue | Form 8-810-2019 Rev. 1-2022, supersedes Rev. 12-2020 | https://revenue.nebraska.gov/sites/default/files/doc/tax-forms/w4n.pdf | Worksheet lines 4a-4f, marital status boxes, lines 1-3 |
| 8 | Nebraska Income Tax Withholding (web page) | Nebraska Department of Revenue | Read 2026-11-29 | https://revenue.nebraska.gov/businesses/nebraska-income-tax-withholding | Which Circular EN applies when |
| 9 | Nebraska State Income Tax Withholding, NFC-26-1774374744 (cross-check only) | USDA National Finance Center | Published 2026-03-25, effective pay period 04, 2026 | https://help.nfc.usda.gov/bulletins/2026/1774374744.htm | Annual tables and $2,440 allowance for 2026 |
| 10 | Neb. Rev. Stat. 77-2715.03 | Nebraska Legislature | Last amended Laws 2023, LB754 | https://nebraskalegislature.gov/laws/statutes.php?statute=77-2715.03 | Statutory rates for 2026 and 2027 |
| 11 | Neb. Rev. Stat. 77-2753 | Nebraska Legislature | Last amended Laws 2009, LB162 (1.5% rule added by Laws 2007, LB223) | https://nebraskalegislature.gov/laws/statutes.php?statute=77-2753 | Statutory basis of the 1.5% minimum |
| 12 | 316 Neb. Admin. Code ch. 21, sec. 004 (unofficial copy, context only) | Cornell LII | Read 2026-11-29 | https://law.cornell.edu/regulations/nebraska/316-Neb-Admin-Code-ch-21-SS-004 | Method I and II, 1.5% evidence rule |

## The formula (Circular EN p. 9, "Percentage Method")

1. "Multiply one income tax withholding allowance for the appropriate payroll period from the table above by the number of allowances claimed by the employee."
2. "Subtract that amount from the employee's taxable wages before using the percentage method tables."
3. "Determine the employee's income tax withholding using the appropriate table on pages 12 or 13. Use the payroll period and the marital status of the employee."

Value of one withholding allowance:

| Payroll period | 2026 | 2027 |
|---|---|---|
| Daily or miscellaneous | $9.38 | $9.65 |
| Weekly | $46.92 | $48.27 |
| Biweekly | $93.85 | $96.54 |
| Semimonthly | $101.67 | $104.58 |
| Monthly | $203.33 | $209.17 |
| Quarterly | $610.00 | $627.50 |
| Semiannually | $1,220.00 | $1,255.00 |
| Annually | $2,440.00 | $2,510.00 |

Annual tables (Table 7). The other seven payroll periods are published the same way and are stored in the packs as printed.

| 2026 Single (incl. head of household): over | Withhold |
|---|---|
| $3,430 | 2.26% of excess |
| $6,710 | $74.13 + 3.22% |
| $21,810 | $560.35 + 4.21% |
| $31,610 | $972.93 + 4.35% |
| $40,130 | $1,343.55 + 4.48% |
| $75,370 | $2,922.30 + 4.60% |

| 2026 Married (incl. surviving spouse): over | Withhold |
|---|---|
| $8,190 | 2.26% of excess |
| $13,010 | $108.93 + 3.22% |
| $32,400 | $733.29 + 4.21% |
| $50,400 | $1,491.09 + 4.35% |
| $62,530 | $2,018.75 + 4.48% |
| $82,920 | $2,932.22 + 4.60% |

| 2027 Single: over | Withhold | 2027 Married: over | Withhold |
|---|---|---|---|
| $3,530 | 2.26% of excess | $8,430 | 2.26% of excess |
| $6,910 | $76.39 + 3.22% | $13,390 | $112.10 + 3.22% |
| $22,450 | $576.78 + 3.69% | $33,360 | $755.13 + 3.69% |
| $32,540 | $949.10 + 3.81% | $51,890 | $1,438.89 + 3.81% |
| $41,310 | $1,283.24 + 3.93% | $64,370 | $1,914.38 + 3.93% |
| $77,590 | $2,709.04 + 4.03% | $85,370 | $2,739.68 + 4.03% |

The module uses the table for the actual payroll period (weekly, biweekly, semimonthly, monthly, quarterly, semiannual, annual, daily), as the Circular EN instructs. It does not annualize.

Rounding. The Circular EN has no rounding sentence, and its wage-bracket tables are printed in dollars and cents. The module rounds the period amount to the nearest cent.

The table rates are the Tax Commissioner's withholding rates. They are not the statutory rates (2026: 2.46%, 3.51%, 4.55%; 2027: 2.46%, 3.51%, 3.99%, source 10).

### Checks made on the transcription

- Every per-period threshold equals the annual threshold divided by the pay periods, rounded to the dollar. Every "plus" amount equals the cumulative tax of the lower brackets to the cent. Every per-period allowance equals the annual allowance divided by the pay periods. A script confirmed all of this for both years (all 16 tables each).
- The 2026 annual tables and the $2,440 allowance match the NFC bulletin.
- 13 wage-bracket rows for 2026 and 12 for 2027 (11 allowance columns each) are reproduced to the cent by the tests.

## Special income tax withholding procedures

Statute (source 11): "every employer and payor employing twenty-five or more employees shall withhold at least one and one-half percent of the gross wages minus tax qualified deductions of each employee unless the employee provides satisfactory evidence that a lesser amount of withholding is justified in the employee's particular circumstances."

Circular EN p. 2: "Every employer with more than 24 employees must withhold at least 1.5% of each employee's taxable wages." "A lesser amount may be withheld if the employee provides documentation justifying a lesser amount." Documentation may include verification of children/dependents, marital status, and/or the amount of itemized deductions. The Department's page says the rate remains 1.5% for 2027.

Circular EN p. 9, percentage method: "If this calculation is less than 1.5% of the taxable wage amount, adjust the income tax withholding to be at least 50% or more of the income tax withholding for a single employee with one income tax withholding allowance, or for a married employee with two allowances. These amounts meet the minimum income tax withholding requirement and may be used by the employer to determine an acceptable employee's state income tax withholding amount."

Circular EN p. 9, wage bracket method: the tables shade amounts that do not meet the requirement. "The non-shaded amounts are either 1.5% of the employee's taxable wage for the mid-point of the wage bracket or at least 50% of the income tax withholding for a single employee with one income tax withholding allowance, or for a married employee with two allowances." Shaded amounts "should not be used unless the employer receives documentation from the employee".

How the module applies it:

1. Compute the percentage method amount with the allowances claimed.
2. If the procedure applies and that amount is below 1.5% of the period's taxable wages, compute the amount for the same wages with one allowance (Single table) or two allowances (Married table), take 50% of it, and round up to the cent so the result is never below 50%.
3. Withhold the larger of the two.

The procedure applies by default. It is switched off by `certificate.lowerWithholdingDocumented: true` (the employee has given documentation) or `certificate.employerSubjectToSpecialWithholding: false` (24 or fewer employees). The rule cannot change the result for a single employee with 0 or 1 allowances or a married employee with 0 to 2 allowances.

Example from the 2026 Single biweekly row $995 to $1,005 (midpoint $1,000, 1.5% is $15.00): 1 allowance $24.39, 4 allowances $14.65, 5 allowances $11.63. With 4 allowances $14.65 is below $15.00 but at least half of $24.39, so it stands. With 5 allowances $11.63 is raised to $12.20 (half of $24.39 is $12.195).

Reviewer notes:

- Default choice. The wizard does not know the employer's size or whether documentation exists. The module assumes the conservative case (more than 24 employees, no documentation). The effect is limited to employees claiming more allowances than the reference employee, at wages low enough that the table amount is under 1.5%. `assumptions` reports the default whenever it could matter and reports any increase.
- The NFC bulletin implements the same floor differently: it annualizes, and it applies 50% of the single-1 or married-2 amount whenever more allowances are claimed and no proof is on file, without the 1.5% test. The module follows the Circular EN text.
- When 50% of the reference amount is higher than 1.5% of wages, the Circular EN percentage text still says to adjust to at least 50%. The W-4N instructions also allow setting withholding "either at 1.5% or within the non-shaded area". The module uses the 50% amount in that case. With the 2026 tables this only happens for a single employee with 7 or more allowances, or a married employee with 12 or more, at annual wages of roughly $40,000 to $70,000 (with the 2027 tables: single with 9 or more, married not up to 14). There the literal rule also produces a small downward step at the wage where the table amount reaches 1.5% of wages (about $14 a year at 7 allowances, about $124 a year at 11). Below those allowance counts the literal rule, the "1.5% or 50%" reading and the NFC variant give identical amounts at every wage level tested (annual, monthly, biweekly and weekly payrolls).
- Size of the effect with the default on (2026, annual figures): single with 2 allowances, raised for wages of about $5,900 to $11,700, by at most $28 a year; single with 3, up to $16,600, at most $63 a year; married with 4, about $13,100 to $24,300, at most $55 a year; married with 5, up to $29,100, at most $95 a year.

## Certificate fields and default mapping

`certificate` keys accepted by `compute`:

| Key | Form W-4N | Default |
|---|---|---|
| `maritalStatus` | Box: `"single"` or `"married"` ("Married Filing Jointly or Qualifying Widow(er)") | From the wizard status (below) |
| `allowances` | Line 1 (worksheet line 4f) | From the wizard facts (below) |
| `additionalWithholdingCents` | Line 2 | 0 |
| `exempt` | Line 3 | false |
| `lowerWithholdingDocumented` | Documentation for the special procedure | false |
| `employerSubjectToSpecialWithholding` | Employer has more than 24 employees | true |

Form W-4N worksheet: 4a, 1 for yourself. 4b, 1 if "You are single and have only one job" (the line lists further cases that were not read in full). 4c, 1 for your spouse. 4d, number of Nebraska personal exemptions other than yourself and your spouse. 4e, 1 if you will file as head of household. 4f, total. "Individuals filing income tax returns with a Head of Household status check the Single box." "If married, filing separately, or spouse is a nonresident alien, check the Single box."

| Wizard status | W-4N box | Allowances | Why |
|---|---|---|---|
| single | Single | 1 + dependents | Lines 4a and 4d |
| marriedJoint | Married | 2 + dependents | Contract default (one job in the household): lines 4a, 4c and 4d |
| marriedSeparate | Single | 1 + dependents | Form instruction |
| headOfHousehold | Single | 2 + dependents | Lines 4a, 4e and 4d. The Single table "includes head of household" |

Reviewer note on line 4b. The worksheet gives one more allowance to a single employee with only one job (and in the further cases the line lists). The contract's default policy counts self, spouse, dependents and the head-of-household treatment only, so the module does not claim line 4b. The defaults (single 1, married 2) are also the reference employee of the special procedure. Claiming 4b would lower withholding by the tax on one allowance ($2,440 a year in 2026). To include it, pass `certificate: { allowances }` explicitly.

Form W-4N has no allowance for age 65 or blindness, so that count is ignored (stated in `assumptions`).

With no W-4N on file (and a federal W-4 dated 2020 or later) the employer withholds as single with no allowances. That is `certificate: { maritalStatus: "single", allowances: 0 }`, not the wizard default.

## Wage-bracket tables as test vectors

The Circular EN has no numbered worked examples. The tests use rows of the Department's wage-bracket tables. Each printed amount equals the percentage method at the midpoint of the bracket, to the cent, before any special-procedure adjustment (the tables shade rather than change the amounts). The tests therefore reproduce rows with `lowerWithholdingDocumented: true`.

Three cells are printed as "-" where the percentage method gives a few cents: 2026 Single weekly $300 to $310 with 5 allowances ($0.10), 2026 Married weekly $495 to $505 with 7 allowances ($0.31), 2027 Married biweekly $1,000 to $1,020 with 7 allowances ($0.23). Cells of $0.53 and $0.86 are printed. The tables appear not to print amounts under about 50 cents. The Circular EN states no such rule for the percentage method, so the module withholds the computed cents. The tests assert only that these three cells are under 50 cents.

## Mid-year changes in 2026

None. The Department's page says the 2026 Circular EN is used "through December 31, 2026" (source 8). The NFC bulletin dated 2026-03-25 is the federal payroll provider's own implementation date for the 2026 tables.

## Could not verify

- Shading in the wage-bracket tables does not survive text extraction, so individual shaded cells were not compared with the module's special-procedure test.
- The exact threshold below which the wage-bracket tables print "-".
- Wage-bracket rows for the 2026 semimonthly and monthly tables and the 2027 weekly and semimonthly tables were not read. Those percentage tables passed the arithmetic checks above.
- WebSearch became unavailable partway through the session (shared budget exhausted), and the WebFetch budget also ran out several times. Everything above comes from documents fetched before or between those limits.

## 2027 status

- Published. The 2027 Circular EN (Form 8-429-1998 Rev. 8-2026, superseding Rev. 11-2025) is on the Department's site. The withholding page states that "All tables within the Circular EN have changed" and that they "should be used for wages, pensions and annuities, and gambling winnings paid on or after January 1, 2027" (sources 4 and 8).
- Changes. One allowance rises from $2,440 to $2,510 a year. The zero bracket rises from $3,430 to $3,530 (single) and $8,190 to $8,430 (married). The upper four table rates fall from 4.21%, 4.35%, 4.48%, 4.60% to 3.69%, 3.81%, 3.93%, 4.03%. The special withholding rate remains 1.5%.
- Statute. Neb. Rev. Stat. 77-2715.03 sets the top statutory rate at 4.55% for taxable years beginning in 2026 and 3.99% for 2027 and after. The section was last amended by Laws 2023, LB754, so the 2027 reduction stands as enacted (source 10).
- `services/tax-engine/states/NE/2027.js` has `effectiveFrom: "2027-01-01"` and `status: "official"`. The switch is by payment date.
- Timing. The 2026 edition is dated November 2025 and the 2027 edition August 2026. The Department publishes the next year's Circular EN in the second half of the year.
