# Utah (UT) state income tax withholding

Status: **DONE** for wages paid in 2026 (two rule packs, because the schedules changed on June 1, 2026). No 2027 pack: Utah has not published 2027 schedules.
Researched 2026-11-29. Every number in the rule packs was read from an official publication fetched that day.

Files:

- `services/tax-engine/states/UT/formula.js`
- `services/tax-engine/states/UT/2026.js` (array of two packs: effective 2026-01-01 and 2026-06-01)
- `tests/states/UT.test.js` (22 tests)

## Sources

| # | Title | Publisher | Revision | URL | Pages used |
|---|-------|-----------|----------|-----|------------|
| 1 | Publication 14, Withholding Tax Guide | Utah State Tax Commission | Rev. 4/26. Cover: "The income tax withholding tables in this revision are effective for pay periods beginning on or after June 1, 2026" | https://files.tax.utah.gov/tax/forms/pubs/pub-14.pdf (web version: https://tax.utah.gov/form-pubs/pub-14) | p. 3 (wages, no allowances), p. 8 (instructions), pp. 9-10 (Utah Schedules 1-8), p. 11 (Examples 1-6), pp. 12-15 (Utah Tables 1-8) |
| 2 | Publication 14, Withholding Tax Guide (2025 edition) | Utah State Tax Commission | Rev. 4/25. Cover: "The income tax withholding tables in this revision are effective for pay periods beginning on or after June 1, 2025" | https://files.tax.utah.gov/tax/forms/2025/pub-14.pdf | pp. 9-10 (Utah Schedules 1-8), p. 11 (Examples 1-6), pp. 12-13 (tables) |
| 3 | Upcoming Forms & Pubs (list of current and old editions) | Utah State Tax Commission | Web pages, read 2026-11-29 | https://tax.utah.gov/forms-pubs/new/ and https://tax.utah.gov/forms-pubs/developers/ | Pub 14 current edition dated Apr 1, 2026. 2025 edition dated Apr 1, 2025. No 2027 edition |
| 4 | 2026 Utah TC-40 Instructions (draft dated 11/17/26) | Utah State Tax Commission | Draft, "subject to change until marked as final" | https://files.tax.utah.gov/tax/forms/drafts/tc-40inst.pdf | What's New: "The 2026 Utah Legislature passed SB 60, lowering the income tax rate from 4.5 percent to 4.45 percent." |
| 5 | Utah State Income Tax Withholding, bulletin NFC-26-1782763921 (cross-check only) | USDA National Finance Center | Published 2026-07-06 | https://help.nfc.usda.gov/bulletins/2026/1782763921.htm | Annual formula: 4.45%, base allowance $485 / $970, thresholds $9,348 / $18,696, 1.3% |
| 6 | Utah State Income Tax Withholding, bulletin NFC-25-1750089394 (cross-check only) | USDA National Finance Center | Published 2025-06-25 | https://help.nfc.usda.gov/bulletins/2025/1750089394.htm | Annual formula: 4.50%, base allowance $450 / $900, thresholds $9,107 / $18,213, 1.3% |
| 7 | Utah Tax Commission releases revised withholding formula reflecting lower income tax rate for 2026 (secondary) | EY Tax News | 2026-05-11 | https://taxnews.ey.com/news/2026-1045-utah-tax-commission-releases-revised-withholding-formula-reflecting-lower-income-tax-rate-for-2026 | S.B. 60: rate cut retroactive to January 1, 2026. Revised tables apply to payroll periods beginning on and after June 1, 2026 |

## Formula

Publication 14, p. 8: "Find the appropriate Utah Schedule based on the payroll period" and "the employee's filing status shown on federal W-4 form." "Line 7 of the calculation is the Utah withholding tax for the pay period."

Each Utah Schedule has a Single column and a Married column and seven lines:

1. Utah taxable wages
2. Multiply line 1 by the rate (.0445 from June 1, 2026. .045 before)
3. Base allowance
4. Line 1 minus the threshold (not less than 0)
5. Multiply line 4 by .013 (1.3%)
6. Line 3 minus line 5 (not less than 0)
7. Withholding tax: line 2 minus line 6 (not less than 0)

Utah has no withholding certificate of its own. "No subtraction is made for personal or other withholding allowances claimed on federal form W-4" (p. 3). Utah taxable wages are the wages subject to federal withholding (p. 3).

### Schedule figures: pay periods beginning on or after June 1, 2026 (Rev. 4/26, pp. 9-10)

Rate 4.45%.

| Schedule | Payroll period | Base allowance, single / married | Threshold, single / married |
|----------|----------------|----------------------------------|-----------------------------|
| 1 | Weekly (52) | 9 / 19 | $180 / $360 |
| 2 | Biweekly (26) | 19 / 37 | $360 / $719 |
| 3 | Semimonthly (24) | 20 / 40 | $390 / $779 |
| 4 | Monthly (12) | 40 / 81 | $779 / $1,558 |
| 5 | Quarterly (4) | 121 / 243 | $2,337 / $4,674 |
| 6 | Semiannual (2) | 243 / 485 | $4,674 / $9,348 |
| 7 | Annual (1) | 485 / 970 | $9,348 / $18,696 |
| 8 | Daily or miscellaneous (260) | 2 / 4 | $36 / $72 |

### Schedule figures: pay periods beginning before June 1, 2026 (Rev. 4/25, pp. 9-10)

Rate 4.5%.

