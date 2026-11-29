# Kansas (KS) state income tax withholding: certification notes

Status: DONE for wages paid in 2026. A 2027 pack is included with status `carried-forward` (same numbers; see "2027 status").

Prepared 2026-11-29. Every number in `services/tax-engine/states/KS/2026.js` was read in this session from the Kansas Department of Revenue documents listed below.

## Sources

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | Kansas Withholding Tax Guide, KW-100 (PDF) | Kansas Department of Revenue | "KW-100 (Rev. 10-24)", "NEW WITHHOLDING TAX RATES for wages paid on or after July 1, 2024" | https://www.ksrevenue.gov/pdf/kw100.pdf | Percentage Formula and its worked example, allowance amounts, Table 3, rounding, wage-bracket rows |
| 2 | KW-100 Kansas Withholding Tax Guide (HTML edition) | Kansas Department of Revenue | Section "Withholding Tax Rates for wages paid on and after July 1, 2024" (page footer still reads "Revised 06/21") | https://ksrevenue.gov/kw100.html | Full text of the Percentage Formula section, allowance table, Tables 1-8, supplemental wages |
| 3 | Tables for Percentage Method of Kansas Withholding | Kansas Department of Revenue | "(For wages paid on and after July 1, 2024)" | https://ksrevenue.gov/pdf/whrates.pdf | Tables 1-8, second read |
| 4 | Kansas wage-bracket withholding tables | Kansas Department of Revenue | Same tables as KW-100 from p. 21 | https://ksrevenue.gov/pdf/whtables.pdf | Test vectors |
| 5 | Form K-4, Kansas Employee's Withholding Allowance Certificate | Kansas Department of Revenue | "(Rev. 7-24)" | https://ksrevenue.gov/pdf/k-4.pdf | Certificate lines, worksheet lines A-F |
| 6 | Kansas State Income Tax Withholding, NFC-24-1722617728 (cross-check only) | USDA National Finance Center | Published 2024-08-30, effective pay period 15, 2024 | https://help.nfc.usda.gov/bulletins/2024/1722617728.htm | Annual tables, allowance rule by exemption count |
| 7 | Informational Circular 25-P-004, New Kansas State Withholding Tables (cross-check only) | Kansas Department of Administration | 2024-09-23 | https://admin.ks.gov/offices/accounts-reports/informational-messages-and-circulars/payroll-circulars/25-p-004-new-kansas-state-withholding-tables | Allowance rule: first allowance (single) or first two (married) at $9,160, others at $2,320 |
| 8 | K.S.A. 79-32,110, 79-32,110c, 79-32,119, 79-32,121 | Kansas Office of Revisor of Statutes | Read 2026-11-29 | https://www.ksrevisor.gov/statutes/chapters/ch79/079_032_0110.html (and `_0110c`, `_0119`, `_0121`) | Rates, rate-reduction trigger, standard deduction, exemptions |
| 9 | Notice 26-11, Decreases of Income and Privilege Tax Rates - Contingent on Revenue | Kansas Department of Revenue | October 15, 2026 | https://www.ksrevenue.gov/taxnotices/notice26-11.pdf | 2027 status |
| 10 | 2026 Legislative Changes | Kansas Department of Revenue | 2026 session | https://www.ksrevenue.gov/pdf/2026LegChanges.pdf | 2027 status |

Kansas did not reissue its withholding guidance for 2026. The guidance in force is KW-100 (Rev. 10-24), published after 2024 Special Session Senate Bill 1 changed the rates, the standard deduction and the personal exemptions for tax year 2024. The contract allows an in-force older publication, and the pack keeps `taxYear: 2026` with `status: "official"`.

## The formula (KW-100, "Percentage Formula")

Step 1. Withholding allowance amount. "An individual's withholding allowance amount is their total Kansas individual income tax personal exemption amount divided by the number of payroll periods in the calendar year." The personal exemption is $9,160 for single, head of household or married filing separate, and $18,320 for married filing joint (two exemptions of $9,160). Each dependent adds $2,320. A head of household "may claim an additional withholding allowance in the amount of $2,320".

