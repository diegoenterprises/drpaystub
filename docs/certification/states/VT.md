# Vermont (VT) — state income tax withholding, certification notes

**Status: verified on 2026-11-30 against Vermont's own publications. The provisional status is removed.**

Read in full in a browser on 2026-11-30:
- GB-1210-2026, "2026 Income Tax Withholding Instructions, Tables, and Charts", effective January 1, 2026, 18 pages:
  https://tax.vermont.gov/sites/tax/files/documents/GB-1210-2026.pdf
- Form W-4VT, Rev. 12/18: https://tax.vermont.gov/sites/tax/files/documents/W-4VT.pdf

Findings:
1. Annual allowance $5,400.00 and both annual tables equal the earlier NFC figures exactly.
2. The booklet prints one percentage table per payroll frequency with whole-dollar thresholds and its own
   per-period allowance value (weekly $103.85, biweekly $207.69, semimonthly $225.00, monthly $450.00,
   quarterly $1,350.00, annual $5,400.00, daily $20.77). Its 2026 worked example ($1,800 weekly, married,
   2 allowances) is **$45.77**. The annualized method gave $45.76. The module now uses the printed table for
   each frequency and matches the example to the cent. Semiannual pay (no printed table) uses the annual table.
3. Wage bracket chart cells (Single and Married weekly) equal the printed method at the bracket midpoint,
   rounded to the dollar. Eight cells are in `tests/states/VT.test.js`.
4. Form W-4VT worksheet: line 1 one for the employee, line 2 one if filing jointly and the spouse does not
   work, line 3 dependents, line 4 one for head of household. Line 4 was missing from the module and is now
   applied. The booklet names only Single and Married tables ("Civil union partners use Married table"). It
   does not say which table a married-filing-separately employee uses. The module keeps Single, which
   withholds more.
5. The Child Care Contribution (employee share up to 0.11%) is already modelled in
   `services/tax-engine/state-payroll/rules.js` (VT-CCC).

The notes below are the original 2026-11-29 write-up, kept for history.

---


Status: **BLOCKED on primary-source verification. A provisional module is in place and passes both
commands, but it is not certified and must not be treated as verified.**
Researched and written on 2026-11-29. Files: `services/tax-engine/states/VT/formula.js`,
`services/tax-engine/states/VT/2026.js`, `tests/states/VT.test.js`.

## What is blocked and why

The official 2026 source is Vermont Department of Taxes publication GB-1210, "2026 Income Tax Withholding
Instructions, Tables, and Charts". The Department's site refuses the fetch tool for every file in its
documents folder, so the booklet was not read. The only 2026 numbers read come from the USDA National
Finance Center bulletin NFC-26-1780320782. CONTRACT.md allows NFC as a cross-check and never as the only
source. For Vermont it is the only source of the allowance value and both tax tables. That is why the
state is reported BLOCKED.

The module was still written from the NFC bulletin so that a reviewer only has to compare a short list of
numbers with one booklet. Until that is done the rule pack carries `unverifiedParams`, and every result
carries a notice in `assumptions` (`params.verificationNotice`).

## Checklist to finish certification (about fifteen minutes with the PDF open)

Open `https://tax.vermont.gov/sites/tax/files/documents/GB-1210-2026.pdf` in a browser (968.79 KB) and
compare:

1. Annual value of one withholding allowance: **$5,400** (weekly $103.85, biweekly $207.69, semimonthly
   $225.00, monthly $450.00, quarterly $1,350.00, daily $20.77 if the booklet divides as the 2021 edition
   did).
2. Annual Single table: 0 to $3,925 nothing. Over $3,925 to $54,675: 3.35% of the excess over $3,925.
   Over $54,675 to $126,775: $1,700.13 + 6.60%. Over $126,775 to $260,225: $6,458.73 + 7.60%. Over
   $260,225: $16,600.93 + 8.75%.
3. Annual Married table: 0 to $11,775 nothing. Over $11,775 to $96,475: 3.35%. Over $96,475 to $216,525:
   $2,837.45 + 6.60%. Over $216,525 to $323,825: $10,760.75 + 7.60%. Over $323,825: $18,915.55 + 8.75%.
