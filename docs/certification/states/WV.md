# West Virginia (WV) state income tax withholding: certification notes

Status: **DONE**. Two 2026 rule packs (the tables changed on April 1, 2026). No 2027 pack: no 2027 tables are published.
Prepared 2026-11-29. All numbers were read from the documents below on that date.

## Sources

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | Form WV IT-100.2A, Tables for Percentage Method of Withholding | West Virginia Tax Division | Footer "March 2026" | https://tax.wv.gov/Documents/Withholding/it100.2a.pdf | Every number of the April 2026 pack: Tables 1-6, both table sets, exemption per period |
| 2 | Form WV IT-100.2B, Employer's Withholding Tax Tables (table method) | West Virginia Tax Division | Footer "March 2026" | https://tax.wv.gov/Documents/Withholding/it100.2b.pdf | Wage-bracket spot values (test anchors) |
| 3 | Form WV IT-104, Employee's Withholding Exemption Certificate | West Virginia Tax Division | Rev. 03/2023 | https://tax.wv.gov/Documents/Withholding/it104.pdf | Lines 1-6; how line 5 selects the table |
| 4 | W. Va. Code 11-21-4j, Rate of tax, taxable years beginning on and after January 1, 2026 | West Virginia Legislature | Enacted by 2026 SB 392 | https://code.wvlegislature.gov/11-21-4J/ | 2026 statutory rates (= One Earner/One Job annual table); no further cut written into the section |
| 5 | W. Va. Code 11-21-4i, Rate of tax, taxable years beginning on and after January 1, 2025 | West Virginia Legislature | 2025 rates | https://code.wvlegislature.gov/11-21-4I/ | Rates of the January - March 2026 pack |
| 6 | W. Va. Code 11-21-4h, Future personal income tax reductions | West Virginia Legislature | Trigger formula | https://code.wvlegislature.gov/11-21-4H/ | 2027 status |
| 7 | "2026 Income Tax Rate Cut" page | West Virginia Tax Division | SB 392 signed March 31, 2026 | https://tax.wv.gov/Individuals/Pages/PersonalIncomeTaxReductionBill.aspx | 5% cut retroactive to January 1, 2026; "The withholding tax tables have been updated for the 2026 tax year" |
| 8 | Administrative Notices 2026 (list) | West Virginia Tax Division | Notices 2026-01 to 2026-07 | https://tax.wv.gov/TaxProfessionals/AdministrativeNotices/Pages/AdministrativeNotices2026.aspx | 2027 status (no personal income tax rate notice) |
| 9 | West Virginia State Income Tax Withholding, bulletin NFC-26-1786455448 | USDA National Finance Center | Published August 11, 2026 | https://help.nfc.usda.gov/bulletins/2026/1786455448.htm | Cross-check of both 2026 annual tables |
| 10 | West Virginia State Income Tax Withholding, bulletin NFC-25-1739898749 | USDA National Finance Center | Published April 1, 2025 (formula effective January 1, 2025) | https://help.nfc.usda.gov/bulletins/2025/1739898749.htm | Both annual tables at the 2025 rates (January - March 2026 pack) |
| 11 | "West Virginia Updates Withholding Tables Following Tax Cut Bill" | Bloomberg Tax (news) | April 1, 2026 | https://news.bgov.com/payroll/west-virginia-updates-withholding-tables-following-tax-cut-bill | Date the Tax Division announced the updated tables (April 1, 2026) |
| 12 | "West Virginia law lowers personal income tax rate retroactive to January 1, 2026" | EY Tax News (news) | April 14, 2026 | https://taxnews.ey.com/news/2026-0864-west-virginia-law-lowers-personal-income-tax-rate-retroactive-to-january-1-2026-updated-withholding-formula-is-now-available | Updated formula "effective immediately" |
| 13 | TSD-381, Withholding Information for Employers | West Virginia Tax Division | Rev. September 2025 | https://tax.wv.gov/Documents/TSD/tsd381.pdf | Read; contains no computation, rounding or default-exemption rule |

Sources 11 and 12 are news reports used only for the announcement date, never for a tax number.

## Formula

IT-100.2A is a set of printed tables with no narrative. For each payroll period:

1. Taxable wage = gross wage minus the printed amount "for Each Exemption Claimed" times the exemptions on Form IT-104 line 4.
   Weekly $38.46, Biweekly $76.92, Semimonthly $83.33, Monthly $166.67, Annual $2,000.00, Daily $7.66.
