# Alabama (AL) state income tax withholding: certification notes

Status: DONE for wages paid in 2026. No 2027 pack (nothing official published for 2027).
Researched 2026-11-29. Every number in `services/tax-engine/states/AL/2026.js` was read from the
Alabama Department of Revenue documents listed below, fetched in this session.

## Sources

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | Withholding Tax Tables and Instructions for Employers and Withholding Agents | Alabama Department of Revenue (ALDOR) | "REVISED January 2026" | https://www.revenue.alabama.gov/wp-content/uploads/2026/01/whbooklet_0126.pdf | Formula (lines 1-6), worked example, Schedule of Standard Deduction Amounts, weekly wage-bracket table, rounding sentence |
| 2 | Form A4, Employee's Withholding Tax Exemption Certificate | ALDOR | Rev. 4/2025 | https://revenue.alabama.gov/wp-content/uploads/2025/04/A4_0425.pdf | Certificate lines and personal exemption amounts |
| 3 | Income Tax Withholding (tax type page) | ALDOR | page updated 2023-08-10 | https://www.revenue.alabama.gov/tax-types/income-tax-withholding/ | Rates, statutory authority (Sections 40-18-70 to 40-18-91) |
| 4 | Forms archive, withholding category | ALDOR | viewed 2026-11-29 | https://www.revenue.alabama.gov/forms/?amp=&jsf=jet-data-table%3Aform-table&tax=form-categories%3A172 | Confirms the January 2026 booklet is the only edition listed |
| 5 | NOTICE Overtime Exemption Ends June 30, 2025 | ALDOR | posted 2025-06-04 | https://www.revenue.alabama.gov/notice-overtime-exemption-ends-june-30-2025/ | Overtime treatment |
| 6 | Overtime Premium Deduction (Act 2026-604) | ALDOR | page updated 2026-05-13 | https://www.revenue.alabama.gov/individual-corporate/overtime-premium-deduction-act-2026-604/ | Overtime treatment 2026-2028 |
| 7 | Governor Ivey Signs Bill to Provide Tax Relief to Hardworking Alabamians (HB 527) | Office of the Governor | 2026-04-16 | https://governor.alabama.gov/newsroom/2026/04/governor-ivey-signs-bill-to-provide-tax-relief-to-hardworking-alabamians/ | Signing date and scope of HB 527 |
| 8 | Alabama State Income Tax Withholding, NFC-22-1666037747 (current NFC formula) and its predecessor TAXES 22-24 | USDA National Finance Center | published 2022-10-17, effective Pay Period 20, 2022 (TAXES 22-24: 2022-06-27) | https://help.nfc.usda.gov/bulletins/2022/1666037747.htm and https://www.nfc.usda.gov/Publications/HR_Payroll/Taxes/Bulletins/2022/TAXES-22-24.htm | Cross-check only |
| 8a | HB 665 and HB 527, 2026 Regular Session (texts and status) | Alabama Legislature / LegiScan | 2026 | https://alison.legislature.state.al.us/files/pdf/SearchableInstruments/2026RS/HB665-int.pdf , https://legiscan.com/AL/text/HB665/2026 , https://alison.legislature.state.al.us/files/pdf/SearchableInstruments/2026RS/HB527-int.pdf , https://legiscan.com/AL/text/HB527/2026 | HB 665 (reinstate the overtime exemption from 2027) not enacted; HB 527 enacted |
| 9 | HB 389, 2025 Regular Session, introduced text and status | Alabama Legislature / LegiScan | 2025 | https://alison.legislature.state.al.us/files/pdf/SearchableInstruments/2025RS/HB389-int.pdf and https://legiscan.com/AL/text/HB389/2025 | Shows the proposed higher standard deduction was NOT enacted |

Page references in source 1: the formula and its example are on the page that follows the
"Taxpayer Service Centers" page (PDF page 7 or 8, the extracted page markers are ambiguous by one
page), the Schedule of Standard Deduction Amounts and the weekly table start on page 9. The
booklet says "Tax can be computed using the tables provided in this booklet or tax can be computed
using the withholding tax formula" and "The formula should be used by employers who are computing
withholding tax using a computer program."

## The formula in plain steps

