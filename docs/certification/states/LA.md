# Louisiana (LA) state income tax withholding: certification notes

Status: DONE for wages paid in 2026. No 2027 pack (the 2027 standard deduction amounts are not
published). Researched 2026-11-29. Every number in `services/tax-engine/states/LA/2026.js` was
read from the Louisiana Department of Revenue documents listed below, fetched in this session.

## Sources

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | Form R-1306, Louisiana Withholding Tables and Formulas, "Effective on or after January 1, 2026" | Louisiana Department of Revenue (LDR) | (1/26) | https://dam.ldr.la.gov/taxforms/1306-1-26.pdf | Formulas, Examples 1 and 2, pay-period list, six wage-bracket tables |
| 2 | RULE, Income Tax Withholding Tables (LAC 61:I.1501) | LDR, Tax Policy and Planning Division | Louisiana Register Vol. 52, No. 5, May 20, 2026, pp. 749-758 | https://dam.ldr.la.gov/lawspolicies/Witholding%20Tables.pdf | Permanent rule with the same formulas and tables |
| 3 | DECLARATION OF EMERGENCY, Income Tax Withholding Tables (LAC 61:I.1501) | LDR | Louisiana Register January 2026, 2601#014; effective January 1, 2026, for 180 days | https://www.doa.la.gov/media/0uafjmat/2601emr014.pdf | Legal basis from January 1, 2026 |
| 4 | Notice of Intent, Income Tax Withholding Tables (LAC 61:I.1501), and its repromulgation | LDR | Louisiana Register February 20, 2026, pp. 308-317; comments due March 24, 2026 | https://dam.ldr.la.gov/lawspolicies/02-10-2026%20Proposed%20Regulation.pdf and https://dam.ldr.la.gov/lawspolicies/1501-OSR.pdf | Rulemaking history |
| 5 | Revenue Information Bulletin No. 26-005, Withholding Tax: Notice Concerning Updated Withholding Tables, Effective January 2026 | LDR | January 12, 2026 | https://dam.ldr.la.gov/lawspolicies/RIB%2026-005-Updated%20Withholding%20Tables.pdf | What changed for 2026 and why |
| 5a | Revenue Information Bulletin No. 26-019, Individual Income Tax: Inflation Adjustment to Standard Deduction and Retirement Income Exemption | LDR | September 28, 2026 | https://dam.ldr.la.gov/lawspolicies/RIB%2026-019.pdf | Official tax year 2026 return amounts (not a withholding change) |
| 6 | Form R-1300 (L-4), Employee's Withholding Certificate | LDR | (1/26) | https://dam.ldr.la.gov/taxforms/1300-1-26-F.pdf | Certificate lines |
| 7 | Tax Forms for Businesses, withholding; Policies list | LDR | viewed 2026-11-29 | https://revenue.louisiana.gov/tax-forms/businesses/?tax_type=withholding and https://revenue.louisiana.gov/tax-policy/policies?types=severance | R-1306 "January 01, 2026 - present" is the edition in force; 2026 bulletins issued |
| 8 | Form R-1306 (1/25) and the June 20, 2025 rule (LR 51:809) | LDR | 2025 | https://dam.ldr.la.gov/taxforms/1306-1-25.pdf and https://dam.ldr.la.gov/lawspolicies/LAC%2061.I.1501%20(Rule).pdf | Prior year, for comparison ($12,500 / $25,000) |
| 9 | Louisiana State Income Tax Withholding, NFC-26-1767639939 | USDA National Finance Center | published 2026-09-04, effective Pay Period 15, 2026 | https://help.nfc.usda.gov/bulletins/2026/1767639939.htm | Cross-check only |
| 10 | HB 667, 2025 Regular Session (bill status) | Louisiana Legislature | viewed 2026-11-29 | https://legis.la.gov/legis/BillInfo.aspx?s=25RS&b=HB667 | A rate-reduction bill that was not enacted |

## The formula in plain steps (source 1, page 2; LAC 61:I.1501.D)

"Formulas - Based on a 3.09% Withholding Rate":

| Form L-4 Block A | Who | Formula |
|------------------|-----|---------|
| 0 | No standard deduction | `W = S * .0309` |
| 1 | Single individual and married-separate | `W = (S - (12,875/N)) * .0309` |
| 2 | Married-joint return, qualifying surviving spouse, or head of household | `W = (S - (25,750/N)) * .0309` |

`W` is the withholding tax per pay period, `S` is the employee's salary per pay period, `N` is
the number of pay periods. "If any of the variables in the formula are negative, the negative
variable should be considered zero." Form L-4 Line 7 then increases or decreases the amount per
pay period; a decrease cannot take the withholding below zero.

Official examples (reproduced exactly by the tests):

* Example 1: claims "1", paid $700 weekly: (700 - 247.60) * .0309 = $13.98.
* Example 2: claims "2", paid $4,600 bi-weekly: (4,600 - 990.38) * .0309 = $111.54.

**Rounding.** R-1306 has no rounding instruction. It says "Unless otherwise indicated, amounts
listed in the tables indicate dollars and cents", and its examples are in cents. The module rounds
the per-period amount to the nearest cent, half up. The annual table confirms half up: the row
0.00 - 2,500.00 prints 38.63 for 1,250 x .0309 = 38.625.

**The 3.09% rate.** The statutory individual income tax rate is a flat 3%; the withholding formula
has used .0309 since the 2025 reform (Act 11 of the 2024 Third Extraordinary Session). The module
uses the withholding rate printed in the formula.

## Default certificate mapping (wizard facts to Form L-4)

| Wizard filing status | Block A |
|----------------------|---------|
| single | 1 |
| marriedSeparate | 1 |
| marriedJoint | 2 |
| headOfHousehold | 2 |