4. Whether the booklet states a rounding rule (the module rounds to the nearest cent).
5. Form W-4VT: the status boxes, which table a married-filing-separately employee uses (the module uses
   Single), whether head of household has its own treatment (the module uses Single), and what the
   allowance lines count (the module assumes 1 for the employee, 1 for the spouse of a joint filer, 1 per
   dependent, nothing for age or blindness).
6. Add the booklet's worked example and three wage bracket chart cells to `tests/states/VT.test.js`.
7. Decide whether to store the fourteen per-period tables as printed (see "Method").

Then delete `verificationNotice` and `unverifiedParams` from `VT/2026.js`, replace the NFC spot values in
the test file, and change the status line above.

## What exists on official pages

* GB-1210-2026 is published. The Department's document listing
  ([page 435](https://tax.vermont.gov/documents?page=435&tid=All)) shows "GB-1210 - 2026 Income Tax
  Withholding Instructions, Tables, and Charts" with the file `GB-1210-2026.pdf` (968.79 KB). The
  [all-forms page](https://tax.vermont.gov/all-forms) lists the same document.
* The same listing shows "2026 VT Tax Tables", `TaxTables-2026.pdf` (175.25 KB). The search index titles
  that file "WEEKLY PAYROLLS Single", so it appears to hold the withholding tables on their own.
* Bloomberg Tax (December 23, 2025,
  [article](https://news.bloombergtax.com/daily-tax-report-state/vermont-tax-department-releases-2026-income-tax-withholding-instructions-tables-charts))
  reports the publication as dated 12/01/25 and effective January 1, 2026 through December 31, 2026.
  Secondary source, used for the dates only.

## What was tried

| Address | Result |
|---|---|
| `https://tax.vermont.gov/sites/tax/files/documents/GB-1210-2026.pdf` | Error on every attempt (five, spread over about 45 minutes). Also failed with a query string added and under the older `/tax/sites/tax/files/documents/` path. |
| `https://tax.vermont.gov/sites/tax/files/documents/TaxTables-2026.pdf` | Error, two attempts. |
| `https://tax.vermont.gov/document/gb-1210-2026-income-tax-withholding-instructions-tables-and-charts` | Error, two attempts. |
| `https://tax.vermont.gov/document/2026-vt-tax-tables`, `https://tax.vermont.gov/document/2026-vt-rate-schedules` | Error. |
| Other files in the same folder: `NTC-1257-2026.pdf`, `RateSched-2025.pdf`, `GB-1210-2019.pdf` | Error. The whole folder is refused, not one file. |
| `https://tax.vermont.gov/business/withholding`, `/business-and-corp/withholding-tax/instructions`, `/all-forms`, `/documents?page=435&tid=All`, `/documents?page=436&tid=All` | Loaded. None carries the tables. |
| `https://tax.vermont.gov/tax/sites/tax/files/documents/GB-1210.pdf` | Loaded, but it is the **2021** edition (effective 01/01/2021, expires 12/31/2021). |
| A copy on another host (`taxformfinder.org/vermont/form-gb-1210`) | Error, two attempts. |
| Another official host carrying the same document | None found. The shared web-search budget ran out before a wider search. |

Tools were limited to WebSearch and WebFetch by the assignment. No archive, proxy or browser was used.

## Sources read

| # | Document | Publisher | Revision | What was read |
|---|----------|-----------|----------|---------------|
| 1 | [Vermont State Income Tax Withholding, NFC-26-1780320782](https://help.nfc.usda.gov/bulletins/2026/1780320782.htm) | USDA National Finance Center | Published June 9, 2026. Applied by NFC from Pay Period 09, 2026 | Whole bulletin. Source of every number in the pack: allowance $5,400 ("up from $5,300"), Single or Head of Household table, Married table. |
| 2 | [GB-1210, 2021 Income Tax Withholding Instructions, Tables, and Charts](https://tax.vermont.gov/tax/sites/tax/files/documents/GB-1210.pdf) | Vermont Department of Taxes | Effective 01/01/2021, expires 12/31/2021 | Method, allowance values per period, annual tables, worked example, instructions. Out of date. Used for the method and for one formula test. No 2021 number is in the pack. |
| 3 | [Withholding instructions](https://tax.vermont.gov/business-and-corp/withholding-tax/instructions) | Vermont Department of Taxes | Page as read 2026-11-29 | Withholding uses the Vermont tables or wage bracket charts with Form W-4VT data. Federal Form W-4 fallback. 30% rules. |
| 4 | [Document listing](https://tax.vermont.gov/documents?page=435&tid=All), [all forms](https://tax.vermont.gov/all-forms) | Vermont Department of Taxes | Pages as read 2026-11-29 | Existence and file names of the 2026 publications. |

## Method

From the 2021 edition of GB-1210 (the structure the 2026 edition is expected to keep):

* "Vermont Percentage Method Withholding Tables": subtract the value of the withholding allowances (Form
  W-4VT) from the wage, then apply the Single or Married table printed for that payroll period (weekly,
  biweekly, semimonthly, monthly, quarterly, annual, daily or miscellaneous).
* 2021 allowance values: $84.62 weekly, $169.23 biweekly, $183.33 semimonthly, $366.67 monthly, $1,100.00
  quarterly, $4,400.00 annual, $16.92 daily (annual / 260).
* 2021 worked example: $1,800 weekly, married, 2 allowances. 2 x $84.62 = $169.24. $1,800 - $169.24 =
  $1,630.76. Married weekly table: $44.09 + 6.60% of the excess over $1,499 = **$52.79**.
* The 2021 edition states no rounding rule. Its example carries cents.
* "Civil union partners use Married table." Only Single and Married tables exist. Head of household is
  not mentioned. NFC labels the single table "Single or Head of Household".

What the module does: annual wages (wage x pay periods, 260 for daily), minus allowances x the annual
allowance value, annual table, divide by the pay periods, round to the cent. This is the form NFC prints.
With the 2021 edition's own annual table and $4,400 allowance it returns the booklet's $52.79 for the
worked example (first test in the test file).

Known difference from the booklet: the printed per-period tables round each threshold to a whole dollar
and recompute the base amounts, so the booklet's weekly or monthly table can differ from the annualized
result by a few cents. A faithful final version should store the 2026 per-period tables as printed and
annualize only for the semiannual period, which the booklet does not print.

## Default certificate mapping (Form W-4VT not read)

| Wizard filing status | Table | Allowances assumed |
|---|---|---|
| single | Single | 1 + dependents |
| marriedJoint | Married | 1 + 1 spouse + dependents |
| marriedSeparate | Single (CONTRACT.md default, not confirmed for Vermont) | 1 + dependents |
| headOfHousehold | Single (NFC: "Single or Head of Household") | 1 + dependents |

`age65OrBlindCount` is not used. Certificate keys: `stateFilingStatus` ("S" or "M"), `allowances`,
`additionalWithholdingCents`, `exempt`. The result is capped at the wages paid.

Not modeled: an employee with only a federal Form W-4 on file. The Department's page says the employer
may use the federal form, and that extra federal withholding per pay period adds 30% of that amount to
Vermont withholding. Non-periodic payments may be estimated at 30% of the federal withholding. Payments
from a non-qualified deferred compensation plan are withheld at 6%.

## Tests (`tests/states/VT.test.js`, 8 tests)

* The official 2021 worked example, run through the module with the 2021 edition's annual tables.
* Flags: the pack lists `unverifiedParams` and every result repeats the notice.
* Internal consistency of the NFC tables: each base amount equals the tax accumulated through the lower
  rows (for example ($54,675 - $3,925) x 3.35% = $1,700.125).
* Five 2026 spot values hand-computed from the NFC annual tables (weekly, biweekly, semimonthly, monthly).
  These pin the arithmetic. They are not Vermont's own published figures.
* Zero bracket, zero wages, additional withholding, exemption.
* Three wizard-only tests for the default mapping.

## Mid-year changes in 2026

None found. NFC's June 2026 publication date is NFC's own implementation date. The Vermont booklet is
effective for the whole of 2026 according to the Bloomberg Tax report.

## 2027 status

* No 2027 edition of GB-1210 appears on the Department's all-forms page as read on 2026-11-29. GB-1210-2026
  is the only withholding instructions listed and no document is titled for 2027. No `2027.js` was written.
* Vermont issues the booklet in December: the 2026 edition is dated 12/01/25. Expect the 2027 edition in
  December 2026. The allowance and thresholds differ between the editions read (2021: $4,400. 2026 per
  NFC: $5,400, "up from $5,300"), so expect new numbers for 2027.
* Enacted 2027 rate or threshold changes were not researched. The search budget ran out, and the
  Department's rate-schedule files are in the folder that could not be opened.