1. **Gross income (GI)** = gross wages of the pay period x number of pay periods in the year.
2. **Deductions**
   - **2A Standard deduction** by Form A-4 status and GI:

     | Status | GI at or below | Deduct | Above that | Floor |
     |--------|----------------|--------|------------|-------|
     | 0 or S | $25,999 | $3,000 | less $25 for each $500 increment or part thereof of GI above $25,999 | $2,500 at GI of $35,500 or more |
     | MS | $12,999 | $4,250 | less $88 for each $250 increment or part thereof of GI above $12,999 | $2,500 at GI of $17,750 or more |
     | M | $25,999 | $8,500 | less $175 for each $500 increment or part thereof of GI above $25,999 | $5,000 at GI of $35,500 or more |
     | H | $25,999 | $5,200 | less $135 for each $500 increment or part thereof of GI above $25,999 | $2,500 at GI of $35,500 or more |

   - **2B Federal income tax**: "Actual amount for this payroll period multiplied by number of such
     payroll periods in a year". The module uses the contract input `federalWithholdingCents`
     x `payPeriodsPerYear`.
   - **2C Personal exemption**: none for "0"; $1,500 for "S" or "MS"; $3,000 for "M" or "H".
   - **2D Dependents (other than spouse)** x $1,000 if GI is $50,000 or less; x $500 if GI is
     greater than $50,000 but not more than $100,000; x $300 if GI is greater than $100,000.
3. Add 2A to 2D.
4. **Taxable income** = line 1 minus line 3 (not below zero).
5. **Tax**: status 0, S, H or MS: 2% of the first $500, 4% of the next $2,500, 5% over $3,000.
   Status M: 2% of the first $1,000, 4% of the next $5,000, 5% over $6,000.
6. **Per-period tax** = line 5 / number of pay periods. Form A-4 line 5 (additional amount) is
   added afterwards.

**Rounding.** The booklet says "The tax tables are computed to the nearest dollar" and "When
computing withholding tax using the formula, the tax amount may be rounded to the nearest
dollar." Rounding to the dollar is optional, and the booklet's own example keeps cents ($29.59),
so the module rounds the per-period amount to the nearest cent. Setting
`params.roundPerPeriodTaxToWholeDollars` to `true` switches to whole dollars.

**Worked example in the booklet** (reproduced exactly by test 2): status M, 2 dependents, weekly
wages $850.00, federal withholding $35.19 a week. GI $44,200.00; 2A $5,000.00; 2B $1,830.00;
2C $3,000.00; 2D $2,000.00; total $11,830.00; taxable $32,370.00; tax $20.00 + $200.00 +
$1,318.50 = $1,538.50; weekly $29.59. The booklet notes the example "may not reflect current
Federal tax rates".

## Default certificate mapping (wizard facts to Form A-4)

| Wizard filing status | Form A-4 status | Why |
|----------------------|-----------------|-----|
| single | S (line 2, $1,500) | direct |
| marriedSeparate | MS (line 2, $1,500) | the form has its own married-filing-separately letter |
| marriedJoint | M (line 3, $3,000) | exemption for self and spouse, one job in the household (contract default) |
| headOfHousehold | H (line 3, $3,000) | "single with qualifying dependents" |

* Dependents: the wizard count goes to line 4 (dependents other than the spouse) for every status,
  including H (Alabama gives a head of family the $3,000 exemption plus the dependent amounts).
* Age 65 / blind count: ignored. Form A-4 and the formula have no such exemption. The module says
  so in `assumptions` when the count is above zero.
* Status "0" (no personal exemption, "withholding at the highest rate") is never assumed. It is
  available through `certificate.stateFilingStatus = "0"`. Form A-4 tells the employer to withhold
  at the highest rate when a claimed exemption fails verification.
* Certificate keys: `stateFilingStatus` ("0", "S", "MS", "M", "H"), `dependents`,
  `additionalWithholdingCents`, `exempt`.
* Local occupational taxes of Alabama cities and counties are not administered by ALDOR through
  the state withholding system, so `localComponents` is always empty.

## Overtime pay in 2026

* The exemption of overtime pay from Alabama income tax (Acts 2023-421 and 2024-437) ended
  June 30, 2025. ALDOR: overtime paid after that date is subject to income tax (source 5).
* Act 2026-604 (the Governor signed HB 527, the overtime deduction bill, on April 16, 2026)
  creates an overtime premium deduction for calendar years 2026 through 2028: the lesser of the actual overtime premium or $1,000 per taxpayer per
  year, claimed on the employee's return whether or not the employee itemizes. Employers report
  total overtime wages in Form W-2 Box 16 and the premium in Box 12 with Code TT. ALDOR: "The
  information included in Box 12 will not change wages, withholdings, or taxes on Form W2"
  (source 6).
* The January 2026 booklet does not mention overtime at all.
* Result for this module: every dollar of the period's wages, overtime included, is subject to
  Alabama withholding in 2026. The wizard does not identify overtime separately and does not need
  to.

## Verification performed

* `node --test tests/states/AL.test.js`: 20 tests, all pass.
* `node scripts/check-state-module.js AL`: OK.
* Official worked example: exact ($29.59).
* Schedule of Standard Deduction Amounts: 16 printed rows for married filing joint, head of
  family and single, and 16 rows for married filing separate, checked at both ends of each band.