* The 2026 Form L-4 has no entry for dependents, personal exemptions, age 65 or blindness, so the
  wizard's dependents and age 65 / blind counts do not change Louisiana withholding. The module
  says so in `assumptions`.
* The form tells married employees with a working spouse or more than one job that they may enter
  "0". The contract default is one job in the household, so "2" is assumed for married filing
  jointly.
* If the employee files no certificate the employer withholds "without any standard deduction"
  (`certificate.standardDeductionClaim = 0`).
* Certificate keys: `standardDeductionClaim` (0, 1, 2), `additionalWithholdingCents` (Line 7,
  may be negative), `exempt`.

## Verification performed

* `node --test tests/states/LA.test.js`: 40 tests, all pass.
* `node scripts/check-state-module.js LA`: OK.
* Examples 1 and 2: exact.
* Wage-bracket tables of R-1306 (1/26): 28 rows across the Daily, Weekly, Biweekly, Semi-Monthly,
  Monthly and Annual tables, all three columns (84 cells), first row and last row of each table
  included. Every cell equals the formula at the midpoint of the salary range (for example
  990.01 - 1,010.00 is computed on 1,000.00), to the cent.
* The same rows read from the Emergency Rule and the Weekly rows read from the May 20, 2026 Rule
  carry the same amounts.
* NFC cross-check (source 9): $12,875 single, $25,750 married with the full deduction, 3.09%,
  head of household and qualifying surviving spouse "must use the Married taxpayer formula".
  Agrees.

## Points a reviewer should know

1. **Daily pay periods: 260, not 365.** The formula page of R-1306 lists "Number of Pay Periods
   in a year: Daily payroll 365". The Daily wage-bracket table in the same document, and in LAC
   61:I.1501, is computed with 260: row 192.01 - 194.00 prints 4.43 in column 1, which is
   (193 - 12,875/260) x .0309 = 4.43; with 365 it would be 4.87. The engine's daily frequency is
   260 pay periods, and the module uses N = 260, so it reproduces the official Daily table. The
   count is the pack parameter `dailyPayPeriodsInFormula`, so a reviewer who prefers the printed
   365 can change one number. An employer that really pays 365 times a year is not a case the
   wizard has.
2. **Typo in the table instructions.** R-1306 says an employee who claims "2" should "use column
   1". The formula and the table itself give claim "2" the $25,750 deduction (column 2). The
   module follows the formula.
3. **The withholding deduction is slightly larger than the 2026 return amount.** RIB 26-005 said
   the $12,875 and $25,750 amounts rest on CPI-U data available December 1, 2025, and that the
   official 2026 amounts "may differ slightly". RIB 26-019 (September 28, 2026) then set the tax
   year 2026 standard deduction at $12,838 (single, married filing separately) and $25,676
   (married filing jointly, head of household, qualifying surviving spouse), a 2.7% adjustment.
   RIB 26-019 does not mention withholding, the permanent Rule of May 20, 2026 keeps 12875 in the
   formula, and R-1306 (1/26) is still the edition listed as in force. The module therefore keeps
   $12,875 / $25,750. The effect is about $1.14 a year of lower withholding for a single
   employee ($37 x 3.09%) and $2.29 for a joint one ($74 x 3.09%).
4. Quarterly and semiannual pay periods are not in the R-1306 list; the formula is applied with
   N = 4 and N = 2.

## Mid-year changes in 2026

None in the numbers. The Emergency Rule applied the 2026 tables from January 1, 2026 ("first
wage payment made after December 31, 2025") and was good for 180 days. The permanent Rule was
published May 20, 2026 (LR 52:749-758), before the Emergency Rule lapsed, with the same formulas
and tables. RIB 26-019 (September 28, 2026) set the 2026 return amounts at $12,838 / $25,676 and
did not change the withholding formula (see point 3 above). One pack with
`effectiveFrom: "2026-01-01"` covers the year.

## 2027 status

* **No 2027 withholding tables or formulas are published.** The LDR forms page lists R-1306 with
  the period "January 01, 2026 - present" and no 2027 edition. The LDR news page (ten 2026 items
  listed, the latest dated August 31, 2026) has nothing on withholding or the 2027 standard
  deduction.
* **The 2027 standard deduction will change.** R.S. 47:294(B) adjusts the standard deduction each
  year by the percentage increase in CPI-U for the prior calendar year (RIB 26-005, RIB 26-019).
  The 2027 amounts are therefore not fixed by a number in statute and cannot be written yet. The
  LDR policy list (through RIB 26-025 of November 19, 2026) has no 2027 withholding bulletin.
* **When to expect them.** For 2026 the amounts came by Emergency Rule in the January 2026
  Louisiana Register (effective January 1, 2026), with RIB 26-005 on January 12, 2026 and the
  permanent Rule on May 20, 2026. Expect the 2027 Emergency Rule and R-1306 (1/27) in late
  December 2026 or January 2027.
* **Rate.** No enacted change to the 3% rate or the .0309 withholding rate for 2027 was found.
  HB 667 of the 2025 Regular Session ("Reduces the rate of the individual income tax") passed the
  House on 05/07/2025; its last action is the referral to the Senate Committee on Revenue and
  Fiscal Affairs on 05/12/2025 and it has no Act number.
* **Limit of this research:** the session's web search budget ran out before a dedicated search
  of 2026 Louisiana session laws could be run. A reviewer should confirm that no 2026 act changes
  the individual income tax rate for 2027.
* No `2027.js` was written. Wages paid in 2027 before LDR publishes must not silently reuse
  $12,875 / $25,750 without a reviewer's decision; LDR's 2026 Emergency Rule told employers to use
  the new tables from the first wage payment of the year.
