# Delaware (DE) - state income tax withholding, wages paid in 2026 and 2027

Status: DONE. Researched and implemented 2026-11-29.

Files: `services/tax-engine/states/DE/formula.js`, `services/tax-engine/states/DE/2026.js`,
`services/tax-engine/states/DE/2027.js` (statute-fixed, see "2027 status"),
`tests/states/DE.test.js`.

## Sources

All read on 2026-11-29 through the WebFetch tool (page and PDF text extraction; the files
were not downloaded). The Section 17 formula was read three times and agrees with the
Delaware Code, the Division's own wage-bracket tables and the National Finance Center.

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | Withholding of Delaware Income Tax, Regulations, Employer's Duties, and Withholding Tables (Employer's Guide, web edition) | Delaware Division of Revenue | Page published and last modified 2026-01-09. Section 17 table: "Tax Computation Table Effective January 1, 2025". Section 24 tables: "Effective January 1, 2025 (No changes from January 1, 2014)" | https://revenue.delaware.gov/employers-guide-withholding-regulations-employers-duties/ | Section 17 formula, table and three worked examples; Section 14 supplemental examples; Section 15 certificates |
| 2 | Section 24 withholding table, daily payroll period | Delaware Division of Revenue | Same heading as above | https://revenuefiles.delaware.gov/docs/daily16.pdf | Daily x 300 check; test spot values |
| 3 | Section 24 withholding table, weekly payroll period | Delaware Division of Revenue | Same heading as above | https://revenuefiles.delaware.gov/docs/weekly16.pdf | Test spot values |
| 4 | Form DE-W4, Employee's Withholding Allowance Certificate, with DE-W4R and DE-W4NR worksheets | Delaware Division of Revenue | Revision 20220304 | https://revenuefiles.delaware.gov/2021/DE-W4.pdf (linked from https://revenue.delaware.gov/business-tax-forms/) | Marital status boxes, allowance worksheet |
| 5 | 30 Del. C. 1102 (rate of tax) | Delaware Code Online | Online Code "includes all acts enacted as of October 01, 2026, up to and including 85 Del. Laws, c. 550" | https://delcode.delaware.gov/title30/c011/sc01/index.html | Statutory rate schedule, 2026 and 2027 |
| 6 | 30 Del. C. 1108 (standard deduction), 1110 (personal credits) | Delaware Code Online | Same currency statement (http://delcode.delaware.gov/) | https://delcode.delaware.gov/title30/c011/sc02/index.html | Statutory deduction and credit, 2026 and 2027 |
| 7 | TAXES 20-29, Delaware State Income Tax Withholding | USDA National Finance Center | Published November 17, 2020 | https://nfc.usda.gov/Publications/HR_Payroll/Taxes/Bulletins/2020/TAXES-20-29.htm | Cross-check only; agrees |
| 8 | HB 13, HS 1 for HB 13, HS 2 for HB 13 (153rd General Assembly) | Delaware General Assembly | HS 2: House Revenue & Finance, 6/17/25 | https://legis.delaware.gov/BillDetail/141813, https://legis.delaware.gov/BillDetail/142045, https://legis.delaware.gov/BillDetail/142529 | Proposed bracket changes; not enacted |
| 9 | Tax Season Updates; Technical Information Memoranda list | Delaware Division of Revenue | Updates page modified 2026-10-01 | https://revenue.delaware.gov/tax-season-updates/, https://revenue.delaware.gov/info/tims/ | Checked for 2026 and 2027 changes (none for rates or withholding) |

Publication in force: the web edition of the Employer's Guide (source 1). The booklet prints
no revision date of its own. The page was published 2026-01-09 and labels its tax table
"Effective January 1, 2025". The rates have not changed since January 1, 2014.

## Formula (Employer's Guide, Section 17 "Computing Withholding Taxes")

1. Annualize the gross pay: "Multiply the daily gross by 300, weekly gross by 52, monthly
   gross by 12, semi-monthly gross by 24 and bi-weekly by 26."
2. Subtract the standard deduction: $3,250 single, $6,500 married filing jointly, $3,250
   married filing separately.
3. The result is taxable income.
4. Compute the tax from the Tax Computation Table.
5. Multiply the number of personal exemptions (allowances) by $110.
6. Subtract that credit from the tax. The result is the annual tax liability.
7. Divide by the number of pay periods (weekly 52, bi-weekly 26, semi-monthly 24, monthly 12).

Tax Computation Table:

| Taxable income | Tax |
|----------------|-----|
| $0 to $2,000 | $0 |
| $2,000 to $5,000 | 2.20% of the amount over $2,000 |
| $5,000 to $10,000 | $66.00 + 3.90% over $5,000 |
| $10,000 to $20,000 | $261.00 + 4.80% over $10,000 |
| $20,000 to $25,000 | $741.00 + 5.20% over $20,000 |
| $25,000 to $60,000 | $1,001.00 + 5.55% over $25,000 |
| $60,000 and over | $2,943.50 + 6.60% over $60,000 |

Pay periods:

* Daily pay is annualized by 300 and the annual tax is divided by 300. Section 17 lists no
  divisor for daily pay, but the Division's daily table confirms 300: the row "at least $98
  but less than $102" prints $3.66 for 0 credits, which is the tax on $100 x 300 = $30,000
  divided by 300.
* Section 17 does not name quarterly, semiannual or annual pay. The module annualizes them
  with 4, 2 and 1 and says so in `assumptions`.

The Section 24 wage-bracket tables are the alternative official method. The daily and weekly
tables read here carry no filing-status heading, and their amounts match the formula with the
$3,250 deduction. The module always uses the Section 17 formula, which also covers the joint
deduction.

Rounding: the regulations give no rule. All twelve per-period results in the Section 17
examples equal the annual liability divided by the pay periods and rounded to the nearest
cent, half up ($339.00 / 24 = $14.125 is printed as $14.13). The module rounds the same way.

The statute agrees with every number: 30 Del. C. 1102(a)(14) (2.2%, 3.9%, 4.8%, 5.2%, 5.55%,
6.6% for taxable years beginning after December 31, 2013), 1108 ($3,250 individual and each
spouse filing separately, $6,500 joint) and 1110 ($110 per personal exemption).

## Default certificate (wizard facts only)

Form DE-W4 Line 3 has two marital status boxes, Single and Married. Line 4 is the allowance
total from the DE-W4R worksheet.

| Wizard status | Standard deduction used | Allowances |
|---------------|------------------------|------------|
| single | $3,250 (Single) | 1 + dependents + age 65 / blind count |
| marriedJoint | $6,500 (Married filing jointly) | 2 + dependents + age 65 / blind count |
| marriedSeparate | $3,250 (Married filing separately) | 1 + dependents + age 65 / blind count |
| headOfHousehold | $3,250 (withheld as Single) | 1 + dependents + age 65 / blind count |

Why:

* Section 17 shows three cases: single, married filing joint return, married filing separate
  return. Neither the DE-W4 nor Section 17 has a head-of-household case, so an unmarried head
  of household checks Single.
* DE-W4R worksheet: line A "1" for yourself, line B "1" for your spouse, line D the number of
  dependents, lines E and F "1" if 65 or over or blind (per person). Married filing jointly is
  treated as one job in the household, so the spouse allowance is claimed.
* Lines A and B allow "2" instead of "1" when the person is 60 or older (the additional $110
  credit of 30 Del. C. 1110). The wizard does not collect age 60, so this second allowance is
  not assumed. Pass `certificate.allowances` to include it.
* Line C (child and dependent care credit) is not assumed.

Certificate keys accepted: `withholdingStatus` ("single", "marriedJoint", "marriedSeparate"),
`allowances`, `additionalWithholdingCents` (Line 5), `exempt`.

## Tests

`tests/states/DE.test.js`, 13 tests:

* The three Section 17 worked examples, each at weekly, bi-weekly, semi-monthly and monthly
  frequency (12 official per-period amounts) plus their annual liabilities.
* The six annual liabilities of the Section 14 supplemental-wage examples.
* Eight values from the weekly table and 26 values from the daily table, asserted exactly at
  the bracket midpoint.
* Table base amounts at each bracket start.
* Four wizard-only tests and the default certificate mapping.
* One test of the 2027 pack against the statutory numbers.

## Not verified / open questions

* The Employer's Guide page says it is an electronic reproduction and that it may differ
  from the printed booklet. The printed booklet was not obtained.
* Section 15 of the guide still describes the federal Form W-4 as the certificate and says an
  employee may claim the same number of allowances as for federal purposes. The Division
  now publishes Form DE-W4 (Revision 20220304) on its business tax forms page. The default
  mapping follows the DE-W4.
* The guide says that if no certificate is filed the employer withholds as a single person
  with no allowances. The wizard default does not model that case. Pass `certificate` with
  `withholdingStatus: "single"` and `allowances: 0`.
* One Section 14 example line prints "1,153.00" where the other examples print "1,153.63" for
  the same tax. The annual liability it prints ($933.63) matches the formula.
* The bi-weekly, semi-monthly and monthly Section 24 tables were not read (the session's web
  fetch budget ran out). The weekly and daily tables agree with the formula.
* `node scripts/check-state-module.js DE` prints one warning: a $65,000 salary paid daily
  withholds $3,128 a year against $2,949 on the other frequencies. This is the Section 17
  rule (daily gross x 300) applied to 260 pay days.
* The City of Wilmington earned income tax is not administered by the Division of Revenue
  and is not part of this module.

## Mid-year changes in 2026

None. The Employer's Guide page has not been modified since 2026-01-09. The Division's Tax
Season Updates page (modified 2026-10-01) and its TIM list show no 2026 change to rates, the
standard deduction, personal credits or withholding. One pack with
`effectiveFrom: "2026-01-01"` covers the year.

## 2027 status

* The Division has not published a table or formula labelled 2027 as of 2026-11-29. It does
  not issue yearly tables. It re-labels the same tables when it refreshes the page.
* Every number in the formula is fixed by statute with no end date, and the online Delaware
  Code (all acts enacted as of October 1, 2026, through 85 Del. Laws, c. 550) contains no
  later schedule: 30 Del. C. 1102(a)(14), 1108, 1110.
* HB 13 of the 153rd General Assembly and its two substitutes would have changed the
  brackets for taxable years beginning after December 31, 2025. None was enacted. HS 2 for
  HB 13 stayed in the House Revenue & Finance Committee (status dated 6/17/25).
* `2027.js` is therefore provided under the contract's "a statute fixes every 2027 number"
  rule, with the same numbers as 2026 and `effectiveFrom: "2027-01-01"`.
* Re-check source 1 in January 2027. The 153rd General Assembly (2025-2026) has ended, and a
  later session could still change the rates for 2027.
