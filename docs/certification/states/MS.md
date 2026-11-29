# Mississippi (MS) state income tax withholding: certification notes

Status: DONE for wages paid in 2026. A 2027 pack is included on a statutory basis (see
"2027 status"). Researched 2026-11-29. Every number in the rule packs was read from the documents
listed below, fetched in this session.

## Sources

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | Computer Payroll Accounting - For Periods In 2026 (text page and flowchart) | Mississippi Department of Revenue (DOR) | "Revised 8/13/25" | https://www.dor.ms.gov/sites/default/files/business/Computer%20Payroll%20Flowchart%20-%20updated%208-13-25.pdf | The computer formula: codes, STDED, AGP, TI, TAX, PWT, rounding |
| 2 | Pub 89-700-25-1, Withholding Income Tax Tables and Employer Instructions | DOR, Income Tax Bureau | Rev. 07/25, file "revised 1.13.2026" | https://www.dor.ms.gov/sites/default/files/tax-forms/business/89700251revised1.13.2026.pdf | 2026 rate schedule, Exemptions and Deductions Schedule, sections 12, 13, 17 |
| 3 | Withholding tables "Effective January 1, 2026": weekly, bi-weekly, monthly | DOR | 2026 | https://www.dor.ms.gov/sites/default/files/business/Weekly2026.pdf , https://www.dor.ms.gov/sites/default/files/business/Bi-weekly2026.pdf , https://www.dor.ms.gov/sites/default/files/business/Monthly2026.pdf | Test values (Tables A, B, C) |
| 4 | Form 89-350-25-8-1-000, Mississippi Employee's Withholding Exemption Certificate | DOR | Rev. 10/25 | https://www.dor.ms.gov/sites/default/files/tax-forms/business/89350258.pdf | Exemption amounts and certificate lines |
| 5 | Withholding Tax page | DOR | viewed 2026-11-29 | https://www.dor.ms.gov/business/withholding-tax | Lists the documents in force: 2026 tables, Pub 89-700, the 8-13-25 flowchart |
| 6 | House Bill 1, 2025 Regular Session, as sent to the Governor (Laws 2025, ch. 435; approved March 27, 2025) | Mississippi Legislature | 2025 | https://billstatus.ls.state.ms.us/documents/2025/html/HB/0001-0099/HB0001SG.htm (history: https://billstatus.ls.state.ms.us/2025/pdf/history/HB/HB0001.xml) | Statutory rate schedule, Section 27-7-5 |
| 7 | 2025 Legislation and 2026 Legislation summaries | DOR | 2025, 2026 | https://www.dor.ms.gov/forms-resources/laws-regulations/2025-legislation , https://www.dor.ms.gov/forms-resources/laws-regulations/2026-legislation | HB 1 summary; no 2026 act changes the rate, exemptions or standard deduction |
| 8 | Mississippi State Income Tax Withholding, NFC-26-1768327516 | USDA National Finance Center | published 2026-06-09, effective Pay Period 09, 2026 | https://help.nfc.usda.gov/bulletins/2026/1768327516.htm | Cross-check only |

## The formula in plain steps (source 1)

Inputs: `MS` marital status code, `EX` exemption claimed (Form 89-350 Line 6), `PPAY` gross pay of
the period, `PERIOD` pay periods in the year (Annually 1, Monthly 12, Semi-monthly 24, Bi-weekly
26, Weekly 52, Daily (Misc.) 260).

| Code | Meaning | Form 89-350 | STDED |
|------|---------|-------------|-------|
| S | Single | Line 1 | $2,300 |
| M | Married - one spouse employed | Line 2(a) | $4,600 |
| B | Married - both spouses employed | Line 2(b) | $2,300 |
| H | Head of Family | Line 3 | $3,400 |

1. Determine `STDED` from the code.
2. `AGP = PPAY * PERIOD`.
3. `TI = AGP - (EX + STDED)`.
4. `TAX`: if TI is less than $0.01, no tax. If TI is greater than $10,000,
   `TAX = (TI - 10,000) * .04` ("4.0% of TI in excess of $10,000"). Otherwise zero.
5. `PWT = TAX / PERIOD`, "ROUND TO WHOLE DOLLARS".
6. Add the additional dollar amount per pay period if agreed to by the employer (Form 89-350
   Line 7), "ROUND TO WHOLE DOLLARS".

Pub 89-700 section 17 states the same computation in words and section 13(e) says the amount
"should be rounded to the nearest whole dollar". The module rounds half a dollar up.

The text page of the flowchart lists three standard deductions (Married $4,600, Head of Family
$3,400, Single $2,300). The flowchart itself has four decision boxes (M, B, H, S) and four
assignments (4,600 once, 3,400 once, 2,300 twice), and Pub 89-700 section 17 says "$2,300.00 for
married individuals (both spouses employed)". Code B therefore uses $2,300.