| Schedule | Payroll period | Base allowance, single / married | Threshold, single / married |
|----------|----------------|----------------------------------|-----------------------------|
| 1 | Weekly (52) | 9 / 17 | $175 / $350 |
| 2 | Biweekly (26) | 17 / 35 | $350 / $701 |
| 3 | Semimonthly (24) | 19 / 38 | $379 / $759 |
| 4 | Monthly (12) | 38 / 75 | $759 / $1,518 |
| 5 | Quarterly (4) | 113 / 225 | $2,277 / $4,553 |
| 6 | Semiannual (2) | 225 / 450 | $4,554 / $9,107 |
| 7 | Annual (1) | 450 / 900 | $9,107 / $18,213 |
| 8 | Daily or miscellaneous (260) | 2 / 3 | $35 / $70 |

### Rounding

Publication 14 prints no rounding sentence. Its six worked examples show every line in whole dollars, and the results only come out when lines 2 and 5 are rounded to the nearest dollar (half up) before the subtractions:

- Example 5 (Rev. 4/26): quarterly, single, $9,000. Line 2 is $400.50, shown as 401. Line 5 is $86.62, shown as 87. Result 401 - (121 - 87) = **367**. Without rounding the lines the result would be $366.12.
- Example 3 (Rev. 4/26): semimonthly, married, $1,200. Result **18**. Without rounding the lines it would be $18.87.

The module therefore rounds lines 2 and 5 to whole dollars and returns a whole-dollar amount (`params.roundLinesToWholeDollars: true`). Setting that flag to false gives the unrounded formula, rounded to the cent at the end.

## Default certificate (wizard facts only)

| Wizard status | Utah schedule column | Why |
|---------------|----------------------|-----|
| single | Single | Federal W-4 status |
| marriedJoint | Married | Federal W-4 status |
| marriedSeparate | Single | The federal W-4 box is "Single or Married filing separately". Publication 14 does not name this status. The NFC bulletin treats it as Single |
| headOfHousehold | Single | Publication 14, p. 12: "Use the Single column for taxpayers who file as head-of-household on their federal return." |

Dependents and the age 65 / blind count do not change Utah withholding. No additional withholding, not exempt.

Certificate keys accepted in `input.certificate`: `utahFilingStatus` ("single" or "married"), `additionalWithholdingCents`, `exempt`.

## Mid-year change in 2026

Yes.

- S.B. 60 (2026 General Session) lowered the income tax rate from 4.5% to 4.45% (source 4). EY reports the cut is retroactive to January 1, 2026 for the tax year (source 7).
- The Tax Commission reissued Publication 14 as Rev. 4/26. Its tables apply to **pay periods beginning on or after June 1, 2026**. Until then the Rev. 4/25 tables (4.5%) stayed in force. The Tax Commission's own list shows no edition between the two.
- `2026.js` exports both packs. Each is complete.

**The switch follows the date the pay period begins, not the payment date.** The engine selects packs by payment date. A pay period that began in May 2026 and was paid in June 2026 belongs to the first pack. Each pack carries an `effectiveBasis` string saying so. The caller should select by the pay period start date when it has one. The difference is small: 0.05% of wages plus the change in the allowance.

Publication 14 Rev. 4/26 does not mention the rate change by name and gives no instruction to correct withholding already taken at 4.5% for January to May 2026.

## Checks that ran

- Schedules 1-8 of both revisions were read twice with different prompts. Both readings agree on every figure.
- Every per-period base allowance and threshold equals the annual figure divided by the number of periods, rounded half up. The annual figures match the two NFC bulletins.
- All six examples of Rev. 4/26 (12, 116, 18, 347, 367, 5) and all six of Rev. 4/25 (12, 117, 22, 351, 379, 6) reproduce exactly.
- 32 spot values from the official withholding tables (Utah Tables 1-4, both revisions) match within $1 at the middle of the wage bracket. The tables are built from the unrounded annual figures at the bracket midpoint, so a $1 difference from the schedules is expected.
- `node --test tests/states/UT.test.js`: 22 pass. `node scripts/check-state-module.js UT`: OK.

## Not verified

- The text of S.B. 60 and Utah Code 59-10-104 could not be read. The legislature's pages returned no bill or statute text to the fetch tool. The rate change is confirmed by the Tax Commission's 2026 TC-40 instructions, by Publication 14 Rev. 4/26 and by the NFC bulletin.
- Publication 14 does not say what to do when an employee has filed no federal W-4. The wizard always supplies a filing status, so the module does not need that case. The NFC bulletin withholds a flat 4.45% with no allowance in that case.
- Supplemental wages are not addressed by Publication 14 and are not treated separately here.
- Source conflict: the Tax Commission's "Tax Rates" page (https://incometax.utah.gov/paying/tax-rates, read 2026-11-29) still lists "January 1, 2024 – current: 4.55%". It does not show the 2025 cut to 4.5% or the 2026 cut to 4.45%. Publication 14 (both revisions), the draft 2026 TC-40 instructions and the two NFC bulletins agree with each other, so that page was treated as out of date.

## 2027 status

- **Not published.** The current Publication 14 is Rev. 4/26. The Tax Commission's lists of current and upcoming forms (source 3, read 2026-11-29) show no 2027 edition and no notice of a 2027 rate change.
- **Enacted changes for 2027.** None found. The draft 2026 TC-40 instructions name S.B. 60 as the only rate change and state no rate for 2027. Session laws could not be searched or read (see Not verified).
- **Normal timing.** The editions on the Tax Commission's list are dated April 1 (2023, 2025, 2026), and the 2025 and 2026 tables took effect on June 1. Utah changes its schedules after the legislative session, in the spring, not on January 1.
- **What applies on January 1, 2027.** The Rev. 4/26 tables carry no end date ("pay periods beginning on or after June 1, 2026"), so they remain the guidance in force until the Tax Commission issues a new revision. No `2027.js` was written because Utah has published nothing dated 2027. The second 2026 pack is the latest official guidance. Re-read source 1 and source 3 in January 2027 and again in April 2027.
