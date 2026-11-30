# Kentucky (KY) - state income tax withholding

Certified 2026-11-29. Status: **DONE** for wages paid in 2026. A 2027 pack is included, built from the statute
and the Department's 2027 standard deduction announcement (see "2027 status").

Files: `services/tax-engine/states/KY/formula.js`, `2026.js`, `2027.js`, `tests/states/KY.test.js`.

## Sources (all fetched on 2026-11-29)

| # | Document | Revision | URL | Used for |
|---|----------|----------|-----|----------|
| 1 | 2026 Kentucky Withholding Tax Formula, Form 42A003(TCF) | 42A003 (TCF)(10-2025) | https://revenue.ky.gov/Forms/2026%20Withholding%20Formula.pdf | Standard deduction, rate, formula, two worked examples (1 page) |
| 1a | Same document, software-developer copy | 42A003 (TCF)(10-2025) | https://revenue.ky.gov/Software-Developer/Software%20Development%20Documents/2026%20Withholding%20Tax%20Tables%20-%20Computer%20Formula%2042A003%20(TCF)(10-2025)(2026).pdf | Second read of the examples |
| 2 | Kentucky Withholding Tax Table 2026, Form 42A003(T) | 2026 tables | https://revenue.ky.gov/Forms/2026%20WH%20Tax%20Tables.pdf | Daily, weekly, bi-weekly, semi-monthly, monthly wage-bracket tables |
| 3 | Withholding on Salaries and Wages under the Kentucky Income Tax Law, Form 42A003 | 42A003 (3-26), revised March 2026 | https://revenue.ky.gov/Forms/42A003-March%202026.pdf | Flat rate, no personal exemptions, tables or computer formula, Form K-4 |
| 4 | Employer Payroll Withholding page | page as of 2026-11-29 | https://revenue.ky.gov/Business/Pages/Employer-Payroll-Withholding.aspx | "The Kentucky Withholding Tax rate will be 3.5% for tax year 2026." |
| 5 | Kentucky DOR Announces 2026 Standard Deduction | News release, September 4, 2025 | https://revenue.ky.gov/News/Pages/Kentucky-DOR-Announces-2026-Standard-Deduction.aspx | $3,360, "an increase of $90" |
| 6 | Kentucky DOR Announces 2027 Standard Deduction | News release, September 11, 2026 | https://revenue.ky.gov/News/Pages/Kentucky-DOR-Announces-2027-Standard-Deduction.aspx | "$3,470.00, an increase of $110.00" |
| 7 | KRS 141.020 | Effective June 27, 2025 (2025 Ky. Acts ch. 1 sec. 1; ch. 98 sec. 9) | https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=56339 | 3.5% for taxable years beginning on or after January 1, 2026; reduction process |
| 8 | KRS Chapter 141 index | "The KRS database was last updated on 11/29/2026" | https://apps.legislature.ky.gov/Law/statutes/chapter.aspx?id=37674 | One version of 141.020 on file, through the 2026 Regular Session |
| 9 | KRS 141.310 | Effective June 29, 2023 | https://apps.legislature.ky.gov/Law/statutes/statute.aspx?id=53828 | Withholding by KRS 141.315 or the Department's tables; tables "shall consider the standard deduction" |
| 10 | 2025 Kentucky Withholding Tax Formula | 42A003 (TCF)(12-2024) | https://revenue.ky.gov/Forms/Withholding%20Computer%20Formula.pdf | Only to interpret a misprint in the 2026 sheet (see below) |
| 11 | USDA NFC bulletin NFC-25-1736872110, Kentucky State Income Tax Withholding | Published January 22, 2025 | https://help.nfc.usda.gov/bulletins/2025/1736872110.htm | Cross-check of the method only (2025 numbers) |
| 12 | 2026 Regular Session HB 13 (BR 1340), original bill | Draft dated 12/29/2025 | https://apps.legislature.ky.gov/recorddocuments/bill/26RS/hb13/orig_bill.pdf | A 2027 rate proposal that is not in the statute as published after the session |

## Official numbers for 2026

Read from source 1 (heading lines) and confirmed by sources 3, 4, 5 and 7:

* "2026 Kentucky Standard Deduction: $3,360"
* "2026 Kentucky Tax Rate: 3.5% of taxable income"

## The formula in plain steps

Source 1, formula paragraph:

1. "Wages for the pay period multiplied by the number of annual pay periods equals annual wages."
2. "Annual wages minus the Kentucky standard deduction equals annual Kentucky wages."
3. "Compute tax on wages using the 3.5% Kentucky flat tax rate to determine gross annual Kentucky tax."
4. "Divide the gross annual Kentucky tax by the number of annual pay periods to determine the Kentucky withholding tax
   for the pay period."

Rounding: the sheet states no rule. Its monthly example ends in "$104.65" and every entry of the 42A003(T) tables is
in dollars and cents, so the module rounds the per-period amount to the nearest cent, half up. Negative results floor
at zero.

No allowances, exemptions or filing-status schedules exist. Source 3: "All Kentucky wage earners are taxed at a flat
3.5% tax rate" with a standard deduction "annually adjusted by the Department of Revenue"; "There are no personal
exemptions"; "The employer must withhold tax according to the tables or computer formula."

