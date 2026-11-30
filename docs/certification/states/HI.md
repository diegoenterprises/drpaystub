# Hawaii (HI) — state income tax withholding, certification notes

Status: **DONE** for wages paid in 2026. No 2027 pack (2027 tables are proposed, not adopted).
Researched and written on 2026-11-29. Files: `services/tax-engine/states/HI/formula.js`,
`services/tax-engine/states/HI/2026.js`, `tests/states/HI.test.js`.

## Sources (all fetched 2026-11-29)

| # | Document | Publisher | Revision | What was read |
|---|----------|-----------|----------|---------------|
| 1 | [Appendix 2: Income Tax Withholding Tables for Taxable Years Beginning After December 31, 2025](https://files.hawaii.gov/tax/legal/har_temp/Appendix2_Income_Tax_WH_Tables_TY_after_12-31-25.pdf) (the appendix incorporated by Hawaii Administrative Rules §18-235-61-06) | Hawaii Department of Taxation | Dated June 30, 2025 on its first page; rule amendment effective December 5, 2025 | Part 1 "Annualized Income Tax Withholding" (pp. B-1, B-2): allowance values, worked example, ANNUAL PAYROLL PERIOD rate schedules. Part 2 "Alternative Method": per-period allowance values and schedules (weekly, biweekly, semimonthly, monthly, daily or miscellaneous). Weekly wage-bracket tables: six rows. The PDF text available to the fetch tool ended inside the wage-bracket tables. |
| 2 | [Booklet A, Employer's Tax Guide (Rev. 2025)](https://files.hawaii.gov/tax/news/pubs/25BkltA.pdf) | Hawaii Department of Taxation | Rev. 2025. Appendix cover: "Effective as of December 5, 2025 for withholding January 1, 2026 and thereafter" | Sections 11, 12, 14, 15 and the table of contents (Appendix Part 1 p. 20, Part 2 p. 21, Part 3 p. 26). The fetch tool returned only the first 62,384 characters, which stop in Section 16, so the Appendix itself was read from source 1, the rule appendix that Booklet A reprints. |
| 3 | [Department of Taxation Announcement No. 2025-07](https://files.hawaii.gov/tax/news/announce/ann25-07.pdf) | Hawaii Department of Taxation | December 1, 2025 | Adoption of amended HAR §18-235-61-06 for taxable years beginning after December 31, 2025. Public hearing October 30, 2025. Rule effective December 5, 2025. Points to Booklet A for 2026. |
| 4 | [Public hearing notice, HAR §18-235-61-06](https://files.hawaii.gov/tax/legal/har_temp/Public_hearing_Oct_31_2025_182356106.pdf) | Hawaii Department of Taxation | Hearing October 30, 2025 | Names the appendix: "Appendix 2: Income Tax Withholding Tables for Taxable Years Beginning After December 31, 2025 (June 30, 2025)". |
| 5 | [Form HW-4, Employee's Withholding Allowance and Status Certificate](https://files.hawaii.gov/tax/forms/current/hw4_i.pdf) | Hawaii Department of Taxation | Rev. 2022 | Marital status boxes (Section A line 3), HW-4 Worksheet lines A-I, employer default when no HW-4 is filed. |
| 6 | [2026 Employer Payroll Updates](https://tax.hawaii.gov/?p=245718) and [Withholding Tax – For Employers](https://tax.hawaii.gov/?p=12716) | Hawaii Department of Taxation | Pages last updated January 12 and January 14, 2026 | Booklet A (Rev. 2025) is the current guide. Tables are scheduled to update yearly through 2031. |
| 7 | [Hawaii State Income Tax Withholding, NFC-26-1768321238](https://help.nfc.usda.gov/bulletins/2026/1768321238.htm) | USDA National Finance Center | Published August 17, 2026 | Cross-check only. |

## Formula (Appendix Part 1, annualized method)

1. Annual wage = wage for the payroll period x number of payroll periods in the year.
2. Subtract the number of withholding allowances (Form HW-4 line 4) x **$1,144**.
3. Subtract the extra lump sum withholding allowance, **$4,350**.
4. If the balance is zero or negative, nothing is withheld (Part 2: "If balance is negative, employee's wage is fully exempt").
5. Annual tax from the ANNUAL PAYROLL PERIOD schedule: "A. Single Persons - Including Unmarried Heads of Household" or "B. Married Persons".
6. Prorate the annual tax to the payroll period and round to the cent.

Rate schedules (amount of wages after subtracting withholding allowances; "Over / But not over"):

| Single: over | Tax | Married: over | Tax |
|---|---|---|---|
| $0 | 1.40% of the excess over $0 | $0 | 1.40% of the excess over $0 |
| $9,600 | $134.00 + 3.20% | $19,200 | $269.00 + 3.20% |
| $14,400 | $288.00 + 5.50% | $28,800 | $576.00 + 5.50% |
| $19,200 | $552.00 + 6.40% | $38,400 | $1,104.00 + 6.40% |
| $24,000 | $859.00 + 6.80% | $48,000 | $1,718.00 + 6.80% |
| $36,000 | $1,675.00 + 7.20% | $72,000 | $3,350.00 + 7.20% |
| $48,000 | $2,539.00 + 7.60% | $96,000 | $5,078.00 + 7.60% |
| $125,000 | $8,391.00 + 7.90% | $250,000 | $16,782.00 + 7.90% |

The top rate printed in both withholding schedules is 7.90%.

Official worked example (Part 1): weekly wage $500, single, 3 allowances. $500 x 52 = $26,000.00.
Allowances $1,144 x 3 = $3,432.00. Lump sum $4,350.00. Amount subject to withholding $18,218.00.
Tax $288.00 + 5.5% x $3,818 = $497.99. Weekly tax $497.99 / 52 = **$9.58**. The module returns 958 cents.

### Rounding

Neither Part 1 nor Part 2 states a rounding rule. The Part 1 example carries cents ($497.99, $9.58), so the
module rounds the per-period amount to the nearest cent, half up. Booklet A section 15(a) adds: "You are
not required to withhold tax of less than ten cents from a single wage payment." That sentence is
permissive, so the module still returns amounts under ten cents.

### Schedule boundaries

The schedules are printed "Over / But not over", so an amount exactly on a boundary stays in the lower
row (taxable $9,600 = 1.40% x $9,600 = $134.40, while $9,601 = $134.00 + 3.2% x $1). The module uses its
own lookup for this instead of `_lib.taxFromExcessTable`, which treats a boundary amount as the higher row.

### Payroll periods

* Weekly, biweekly, semimonthly, monthly: annualize with 52, 26, 24, 12.
* Quarterly, semiannual, annual: Booklet A section 15(d) says to "compute the required withholding for the
  average wage for one month and multiply by the number of months". The module computes the monthly
  amount to the cent and multiplies by 3, 6 or 12.
* **Daily (payPeriodsPerYear 260): prorated over 365 days, not 260.** Part 1 gives no daily multiplier.
  The Department's own daily or miscellaneous payroll period figures in Part 2 are the annual amounts
  divided by 365: one allowance $3.13 ($1,144 / 365), lump sum $11.92 ($4,350 / 365), first bracket $26
  ($9,600 / 365). Booklet A section 14(b) says a daily payroll period is withheld on the daily wage, and
  section 15 says tables and formulas should give substantially the same result. Annualizing a daily wage
  by 365 reproduces the Part 2 daily figures within 3 cents. Annualizing by 260 would withhold about 11%
  less than Hawaii's daily table on a $250 day. Consequence: `scripts/check-state-module.js HI` prints one
  warning that a $65,000 salary paid daily withholds $439.92 a year more than the other frequencies. That
  is the official daily table at work, not a defect. The basis is the rule-pack value `dailyPeriodsPerYear`.

## Default certificate mapping (Form HW-4, Rev. 2022)

HW-4 line 3 boxes: "Single", "Married", "Married, but withhold at higher Single rate", "Certified Disabled
Person (not subject to withholding)", "Nonresident Military Spouse (not subject to withholding)".

| Wizard filing status | Schedule | Allowances assumed |
|---|---|---|
| single | Single | 1 (line A) + dependents (line E) + age 65 (line D, max 1) |
| marriedJoint | Married | 1 (line A) + 1 spouse (line C) + dependents + age 65 (max 2) |
| marriedSeparate | Single ("Married, but withhold at higher Single rate") | 1 + dependents + age 65 (max 1) |
| headOfHousehold | Single (Booklet A section 15(b): treat a head of household as Single) | 1 + 1 head of household (line F) + dependents + age 65 (max 1) |

* `age65OrBlindCount` maps to HW-4 worksheet line D, which grants 1 allowance if the employee or spouse
  is 65 or older and 2 if both are. HW-4 has no allowance for blindness (a certified blind, deaf or totally
  disabled person is instead not subject to withholding, which needs a certificate the wizard does not
  collect). Counts above the line D maximum are ignored and the assumption list says so.
* Not assumed: worksheet line B ("Enter 1 if: 1. You are single and have only one job OR 2. You are
  married, have only one job, and your spouse does not work"), line G (tax credits of $250 or more) and
  line H (itemized deductions). CONTRACT.md limits the default to personal allowances. **Open question
  for the reviewer:** an employee with one job who completes the whole worksheet would claim one more
  allowance (line B), which lowers annual withholding by $1,144 x the marginal rate (at most $90.38).
  Pass `certificate.allowances` to override, or raise the default in `certificateDefaults` if the product
  should assume line B.
* No Form HW-4 on file (not the wizard default): Booklet A section 12 and the form require withholding
  as single with no allowances. Pass `certificate: { stateFilingStatus: "S", allowances: 0 }`.
* Hawaii does not allow an "exempt" claim. `certificate.exempt: true` is for the two not-subject boxes.

Certificate keys: `stateFilingStatus` ("S" or "M"), `allowances`, `additionalWithholdingCents` (HW-4 line 5),
`exempt`. The result is capped at the wages paid.

## Tests (`tests/states/HI.test.js`, 23 tests)

* The official Part 1 worked example, with every intermediate figure.
* Six rows of the weekly wage-bracket tables, 0 to 10 allowances each (66 printed amounts): single rows
  $300-$320, $500-$520, $1,000-$1,020, $2,000-$2,020 and married rows $700-$720, $1,500-$1,520. The
  tables are whole dollars computed at the bracket midpoint, so each assertion allows $0.50.
* Seven Part 2 alternative-method figures (weekly, biweekly, semimonthly, monthly, daily; single and
  married; middle and top brackets), each within 5 cents of the annualized result.
* Boundary row, quarterly / semiannual / annual rule, fully exempt wages, additional withholding.
* Four wizard-only tests pinning the default mapping for all four filing statuses.

## Cross-checks

* NFC bulletin NFC-26-1768321238 prints the same allowance ($1,144), lump sum ($4,350) and both rate
  schedules. NFC applied them from Pay Period 15, 2026 and describes the lump sum as rising "from $1,650
  to $4,350". That is NFC's own implementation date. Hawaii's rule and Booklet A apply the $4,350 tables
  to withholding from January 1, 2026.
* Every base amount in the annual schedules and in all ten Part 2 schedules was recomputed from the
  thresholds and rates and matches the printed figure.
* A scan of 5 pay frequencies, both schedules and 0, 1, 2, 3, 5 and 10 allowances, up to $600,000 a year
  ($2,000 a day), found the annualized result within 4.4 cents of the Part 2 alternative method everywhere.

## Mid-year changes in 2026

None found. The withholding rule was amended once, effective December 5, 2025, for withholding from
January 1, 2026. The Department's announcements list for 2026 (2026-01 through 2026-10, the latest dated
October 6, 2026) has no title about employer withholding. Announcement 2026-06 (2026 session laws) was
read and lists no change to 2026 employer wage withholding. Act 35 of 2026 (Internal Revenue Code
conformity, taxable years beginning after December 31, 2025) changes return-level deductions. No amended
withholding rule or announcement followed it.

## Not verified

* The Booklet A Appendix pages themselves (pp. 20-26 of the booklet) were beyond what the fetch tool
  returned. The numbers come from the rule appendix (source 1), which Booklet A reprints and which
  Announcement 2025-07 ties to the same booklet. A reviewer with the PDF can confirm page 20 in a minute.
* All sources were read through the fetch tool's text extraction, not from the raw PDF. Arithmetic
  recomputation of every base amount and the 66 wage-bracket amounts guards against transcription error.
* The proposed 2027 appendix (Appendix 3) could not be opened, see below.

## 2027 status

**No official 2027 withholding tables as of 2026-11-29. No `2027.js` was written. The 2026 pack must not be
carried into 2027: new tables are certain.**

* Proposed, not adopted: the [Tax Law and Rules page](https://tax.hawaii.gov/legal/taxlawandrules/)
  (last updated September 23, 2026) lists "Proposed Administrative Rules Relating to Income Tax
  Withholding for Tax Year 2027", dated 8-31-2026
  ([standard](https://files.hawaii.gov/tax/legal/har_temp/8-31-2026_STANDARD_HAR-235_W-H_Tables_Amend_Comp.pdf),
  [Ramseyer](https://files.hawaii.gov/tax/legal/har_temp/8-31-2026_RAMSEYER_HAR-235_W-H_Tables_Amend_Comp.pdf)).
  The Ramseyer text repeals Appendix 1 (tax year 2025) and Appendix 2 (the 2026 tables) and adds
  "Appendix 3: Income Tax Withholding Tables for Tax Year 2027 (August 1, 2026)". Its effective date line
  is blank. The Appendix 3 PDF link returned an error on every attempt, so the proposed 2027 numbers were
  not read.
* No adoption announcement: the announcements list ends at 2026-10 (October 6, 2026). Last year the
  adoption was announced on December 1, 2025 (Announcement 2025-07) and took effect December 5, 2025,
  with Booklet A issued the same month. Expect the same timing: early December 2026.
* Enacted changes for 2027:
  * Act 46, Session Laws of Hawaii 2024, phases in higher standard deductions and wider brackets. The
    Department's payroll page says the withholding tables update yearly through 2031.
  * Act 24 of 2026 (SB 3125), per [Announcement No. 2026-06](https://files.hawaii.gov/tax/news/announce/ann26-06.pdf)
    (July 31, 2026): the second bracket rate falls from 3.2% to 2.5%, the third from 5.5% to 5%, and a new
    13% top bracket applies above $500,000 (single), $750,000 (head of household) and $1,000,000 (joint),
    listed for tax years 2027 and 2029. The phase-in by year was not read in detail.
  * Act 118 of 2026 (SB 2881): elective withholding on retirement distributions (Form 1099-R) for taxable
    years beginning after December 31, 2026. Not employer wage withholding.
* A statute does not fix every 2027 withholding number (the allowance value, the lump sum and the
  truncated withholding schedule are set by the Department's rule), so nothing was extrapolated.
* To finish 2027: read Appendix 3 once the rule is adopted (or Booklet A, Rev. 2026), add `HI/2027.js` with
  the new allowance value, lump sum and both schedules, and add the Part 1 example of that appendix as a
  test. `formula.js` needs no change unless the method itself changes.