* Weekly wage-bracket table: all 32 printed amounts of the rows 80-90, 100-110, 150-160, 200-210
  and 250-260, plus the M and H columns of row 300-310, are reproduced.
  * The printed amounts equal the formula at the TOP of each $10 bracket (the "but less than"
    wage), rounded to the nearest dollar. With the midpoint, 4 of those 160 cells differ. With the
    bottom of the bracket, many differ.
  * The table cells include a federal income tax deduction that ALDOR computed and does not
    publish. Only rows where no federal tax is withheld can be reproduced from the formula alone,
    which is why the tests stop at $260 a week (and use only the M and H columns at $310).
  * Not asserted, exploratory only: the rows 300-310, 500-510, 850-860 and 1,000-1,010 (128
    cells) are also reproduced when line 2B is the federal tax of the 2025 IRS percentage method
    (2020-or-later Form W-4, standard schedules, single schedule for 0, S and MS, married schedule
    for M, head-of-household schedule for H, no dependent credit). Those federal schedule values
    were not re-fetched in this session, so this is an observation, not a certified check.
* NFC cross-check (source 8): same standard deduction tables, personal exemptions, dependent
  amounts, federal deduction step and rate schedules. The NFC text has no rounding statement.

## Points a reviewer should know

1. **Cents in the standard deduction scale.** The booklet's scale and schedule are printed in
   whole dollars ("$25,999 or less", "above $25,999", schedule rows "0 - 25,999",
   "26,000 - 26,499"). Annualized wages can carry cents, so the module drops the cents of GI
   before the lookup: the deduction steps down at exactly $26,000.00, $26,500.00 and so on
   ($13,000.00, $13,250.00 for MS). The NFC formula puts the steps at the same places ("over
   $25,999.99 but not over $26,499.99"). Reading the booklet sentence literally on a GI such as
   $25,999.48 would deduct one increment a dollar early; that reading was not adopted. The two
   readings agree for every whole-dollar GI, and the largest possible difference is $175 of
   deduction, about $8.75 of annual tax.
2. **Federal deduction input.** Line 2B needs the federal income tax actually withheld for the
   period. If the caller passes 0, the module deducts nothing and withholds more Alabama tax. The
   paystub calculator must compute federal withholding first and pass it in.
3. **Table extraction.** The booklet was read through the fetch tool's text extraction. The weekly
   table text was partly garbled (dependent headers printed out of order), so the rows were
   validated cell by cell against the formula as described above. The extracted text of the
   booklet (57,214 characters) contains only the weekly table, so no biweekly, semimonthly or
   monthly table row could be checked; those pay frequencies are covered by formula arithmetic.
4. **Head of household with zero dependents** maps to H with no dependent amount. Alabama's H
   status presumes a qualifying dependent; the wizard should supply at least one.
5. Nonresident 30-day safe harbor (Act 2025-334, effective January 1, 2026) is outside the
   contract (resident employee working in the state).

## Mid-year changes in 2026

None found. The ALDOR forms archive lists a single booklet (January 2026). The NFC tax map still
points to its October 2022 Alabama formula. Act 2026-604 does not change withholding.

## 2027 status

* **No 2027 withholding guidance is published.** ALDOR does not reissue the booklet on a fixed
  annual schedule (an October 2024 edition, whbooklet_1024.pdf, appears in search results and was
  not fetched; the edition in force is January 2026). The January 2026 edition remains in force
  until ALDOR revises it.
* **Enacted changes that reach 2027:** Act 2026-604 continues through 2028 and does not affect
  withholding. No enacted change to the standard deduction, personal exemption, dependent
  amounts or rates was found. HB 389 of the 2025 Regular Session would have raised the standard
  deduction and the dependent thresholds for tax years after December 31, 2025, but LegiScan
  shows it died, and the January 2026 booklet still carries the earlier amounts.
* **Overtime in 2027.** HB 665 of the 2026 Regular Session (introduced April 2, 2026) would have
  reinstated the exemption of overtime pay from gross income for "all tax years beginning on and
  after January 1, 2027". LegiScan shows it as introduced only, pending in House Ways and Means
  Education, last action 2026-04-02, so it did not become law. The overtime measure that was
  enacted is HB 527 (LegiScan: "Passed 2026-04-17 - Enacted"; ALDOR calls it Act 2026-604), the
  return deduction. Overtime therefore stays subject to withholding in 2027 unless new
  legislation passes.
* **Limit of this research:** the session's web search budget ran out before a dedicated search
  of 2026 Alabama session laws could be run. A reviewer should confirm before January 2027 that
  no 2026 act changes Sections 40-18-15 or 40-18-19 for 2027 and that ALDOR has not posted a new
  booklet.
* No `2027.js` was written. If nothing changes, the 2026 pack can be carried forward by the
  engine's own policy.