## Default certificate mapping

| Wizard fact | Effect |
|-------------|--------|
| Filing status (all four) | None. One formula for everyone. |
| Dependents | None. |
| Age 65 / blind count | None. |

Certificate keys accepted by `compute`: `exempt` (Form K-4 exemption from withholding: no liability last year and
none expected, Fort Campbell non-resident, military spouse, reciprocal-state resident), `additionalWithholdingCents`
(extra amount per pay period). Defaults: not exempt, no additional withholding, resident with one job.

## Verification performed

* Example 1 of source 1 (monthly $3,270): $39,240 annual, $35,880 taxable, $1,255.80 tax, "$104.65" a month. Reproduced
  exactly.
* Example 2 of source 1 (bi-weekly $1,500): $39,000 annual, $35,640 taxable, $1,247.40 tax. Reproduced; see the
  misprint note for the final figure.
* 18 wage-bracket rows of source 2 (weekly, bi-weekly, semi-monthly, monthly) and the "Plus" amount of four closing
  lines ("3.5% of All Over $1,530 Plus $51.11", "$3,060 Plus $102.23", "$3,260 Plus $108.85", "$6,320 Plus $210.70").
  Each printed amount equals the formula at the bracket midpoint, rounded to the cent. Reproduced exactly.
* "you may need to withhold an extra $117.60" on source 1 equals 3.5% x $3,360.

37 tests in `tests/states/KY.test.js`; `node --test tests/states/KY.test.js` and
`node scripts/check-state-module.js KY` pass.

## Things a reviewer must know

1. **Misprint in the 2026 formula sheet, example 2.** Both copies of the sheet (sources 1 and 1a) print the last
   line of the bi-weekly example as "$47", and one intermediate line still shows "$35,730" (the 2025 edition's
   figure) next to the correct "$35,640". $1,247.40 / 26 = 47.9769, that is $47.98. The 2025 edition (source 10)
   prints the corresponding figure with cents ("$54.97"), and the 2026 bi-weekly table row 1,500-1,520 prints 48.33
   for a $1,510 midpoint, which only the cent-precision reading reproduces. The test asserts $47.98.
2. **Daily pay.** The printed daily table is built on a 365-day year (row 100-102 prints 3.21; the formula gives 3.21
   with 365 periods and 3.08 with 260). The contract supplies 260 pay periods for daily pay and the formula says to
   use "the number of annual pay periods", so the module uses 260. A test pins both facts. If the product wants
   daily stubs to match the printed table, the caller must annualize by 365 instead.
3. **More than one job.** The standard deduction is built into each employer's calculation; source 1 warns that an
   employee with more than one W-2 "may need to withhold an extra $117.60". The module assumes one job.
4. Form K-4 itself was not fetched; `additionalWithholdingCents` is the generic contract key, not a verified K-4 line.
5. Local occupational license taxes are outside this module.

## Mid-year changes in 2026

None. The formula sheet is dated 10-2025, the instructions were revised in March 2026 without changing the rate or
deduction, and KRS 141.020 was not amended in the 2026 Regular Session.

## 2027 status

* **Standard deduction: published.** "the 2027 standard deduction is $3,470.00, an increase of $110.00" (source 6,
  September 11, 2026, calculated under KRS 141.081).
* **Rate: fixed by statute at 3.5%.** KRS 141.020 (source 7), for taxable years beginning on or after January 1,
  2026: "the tax shall be three and one-half percent (3.5%) of net income." For 2027 the statute only says: "For
  taxable years beginning on or after January 1, 2027, the income tax rate may be reduced according to the annual
  process". The review of fiscal year 2024-2025 is the one that could affect the taxable year beginning January 1,
  2027, and "The department shall not implement an income tax rate reduction without an action by the General
  Assembly." The statute as published on 2026-11-29 (source 8, through
  the 2026 Regular Session) has one version, last amended in 2025, so no 2027 reduction was enacted. The review of
  fiscal year 2025-2026 affects the taxable year beginning January 1, 2028. HB 13 of the 2026 session (source 12),
  which proposed a different 2027 structure, is not in the statute.
* The State Budget Director's September 2025 report on the fiscal year 2024-2025 reduction conditions was not read.
  It cannot change the 2027 rate on its own, because a reduction takes an act of the General Assembly and none is in
  the statute.
* **2027 formula sheet / tables: not located.** The 2027 editions of 42A003(TCF) and 42A003(T) were not found
  (`/Forms/2027 Withholding Formula.pdf` and `/Forms/2027 WH Tax Tables.pdf` returned errors; the search budget for
  the session was exhausted before a wider search). The 2026 sheet says: "Employers that use the formula to compute
  the amount of withholding may use the standard deduction for the current year."
* **Decision.** `2027.js` is provided with $3,470 and 3.5% because the statute fixes the rate and the Department has
  announced the deduction. It carries a `caveats` entry. Expected values in the 2027 tests are derived from those two
  numbers, not from a published 2027 example. Confirm against the 2027 sheet when it appears.
* **Usual timing.** The standard deduction is announced in early September (September 4, 2025; September 11, 2026).
  The formula sheet for 2026 is dated 10-2025 and the one for 2025 is dated 12-2024.