In terms of the K-4 allowance count N (confirmed by sources 6 and 7 and by the wage-bracket columns):

| K-4 allowance rate | N = 0 | N = 1 | N >= 2 |
|---|---|---|---|
| Single | $0 | $9,160 | $9,160 + (N - 1) x $2,320 |
| Joint | $0 | $9,160 | $18,320 + (N - 2) x $2,320 |

The module divides the annual amount by the pay periods and rounds to the cent, which is what the guide's allowance table prints ($176.15 weekly, $352.31 bi-weekly, $381.67 semi-monthly, $763.33 monthly for $9,160; $44.62, $89.23, $96.67, $193.33 for $2,320).

Step 2. Net amount: gross payment for the period minus the Step 1 amount. Apply the percentage rate table for the payroll period and the K-4 allowance rate. The Single table includes head of household. The Married table is used with the Joint allowance rate.

| Table | Payroll period | Single: 5.2% over / 5.58% over (plus) | Married: 5.2% over / 5.58% over (plus) |
|---|---|---|---|
| 1 | Weekly | $69 / $512 ($23.00) | $158 / $1,043 ($46.00) |
| 2 | Bi-weekly | $139 / $1,023 ($46.00) | $317 / $2,086 ($92.00) |
| 3 | Semi-monthly | $150 / $1,109 ($49.83) | $343 / $2,260 ($99.67) |
| 4 | Monthly | $300 / $2,217 ($99.67) | $687 / $4,520 ($199.33) |
| 5 | Quarterly | $901 / $6,651 ($299.00) | $2,060 / $13,560 ($598.00) |
| 6 | Semi-annual | $1,803 / $13,303 ($598.00) | $4,120 / $27,120 ($1,196.00) |
| 7 | Annual | $3,605 / $26,605 ($1,196.00) | $8,240 / $54,240 ($2,392.00) |
| 8 | Daily/Miscellaneous | $14 / $102 ($4.60) | $32 / $209 ($9.20) |

The module uses the table for the actual payroll period, not the annual table divided by the periods. A check against the 482 wage-bracket cells used in the tests shows the per-period tables reproduce 481 of them, while annualizing misses 10.

Step 3. Rounding. "Kansas withholding computed using the percentage method may be rounded. Round to the nearest whole dollar by dropping amounts under 50 cents and increasing amounts from 50 to 99 cents to the next higher dollar." Rounding is allowed, not required. The module rounds, because the guide's example ends at the rounded amount and every wage-bracket amount is a whole dollar. The unrounded amount is in `detail.perPeriodTaxUnrounded`.

Official worked example (reproduced by the tests): Esmeralda Espinoza is paid $2,000 semi-monthly, is married with one dependent, her spouse has no income, and she claims three allowances. $18,320 + $2,320 = $20,640. $20,640 / 24 = $860. $2,000 - $860 = $1,140. Table 3b: $1,140 - $343 = $797. $797 x 5.2% = $41.44, "which may be rounded to $41". The guide adds that the wage-bracket table gives $41 in the $1,970 to $2,010 bracket.

## Certificate fields and default mapping

`certificate` keys accepted by `compute`:

| Key | Form K-4 | Default |
|---|---|---|
| `allowanceRate` | Line 3: `"single"` or `"joint"` | From the wizard status (below) |
| `allowances` | Line 4 (worksheet line F) | From the wizard facts (below) |
| `additionalWithholdingCents` | Line 5 | 0 |
| `exempt` | Line 6 | false |

Form K-4 worksheet: A, allowance rate ("If you are a single filer mark Single", "If you are married and your spouse has income mark Single", "If you are married and your spouse does not have income mark Joint"). B, 0 or 1 for yourself. C, 0 or 1 "if you are married and only have one job, and your spouse does not work". D, "Enter 2 if you will file head of household on your tax return". E, number of dependents. F, total of B through E.

| Wizard status | K-4 rate | K-4 allowances | Why |
|---|---|---|---|
| single | Single | 1 + dependents | Lines B and E |
| marriedJoint | Joint | 2 + dependents | Contract default (one job in the household): lines B, C and E. This is the guide's own example |
| marriedSeparate | Single | 1 + dependents | A married employee whose spouse has income marks Single |
| headOfHousehold | Single | 3 + dependents | Lines B (1), D (2) and E |