Quarterly (4) and semiannual (2) pay periods are not in the Department's list. The module
annualizes with the period count, which is what section 17 prescribes ("gross pay for the pay
period multiplied by the number of pay periods in the calendar year").

## Exemption amounts (sources 2 and 4)

| Form 89-350 line | Amount |
|------------------|--------|
| 1 Single | $6,000 |
| 2(a) Married, spouse not employed | $12,000 |
| 2(b) Married, spouse employed | the part of $12,000 claimed by this spouse, in multiples of $500 |
| 3 Head of family | $9,500 ($8,000 + $1,500 for the dependent required for the status) |
| 4 Dependents | $1,500 each (head of family: excluding the one required for the status) |
| 5 Age 65 or over, blind (taxpayer and spouse only) | $1,500 each |
| 6 Total | the `EX` of the formula |

If the employee files no certificate, the employer withholds "on total wages without the benefit
of exemption" (code S with EX 0 in this module, the NFC default as well).

## Default certificate mapping (wizard facts to Form 89-350)

| Wizard filing status | Code | Line 6 exemption assumed |
|----------------------|------|--------------------------|
| single | S | 6,000 + 1,500 x dependents + 1,500 x age65OrBlindCount |
| marriedJoint | M | 12,000 + 1,500 x dependents + 1,500 x age65OrBlindCount (one job in the household, contract default) |
| marriedSeparate | B | 6,000 + 1,500 x dependents + 1,500 x age65OrBlindCount |
| headOfHousehold | H | 9,500 + 1,500 x (dependents - 1, not below 0) + 1,500 x age65OrBlindCount |

* Form 89-350 has no "married filing separately" line. A married employee who will file
  separately has a spouse with separate income, which is the Line 2(b) case: each spouse claims a
  part of the $12,000. One-half ($6,000) is assumed, and code B carries the $2,300 standard
  deduction, so the result equals the single computation with the same exemption.
* Head of household with zero dependents still gets $9,500: the status itself presumes one
  dependent.
* Certificate keys: `maritalStatusCode` ("S", "M", "B", "H"), `exemptionDollars` (Line 6),
  `additionalWithholdingCents` (Line 7), `exempt` (Line 8, military spouse).

## Verification performed

* `node --test tests/states/MS.test.js`: 39 tests, all pass.
* `node scripts/check-state-module.js MS`: OK.
* DOR wage-bracket tables effective January 1, 2026: 24 rows of Tables A (Single), B (Head of
  Family) and C (Married, spouse not employed) in the weekly, bi-weekly and monthly tables, 178
  printed cells in all, every exemption column of each row. Every cell equals the computer
  formula at the midpoint of the wage bracket, rounded to whole dollars.
* NFC cross-check (source 8): standard deductions $2,300 (single, and married with both spouses
  working), $3,400, $4,600; exemptions $6,000, $9,500, $12,000 and $1,500; "Over $10,000: 4.0% of
  the excess"; round to the nearest dollar. Agrees.
* Statute (source 6): Section 27-7-5(1)(b)(ii) sets 4% for calendar year 2026. Agrees.

## Points a reviewer should know

1. **Table D does not match the computer formula.** The Department's Table D (Married, both
   spouses employed) amounts for 2026 reproduce only with a $4,600 standard deduction (for
   example weekly 700-710, exemption 0: printed 17; the formula with $2,300 gives 19). The
   flowchart, Pub 89-700 section 17 and the NFC bulletin all give $2,300 for that status, and Pub
   89-700 section 13(d) says "In Tables D, the standard deduction is divided equally for both
   taxpayer and spouse." The module follows the computer formula ($2,300). This affects only
   certificate code B, which the wizard reaches only through married filing separately. Table D
   is not used in the tests.
2. **Whole-dollar rounding.** Mississippi withholding is always a whole-dollar amount per pay
   period. Small per-period amounts round to zero (for example $0.34 a week).
3. **Table extraction.** The tables were read through the fetch tool's text extraction and then
   checked cell by cell against the formula; all 178 cells used agree. The first rows of weekly
   Table A came back unreliable from the extraction and were not used. Semi-monthly and daily
   tables were not extracted.
4. The Pub 89-700 file was re-posted on January 13, 2026 ("revised1.13.2026"); what changed in
   that re-post is not stated. Its rate schedule and tables are the 2026 ones.

## Mid-year changes in 2026

None. The 4.0% rate and the tables took effect January 1, 2026. The NFC adopted the 2026 rate
only in Pay Period 09, 2026, which is an NFC processing date and not a state change.

## 2027 status

* **Rate enacted for 2027: 3.75%.** Section 27-7-5(1)(b)(ii), as amended by House Bill 1 of the
  2025 Regular Session (Laws 2025, ch. 435, approved March 27, 2025): 4% for calendar year 2026,
  3.75% for 2027, 3.5% for 2028, 3.25% for 2029, 3% for 2030 and after, on taxable income in
  excess of $10,000; from 2031 further cuts depend on revenue triggers. The DOR's 2025
  legislation summary states the same rates for 2027 through 2030.
* **No other 2027 change found.** The DOR's 2026 legislation summary lists seven income tax
  bills, all credits; none changes the rate, the exemptions or the standard deduction.
* **DOR 2027 withholding documents were not found on 2026-11-29.** The withholding page listed
  only 2026 tables and the 8-13-25 flowchart, a search for "For Periods In 2027" returned only
  the 2026 documents, and `Weekly2027.pdf` (same naming as the 2026 file) did not exist. The 2026
  flowchart is dated 8-13-25 and an earlier flowchart file is named "updated 9-26-24" (seen in
  search results, not fetched), so a 2027 edition was expected by now. It may be posted under a
  different name.
* **`2027.js` is provided on the statutory basis the contract allows.** It applies the statutory
  3.75% rate to the unchanged computer formula; the exemption and standard deduction amounts are
  the unchanged amounts printed in Form 89-350 (Rev. 10/25) and the 2026 flowchart. The 2027
  tests are arithmetic from the statute, not Department table values.
* **Action before January 2027:** open the DOR withholding page, read "Computer Payroll
  Accounting - For Periods In 2027" when posted, and confirm rate 3.75%, STDED and the rounding
  rule against `2027.js`.
