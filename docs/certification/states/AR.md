# Arkansas (AR) state income tax withholding: certification notes

Status: DONE. Researched and implemented 2026-11-29.

## Sources

All fetched on 2026-11-29. DFA = Arkansas Department of Finance and Administration.

| # | Document | Publisher | Revision | Used for |
|---|----------|-----------|----------|----------|
| 1 | [Withholding Tax Formula Method, Tax Year 2026 (top rate 3.9%)](https://www.dfa.arkansas.gov/wp-content/uploads/whformula_2026.pdf) | DFA | "Effective 01/01/2026", released December 2025 | Every number of the pack that starts 2026-01-01 |
| 2 | [Withholding Tax Regular Income Tax Tables (top rate 3.9%)](https://www.dfa.arkansas.gov/wp-content/uploads/withholdTaxTablesRegularIncome_2026.pdf) | DFA | "Effective 01/01/2026", 100 pages | Weekly table rows used as test vectors |
| 3 | [Withholding Tax Formula (top rate 3.7%)](https://www.dfa.arkansas.gov/wp-content/uploads/Withholding-Tax-Formula.pdf) | DFA | "Effective 01/01/2026", "Tax Year 2026", posted 05/29/2026 | Every number of the pack that starts 2026-05-29 |
| 4 | [Withholding Tax Tables for Employers (Regular Income Tax Tables, top rate 3.7%)](https://www.dfa.arkansas.gov/wp-content/uploads/Withholding-Tax-Tables-for-Employers.pdf) | DFA | "Effective 01/01/2026", posted 05/29/2026, 84 pages | Weekly table rows used as test vectors |
| 5 | [Withholding Tax Forms and Instructions page](https://www.dfa.arkansas.gov/office/taxes/income-tax-administration/withholding-tax-branch/withholding-tax-forms-instructions/) | DFA | Page modified 2026-05-29 | Posting date 05/29/2026 of the revised formula, tables and instructions |
| 6 | [Withholding Tax Employer's Instructions](https://www.dfa.arkansas.gov/wp-content/uploads/Withholding-Tax-Instructions-for-Employers.pdf) | DFA | "Effective 01/01/2026", "Revised: 4/27/26" | Two methods (tables, formula). 3.7% on bonuses |
| 7 | [Form AR4EC, Employee's Withholding Exemption Certificate](https://www.dfa.arkansas.gov/wp-content/uploads/AR4EC2026.pdf) | DFA | R 12/04/2025 | Exemption lines, low-income line, no-certificate rule |
| 8 | [Withholding Tax Tables for Low Income](https://www.dfa.arkansas.gov/wp-content/uploads/Withholding-Tax-Tables-for-Low-Income.pdf) | DFA | "Effective 01/01/2026", 22 pages | Confirms the low-income tables are wage bracket tables only |
| 9 | [Act 1 of the First Extraordinary Session of 2026 (HB1001)](https://arkleg.state.ar.us/Acts/FTPDocument?path=%2FACTS%2F2026S1%2FPublic%2F&file=1.pdf&ddBienniumSession=2025%2F2026S1) and [bill history](https://arkleg.state.ar.us/Bills/Detail?id=HB1001&ddBienniumSession=2025%2F2026S1) | Arkansas General Assembly | Approved 5/6/26 | 3.7% top rate for tax years beginning on or after January 1, 2026. Bracket adjustments $290 to $10 |
| 10 | [Arkansas State Income Tax Withholding, NFC-26-1767630235](https://help.nfc.usda.gov/bulletins/2026/1767630235.htm) | USDA National Finance Center | Published March 19, 2026 | Cross-check of source 1 (all 37 rows) |
| 11 | [Arkansas State Income Tax Withholding, NFC-26-1781190112](https://help.nfc.usda.gov/bulletins/2026/1781190112.htm) | USDA National Finance Center | Published August 24, 2026 | Cross-check of source 3 |
| 12 | [EY Tax News 2026-1239](https://taxnews.ey.com/news/2026-1239-arkansas-law-lowers-top-individual-income-tax-rate-retroactive-to-january-1-2026) and [Bloomberg, December 19, 2025](https://news.bgov.com/financial-accounting/arkansas-updates-withholding-tax-rates-lowers-e-file-threshold) | Ernst & Young, Bloomberg | June 9, 2026 and December 19, 2025 | Secondary confirmation of the two releases |

## Mid-year change in 2026

| Wages paid | Formula in force | Rule pack |
|------------|------------------|-----------|
| January 1 to May 28, 2026 | Source 1: standard deduction $2,470 (up from $2,410), top rate 3.9% | `2026.js` pack with `effectiveFrom: "2026-01-01"` |
| May 29, 2026 onward | Source 3: same standard deduction, top rate 3.7% | `2026.js` pack with `effectiveFrom: "2026-05-29"` |

- Act 1 of the First Extraordinary Session of 2026 was approved on 5/6/26. It lowers the top
  individual rate from 3.9% to 3.7% for tax years beginning on or after January 1, 2026 (source 9).
- DFA posted the revised formula, tables and employer instructions on 05/29/2026 (source 5).
- **Both formula sheets are headed "Effective 01/01/2026".** The revised sheet keeps that heading
  because the Act is retroactive. No DFA statement was found that gives employers a date to switch
  or asks them to recompute earlier pay periods. An employer could not have applied the 3.7% table
  before DFA published it, so the second pack starts on the posting date. A reviewer who prefers to
  treat the revised sheet as the only 2026 formula can drop the first pack. A reviewer who has the
  first posting date from another record can move the date.

## Formula (formula method, sources 1 and 3)

1. Annual gross pay = period pay x pay periods (monthly 12, semi-monthly 24, bi-weekly 26,
   weekly 52, daily 260 "based on a 5-day work week").
2. Net taxable income = annual gross pay - $2,470 standard deduction. "If Net Taxable Income is
   below $100,001, look up the income at the $50 range (midrange of $100). For $100,001 and over,
   use the exact dollar figure." Example: $23,054 is looked up at $23,050.
3. Annual gross tax = income x bracket percent - bracket "minus" amount, "and round that result".
   The example rounds $495.73 to $496.00, so the module rounds to the nearest whole dollar.
4. Annual personal tax credits = exemptions on Form AR4EC x $29.00.
5. Annual net tax = annual gross tax - personal credits, not below zero.
6. Withholding = annual net tax / pay periods. The example gives $438.00 / 12 = $36.50, so the
   per-period amount keeps cents. The module rounds it to the nearest cent, half up.

Official example (both sheets): $2,127 monthly, 2 exemptions. $25,524 - $2,470 = $23,054.
Midrange $23,050. $23,050 x 3.4% = $783.70. $783.70 - $287.97 = $495.73, rounded to $496.00.
$496 - $58 = $438. $438 / 12 = $36.50.

Bracket table:

| Income | 3.9% sheet (January 2026) | 3.7% sheet (posted 05/29/2026) |
|--------|----------------------------|---------------------------------|
| $0 to $5,599 | 0% | 0% |
| $5,600 to $11,199 | 2% minus $111.98 | 2% minus $111.98 |
| $11,200 to $15,999 | 3% minus $223.97 | 3% minus $223.97 |
| $16,000 to $26,399 | 3.4% minus $287.97 | 3.4% minus $287.97 |
| $26,400 to $94,700 | 3.9% minus $419.96 | 3.7% minus $367.16 |
| $94,701 to $94,800 | 3.9% minus $399.30 | 3.7% minus $369.90 |
| each next $100 | minus amount falls by $10 | minus amount falls by $10 |
| last $100-wide row | $97,701 to $97,800: 3.9% minus $99.30 | $97,501 to $97,600: 3.7% minus $89.90 |
| top row | $97,801 and over: 3.9% minus $89.30 | $97,601 and over: 3.7% minus $79.90 |

The pack lists every row (37 rows and 35 rows). In the 3.7% sheet each $100-wide row equals the
upper tax table (3.7% minus $79.90) less the Act 1 bracket adjustment ($290 falling to $10).

Additional withholding (AR4EC line 4) is added after rounding.

## Default certificate mapping (wizard facts to Form AR4EC)

Form AR4EC line 1: (a) yourself, 1 exemption. (b) yourself and spouse, 2. (c) head of household, 2.
Line 2: one exemption per child or dependent. Line 3: total. Line 4: additional amount.
Line 5: "I qualify for the low-income tax rates".

| Wizard filing status | Exemptions |
|----------------------|------------|
| single | 1 + dependents (line 1a) |
| marriedJoint | 2 + dependents (line 1b) |
| marriedSeparate | 1 + dependents (line 1a) |
| headOfHousehold | 2 + dependents (line 1c) |

- The form has no age-65 or blind exemption. `age65OrBlindCount` does not change the result.
- Without a certificate the employer withholds "without exemptions or dependents" (source 7). The
  wizard default assumes the employee filed one.
- Certificate keys: `exemptions`, `additionalWithholdingCents`, `exempt`.

## Verification performed

- `tests/states/AR.test.js`: 36 tests.
- The official example reproduces under both packs ($36.50), including each intermediate figure.
- 20 weekly wage bracket rows (10 per sheet, 0 to 6 exemptions, 140 cells) match within 1 cent.
  Three of the 3.7% rows fall in the $100-wide rows above $94,700 and confirm them.
- Hand-worked cases cover weekly, bi-weekly, monthly and annual periods, the $100,001 exact-income
  rule, and the $94,701 table change under both sheets.
- Source 1's 37 rows match the NFC bulletin row for row. Source 3's rows match Act 1's bracket
  adjustment schedule and the end points in the second NFC bulletin.
- Every bracket joins the next one to within 2 cents at $5,600, $11,200, $16,000 and $26,400.

## Items a reviewer must know

1. **Second pack date.** See "Mid-year change in 2026". The date 2026-05-29 is the DFA posting date,
   not a date printed on the formula sheet.
2. **Formula method and wage bracket tables differ by up to a cent a week.** The formula method
   rounds the annual gross tax to a whole dollar. The wage bracket tables do not, and they use the
   middle of a $2 wage range. The module follows the formula method. The gap grows with longer pay
   periods (up to about 5 cents a month).
3. **Stale text in the sheets' examples.** The 3.9% sheet's example says "less than $97,801" and
   "$272.37 will be subtracted". The 3.7% sheet's example says "less than $97,701". The computations
   printed in both examples use $287.97 and step 2 of both sheets says $100,001. The module follows
   step 2 and the bracket table. The NFC bulletins do the same.
4. **Low Income Tax Tables are not applied.** An employee who checks AR4EC line 5 is withheld from
   separate wage bracket tables (single $14,644 to $17,500, married $24,696 to $36,100 depending on
   dependents, head of household $20,821 to $29,000). DFA publishes no formula for them and the
   wizard does not ask the question. The module uses the regular formula and says so in `assumptions`.
5. **Texarkana.** DFA lists Form AR4EC-TX for Texarkana employees. That exemption is not applied
   automatically. Pass `certificate.exempt: true` when it applies.
6. The fetch tool returns only the first 50,000 characters of a PDF. Only the weekly sections of
   the wage bracket tables (sources 2 and 4) were readable. Bi-weekly, semi-monthly, monthly and
   daily table pages were not seen.
7. Quarterly, semi-annual and annual pay periods are not listed in step 1 of the sheet. The module
   annualizes them with 4, 2 and 1.
8. Bonuses: the employer instructions allow a flat 3.7% on bonuses paid with regular wages
   (source 6). The contract treats all pay by the aggregate method, so the flat rate is not used.

## 2027 status

- No 2027 formula or tables are published as of 2026-11-29. The DFA forms page lists only the
  Tax Year 2026 documents (source 5). No `2027.js` was written.
- Timing: DFA released the 2026 formula and forms in December 2025 (AR4EC posted 12/09/2025,
  Bloomberg report dated December 19, 2025). Expect the 2027 release in December 2026.
- Enacted law: Act 1 sets the 3.7% top individual rate for tax years beginning on or after
  January 1, 2026 with no later step. Its 2027 provisions concern corporations only (source 9).
- The standard deduction rose from $2,410 in 2025 to $2,470 in 2026 and the brackets were adjusted
  (sources 10 and 12). Act 1 widens the annual inflation adjustment to cover tables (a)(1) through
  (a)(4) of the rate section (source 9). The 2027 numbers will differ and cannot be derived from
  the 2026 pack.