Form K-4 has no allowance for age 65 or blindness, so that count is ignored (stated in `assumptions`).

Reviewer note on head of household. Following the worksheet literally gives 1 + 2 + dependents. The K-4 also says the line F total "should not exceed the total exemptions you claim" on the Kansas return, and KW-100 describes one additional $2,320 allowance for a head of household. The two extra line D allowances ($4,640) are close to the additional head-of-household exemption ($2,320) plus the gap between the head-of-household and single standard deductions ($6,180 - $3,605 = $2,575), which the Single table does not otherwise reflect. The module follows the certificate as printed. To use one extra allowance instead, pass `certificate: { allowances: 2 + dependents }`.

With no K-4 on file the employer withholds at the Single rate with no allowances. That is `certificate: { allowanceRate: "single", allowances: 0 }`, not the wizard default.

## Mid-year changes in 2026

None. The tables have applied without change to wages paid on or after July 1, 2024. The Department's summary of 2026 legislation lists no change to rates, brackets, the standard deduction, personal exemptions or withholding (source 10).

## Wage-bracket tables as test vectors

KW-100 says the wage-bracket tables "are calculated using the percentage formula, with the results rounded and placed in convenient brackets". Each printed amount equals the percentage formula at the midpoint of the bracket, rounded to the whole dollar. The tests assert 51 rows (482 cells) across all ten weekly, bi-weekly, semi-monthly, monthly and daily tables, for allowance columns 0 to 10 where the full row was read and 0 to 5 (or 0 to 3) otherwise.

One cell does not match: Single, Bi-weekly, $1,205 to $1,225, 9 allowances. The table prints 0. The formula gives $0.5122, which rounds to $1. The row was re-read from the PDF a second time and the 0 is what is printed. The test documents this cell with a $1 tolerance.

In the text extracted from source 4, each table heading follows the rows of its page. Rows were assigned to tables on that basis, and each assignment was confirmed against the percentage tables.

## Could not verify

- The page numbers of individual wage-bracket rows inside KW-100 (the guide says the tables begin on p. 21).
- WebSearch became unavailable partway through the session (shared budget exhausted), and the WebFetch budget also ran out several times. Everything above comes from documents fetched before or between those limits.

## 2027 status

- No 2027 tables have been published and none are pending. The KW-100 tables have no end date.
- Rates. K.S.A. 79-32,110(a) sets 5.2% and 5.58% (over $23,000, or $46,000 for joint returns) for "tax year 2024, and all tax years thereafter", unless modified under K.S.A. 79-32,110c (2025 Senate Bill 269). That section lowers rates for the next tax year only when the Director of the Budget certifies, each August 15, that prior fiscal year collections exceed the inflation-adjusted fiscal year 2024 base and that the budget stabilization fund is at least 15% of prior-year tax receipts.
- Notice 26-11 (October 15, 2026): fiscal year 2026 collections of $6,104,030,438 were $214,339,364 below the adjusted base of $6,318,369,802. "There will be no rate reduction for tax year 2027."
- Standard deduction and exemptions. K.S.A. 79-32,119(c)(2) fixes $3,605 (single), $8,240 (married) and $6,180 (head of household) for tax year 2024 and after, with no indexing. K.S.A. 79-32,121 fixes $18,320, $9,160 and $2,320, plus the additional $2,320 for a head of household, with no indexing.
- Legislation. The 2026 legislative summary contains no change to any of these (source 10).
- Result: `services/tax-engine/states/KS/2027.js` repeats the 2026 numbers with `status: "carried-forward"` and `effectiveFrom: "2027-01-01"`. It is a carry-forward of in-force guidance backed by statute and Notice 26-11, not a new publication. Replace it if the Department reissues KW-100. Kansas has no annual publication cycle for withholding tables. It reissues them when the law changes (the current set took effect July 1, 2024, and the HTML guide still carries a leftover heading from the January 1, 2021 set).
- Next possible rate change: tax year 2028, if the August 15, 2027 certification finds an excess.