2. Pick the table set:
   * **Two Earner/Two or More Jobs** ("Married filing jointly, both working/individual earning wages from two jobs"): the standard table.
   * **Optional One Earner/One Job** ("Single, head of household or married with nonemployed spouse"): only when the employee checked Form IT-104 line 5.
3. Tax = amount of the row + percent x (taxable wage minus the row's "of excess over" amount).

Annual tables in force from April 1, 2026 (IT-100.2A Table 5):

| Two Earner/Two or More Jobs: taxable wage | Tax |
|---|---|
| Not over $7,500 | 2.11% |
| Over $7,500, not over $18,750 | $158.25 + 2.81% of excess over $7,500 |
| Over $18,750, not over $30,000 | $474.38 + 3.16% of excess over $18,750 |
| Over $30,000, not over $45,000 | $829.88 + 4.22% of excess over $30,000 |
| Over $45,000 | $1,462.88 + 4.58% of excess over $45,000 |

| Optional One Earner/One Job: taxable wage | Tax |
|---|---|
| Not over $10,000 | 2.11% |
| Over $10,000, not over $25,000 | $211.00 + 2.81% of excess over $10,000 |
| Over $25,000, not over $40,000 | $632.50 + 3.16% of excess over $25,000 |
| Over $40,000, not over $60,000 | $1,106.50 + 4.22% of excess over $40,000 |
| Over $60,000 | $1,950.50 + 4.58% of excess over $60,000 |

The One Earner/One Job annual table equals the statutory schedule of W. Va. Code 11-21-4j(a). The NFC bulletin of August 11, 2026 prints the same two annual tables.

### How the module applies it

* Weekly, biweekly, semimonthly, monthly, annual and daily pay: the printed Table 1-6 rows are stored in the pack and applied **as printed** (thresholds, amounts and per-period exemption). The printed per-period amounts differ by a cent or two from annual amount / pay periods in several rows (for example biweekly Two Earner $31.90 against 829.88 / 26 = 31.92); the printed figures were transcribed twice in separate passes and both passes agree on all 60 rows.
* Quarterly and semiannual pay (not printed by West Virginia): wages are annualized, the annual table is applied with $2,000 per exemption, and the tax is divided by the number of pay periods. This is stated in `assumptions`.
* "Over X but not over Y": an amount exactly on a boundary uses the lower row.
* Rounding: IT-100.2A and TSD-381 give no rounding instruction, so the pay-period amount is rounded to the nearest cent. (NFC rounds its biweekly result to the nearest dollar; that is NFC's own payroll convention and is not followed. IT-100.2B, the wage-bracket alternative, is in whole dollars.)

## Mid-year change in 2026 (two packs)

* Senate Bill 392 was signed March 31, 2026. It enacted W. Va. Code 11-21-4j: every rate cut 5% (2.22 / 2.96 / 3.33 / 4.44 / 4.82% become 2.11 / 2.81 / 3.16 / 4.22 / 4.58%), in effect June 12, 2026, retroactive to January 1, 2026.
* The Tax Division announced updated withholding tables on April 1, 2026 (IT-100.2A and IT-100.2B, both dated "March 2026"); the updated formula was "effective immediately". Neither form prints an effective date.

| Pack | `effectiveFrom` | `status` | Content |
|------|-----------------|----------|---------|
| 1 | 2026-01-01 | `carried-forward` | The 2025 tables that stayed in force until the update. Rates and the One Earner brackets from W. Va. Code 11-21-4i(a); the Two Earner annual table (brackets at 75% of the statutory ones: $166.50, $499.50, $874.13, $1,540.13) from NFC-25-1739898749, which also restates the One Earner table. |
| 2 | 2026-04-01 | `official` | IT-100.2A, March 2026, all printed tables. |

Limits of pack 1:

* The January 2025 edition of IT-100.2A was replaced at its URL by the March 2026 edition and could not be retrieved. Pack 1 therefore carries the two **annual** tables only and annualizes wages for every payroll period. Against the superseded printed per-period tables this can differ by a few cents per pay period.
* The Two Earner bases of pack 1 come from the NFC transcription; they equal the cumulative tax computed from the statutory rates on the 75% brackets (checked by hand).
* The retroactive rate cut does not change what employers were required to withhold from January to March 2026; pay stubs dated before April 1, 2026 use pack 1.
* 2026-04-01 is the announcement date. A pay date of March 31, 2026 uses pack 1.

## Default certificate (wizard facts only)

Form IT-104 (Rev. 03/2023): line 1 single: 1 exemption for yourself; line 2 married: "one exemption each for husband and wife if not claimed on another certificate"; line 3 dependents; line 4 total; line 5 "If you are Single, Head of Household, or Married and your spouse does not work, and you are receiving wages from only one job, and you wish to have your tax withheld at a lower rate, check here"; line 6 additional withholding per pay period. The form has no exemption for age 65 or blindness.

| Wizard fact | Certificate value |
|-------------|-------------------|
| any filing status | `exemptions` = 1 + dependents |
| `marriedJoint` | + 1 for the spouse (line 2(a)) |
| `single`, `headOfHousehold`, `marriedJoint` | `oneEarnerOneJob: true` (line 5 checked: Optional One Earner/One Job table) |
| `marriedSeparate` | `oneEarnerOneJob: false` (Two Earner/Two or More Jobs table) |
| `age65OrBlindCount` | ignored (IT-104 has no such exemption); stated in `assumptions` |

**Reviewer decision needed on line 5.** Line 5 is an election: an employer uses the Two Earner/Two or More Jobs table unless the employee checked the box ("you must check the box on line 5"). The wizard does not ask. The module assumes the box is checked for single, head of household and married-joint employees because the contract's default household has one job, which is exactly the household the Tax Division labels the One Earner/One Job table for, and because that table equals the statutory liability. If the product should instead assume the box is not checked, set `oneEarnerOneJob: false` in `defaultCertificate` (one line). Effect: the Two Earner table withholds roughly 5-11% more West Virginia tax (bi-weekly, one exemption: $24.60 against $23.24 on $1,000; $65.07 against $58.79 on $2,000; $156.67 against $149.00 on $4,000). Every result states the assumption.

Certificate keys accepted: `exemptions`, `oneEarnerOneJob`, `additionalWithholdingCents` (line 6), `exempt`.

## Tests (18)

* IT-100.2A Table 5 (Annual): every bracket amount of both tables.
* IT-100.2A Tables 1, 2, 3, 4, 6: rows applied as printed (both table sets).
* IT-100.2B (March 2026): Bi-Weekly rows 600-620, 1000-1020, 1920-2020 for 0-3 allowances in both table sets, and Weekly row 800-900 for 0-2 allowances. The wage-bracket tables show the percentage-method amount at the midpoint of each bracket in whole dollars; all 27 values match after rounding.
* Pack 1: statutory anchors of 11-21-4i(a) and the NFC Two Earner anchors.
* Default mapping for all four filing statuses; certificate options.

## 2027 status

**No 2027 tables published; no 2027 rate change found.**

* W. Va. Code 11-21-4j applies "for all taxable years beginning on and after January 1, 2026" and contains no further scheduled reduction.
* W. Va. Code 11-21-4h ("Future personal income tax reductions") lets the Secretary of Revenue trigger a formula reduction each August 15, which the Tax Commissioner then announces (in August 2024 this was done by administrative notice for 2025). The Tax Division's list of 2026 Administrative Notices (2026-01 to 2026-07) contains no personal income tax rate notice, and neither the Tax Division home page nor its rate-cut page mentions a 2027 reduction. On that evidence no trigger reduction for 2027 had been announced by 2026-11-29. This is an absence-of-notice finding, not a statement by the Tax Division that there will be none.
* IT-100.2A "March 2026" is therefore the table in force going into 2027. No `2027.js` was written (the contract allows one only for published 2027 tables). West Virginia issues new tables when a rate change is enacted or triggered (January 2025, March/April 2026), not on a fixed annual date.

## Open questions / not verified

* The superseded January 2025 IT-100.2A per-period tables (pack 1 uses annual tables).
* The exact day in late March / April 1, 2026 on which the new tables were posted (April 1 is the reported announcement date).
* What an employer must do when no IT-104 is on file: not stated in IT-104, IT-100.2A or TSD-381.
* Web search and fetch budgets were exhausted during the session; the 2027 trigger status rests on the Tax Division pages listed above.

## Files

* `services/tax-engine/states/WV/formula.js`
* `services/tax-engine/states/WV/2026.js` (array of two packs)
* `tests/states/WV.test.js` (18 tests)
