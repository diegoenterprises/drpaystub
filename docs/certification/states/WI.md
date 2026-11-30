# Wisconsin (WI) state income tax withholding

> **VERIFIED 2026-11-30.** Every formula number was read from Publication W-166 (1/26) p. 26 itself, and its three worked examples (pp. 26-27: $7.59, $14.34, $22.08) are reproduced to the cent and are tests.
>
> Publication W-166 (1/26) was read in full in a browser (63 pages). Page 26, the alternate method: single deduction $6,702 phasing out at 12% over $17,780 to zero at $73,630; married $9,461 at 20% over $25,727 to zero at $73,032; $400 per exemption; 3.54% to $12,760, $451.70 + 4.65% to $25,520, $1,045.04 + 5.30% to $280,950, $14,582.83 + 7.65% above. All equal the pack. The provisional notice and `unverifiedParams` were removed. Checklist items 5 to 7 above are answered by the examples (amounts carried to the cent, divided by the pay periods).


Status: **BLOCKED on primary-source verification. A provisional module is in place and passes both commands, but it is not certified.**
Written on 2026-11-29. Files: `services/tax-engine/states/WI/formula.js`, `2026.js`, `tests/states/WI.test.js`.

## What is blocked and why

The official formula is the "Alternate Method of Withholding Wisconsin Income Tax" on **page 26 of Publication W-166 (1/26)**. The fetch tool returns only the first 63,366 characters of the PDF's text, which ends in the middle of Section 6 on page 23. Page 24 (supplemental wages), page 25 (Wisconsin Income Tax Withholding Methods), page 26 (the alternate method) and the wage-bracket tables after it could not be read. The same cut happens on the copy of W-166 held by the Wisconsin Legislature's register (2019 edition), so another host did not help. The Department's Withholding Calculator page shows no numbers without JavaScript. The session's web search budget ran out before another official copy could be located.

The only readable official reproduction of the formula is the USDA National Finance Center bulletin TAXES 22-10. The assignment allows NFC as a cross-check only, never as the sole source. For Wisconsin it is the sole source of the deduction, exemption and rate numbers. That is why the state is reported BLOCKED.

The module was still written from the NFC bulletin so that a reviewer only has to compare a short list of numbers with one page. The pack carries `unverifiedParams`, and every result carries a notice in `assumptions`, until that is done.

## Checklist to finish certification (about ten minutes with the PDF open)

Open https://www.revenue.wi.gov/DOR%20Publications/pb166.pdf, page 26, and compare:

1. Single deduction: $6,702 when annual gross earnings are $17,780 or less. Reduced by 12% of the excess over $17,780. Zero above $73,630.
2. Married deduction: $9,461 when annual gross earnings are $25,727 or less. Reduced by 20% of the excess over $25,727. Zero above $73,032. NFC prints the heading "If the Employee Is Single" above both tables. The married assignment is inferred from the bulletin's summary ("deduction amounts for Single and Married filers have changed").
3. Exemption amount: $400 per exemption, subtracted from annual net earnings.
4. Annual rate schedule: 3.54% up to $12,760. $451.70 + 4.65% over $12,760 up to $25,520. $1,045.04 + 5.30% over $25,520 up to $280,950. $14,582.83 + 7.65% over $280,950.
5. The rounding sentence, if any (the module rounds to the nearest cent).
6. The number of payroll periods W-166 uses for daily pay (the module uses 260).
7. Whether "Married, but withhold at higher Single rate" uses the single deduction (the module assumes it does).
8. Take one worked example and three wage-bracket table cells (weekly single, biweekly married, monthly single) and add them to `tests/states/WI.test.js`.

Then delete `verificationNotice` and `unverifiedParams` from `WI/2026.js` and the last test in the test file.

## Sources read in this session

| # | Document | Publisher | Revision | URL | What was read |
|---|----------|-----------|----------|-----|---------------|
| 1 | Publication W-166, Withholding Tax Guide, "Effective for Withholding Periods Beginning on or After January 1, 2022" | Wisconsin Department of Revenue | Publication W-166 (1/26) | https://www.revenue.wi.gov/DOR%20Publications/pb166.pdf | Cover, table of contents, pp. 5-23. Contents list: Wisconsin Income Tax Withholding Methods p. 25, Alternate Method of Withholding Wisconsin Income Tax p. 26. Section 3.C (p. 8): an employee who has not filed Form WT-4 "shall be considered as claiming zero withholding exemptions". **Pages 24 onward not read.** |
| 2 | TAXES 22-10, Wisconsin State Income Tax Withholding (also NFC-22-1646766842, the Wisconsin entry on NFC's current tax map) | USDA National Finance Center | Published March 8, 2022, effective Pay Period 04, 2022 | https://www.nfc.usda.gov/Publications/HR_Payroll/Taxes/Bulletins/2022/TAXES-22-10.htm and https://help.nfc.usda.gov/bulletins/2022/1646766842.htm?taxmap=true | Whole bulletin, read three times (two URLs) with identical figures. Source of every formula number in the pack. NFC's tax map still points to this 2022 bulletin as the current Wisconsin formula. |
| 3 | Wisconsin Withholding Tax Update 2026-1 | Wisconsin Department of Revenue | October 2026, laws enacted as of October 30, 2026 | https://www.revenue.wi.gov/WithholdingTaxUpdate/26-1.pdf | "No plans to change the withholding tax rates." Current rates are in W-166 effective January 1, 2022. |
| 4 | Wisconsin Withholding Tax Update 2025-1 | Wisconsin Department of Revenue | October 2025, laws enacted as of October 30, 2025 | https://www.revenue.wi.gov/WithholdingTaxUpdate/25-1.pdf | Same statement. |
| 5 | Wisconsin Withholding Tax Update 2021-1, "Withholding Tax Tables Revised Starting January 1, 2022" | Wisconsin Department of Revenue | November 2021 | https://www.revenue.wi.gov/WithholdingTaxUpdate/21-1.pdf | Tables and alternate method revised for payroll periods beginning on or after January 1, 2022. Alternate "Method B" discontinued and removed from W-166. Department approval needed for any other method. No numbers. |
| 6 | Wisconsin Tax Bulletin 215 (p. 7) and 216 (p. 14) | Wisconsin Department of Revenue | November 2021 and January 2022 | https://www.revenue.wi.gov/WisconsinTaxBulletin/215-11-21-WTB.pdf and https://www.revenue.wi.gov/WisconsinTaxBulletin/216-01-22-WTB.pdf | Same announcement. No numbers. |
| 7 | News release "Withholding Tables" | Wisconsin Department of Revenue | October 7, 2021 | https://www.revenue.wi.gov/Pages/News/2021/Withholding-Tables.pdf | New tables reflect 2021 Wisconsin Act 58 and the 2019-2020 rate cuts and inflation. Previous revision was April 2014. No numbers. |
| 8 | Form WT-4, Employee's Wisconsin Withholding Exemption Certificate/New Hire Reporting | Wisconsin Department of Revenue | W-204 (R. 8-23) | https://www.revenue.wi.gov/TaxForms2017through2019/w-204f.pdf | Marital status boxes (Single. Married. Married, but withhold at higher Single rate). Lines 1(a) self, 1(b) spouse, 1(c) dependents, 1(d) total, 2 additional amount, 3 exempt. |
| 9 | Withholding Calculator | Wisconsin Department of Revenue | Page as of 2026-11-29 | https://revenue.wi.gov/Pages/Apps/Withholding-Calculator.aspx | Inputs are withholding status, exemptions, pay per period, pay periods per year. Says calculations are based on the alternate method in Publication W-166, for periods beginning on or after January 1, 2022. No numbers visible. |
| 10 | Tax rates (common questions) | Wisconsin Department of Revenue | Guidance document 100047, November 23, 2026 | https://www.revenue.wi.gov/Pages/FAQS/pcs-taxrates.aspx | 2026 statutory income tax schedule: single 3.50% to $15,110, 4.4% to $51,950, 5.3% to $332,720, 7.65% above. This is the return, not withholding. |
| 11 | Withholding tax home page and common questions | Wisconsin Department of Revenue | Common questions dated April 20, 2026 | https://revenue.wi.gov/Pages/Withholding/home.aspx and https://www.revenue.wi.gov/Pages/FAQS/pcs-with.aspx | W-166 is the only table / formula publication linked. |

## Formula as implemented (from NFC TAXES 22-10)

1. Annual gross earnings = wages for the payroll period x number of payroll periods in the year.
2. Deduction by marital status:
   * Single: $6,702, less 12% of annual gross earnings above $17,780, not below zero (zero from $73,630).
   * Married: $9,461, less 20% of annual gross earnings above $25,727, not below zero (zero from $73,032).
3. Annual net earnings = step 1 - step 2.
4. Subtract $400 x number of exemptions claimed on Form WT-4.
5. Annual tax:

| Over | But not over | Tax |
|---|---|---|
| 0 | 12,760 | 3.54% |
| 12,760 | 25,520 | 451.70 + 4.65% of the excess over 12,760 |
| 25,520 | 280,950 | 1,045.04 + 5.30% of the excess over 25,520 |
| 280,950 | | 14,582.83 + 7.65% of the excess over 280,950 |

6. Divide by the number of payroll periods. Rounded to the nearest cent, half up. Form WT-4 line 2 (additional amount) is added afterwards.

Internal checks that pass: 6,702 / 0.12 + 17,780 = 73,630 and 9,461 / 0.20 + 25,727 = 73,032, so each deduction reaches zero exactly at the printed limit. Each base amount equals the tax accumulated through the lower brackets to the cent (12,760 x 3.54% = 451.70, + 12,760 x 4.65% = 1,045.04, + 255,430 x 5.30% = 14,582.83).

Naming: the assignment calls this "Method B". Since January 1, 2022 W-166 contains the wage-bracket tables and one alternate method. The former Method B no longer exists (source 5).

## Edition in force and 2026 changes

* The edition in force for all of 2026 is W-166 (1/26). Its cover still reads "Effective for Withholding Periods Beginning on or After January 1, 2022". The tables and alternate method have not changed since that date. The revision before that was April 2014.
* Wisconsin did **not** issue new withholding tables for 2026 after the 2025 bracket changes. Updates 2025-1 (October 2025) and 2026-1 (October 2026) both say there are "no plans to change the withholding tax rates". The 2026 statutory schedule (source 10) differs from the withholding schedule, which still uses 3.54% / 4.65% / 5.30% / 7.65%.
* No mid-year change in 2026.

## Default certificate (wizard facts only)

| Wizard status | Form WT-4 marital status | Exemptions |
|---|---|---|
| single | Single | 1 + dependents |
| marriedJoint | Married | 2 (self and spouse, one job in the household) + dependents |
| marriedSeparate | Married, but withhold at higher Single rate (single deduction) | 1 + dependents |
| headOfHousehold | Single (the form has no head-of-household box) | 1 + dependents |

Form WT-4 has no exemption for age 65 or blindness, so `age65OrBlindCount` changes nothing. The module says so in `assumptions`. No Form WT-4 on file means zero exemptions per W-166 section 3.C. That is not the wizard default. Pass `certificate: { stateFilingStatus: "single", exemptions: 0 }` for that case.

Certificate keys accepted: `stateFilingStatus` (`single` or `married`), `exemptions`, `additionalWithholdingCents`, `exempt`.

## Tests

`node --test tests/states/WI.test.js`: 16 tests. **None is an official worked example or table cell**, because none could be read. Two tests check the internal consistency of the NFC numbers. Eight are applications of the formula worked by hand in the test comments (single and married, weekly, biweekly, semimonthly and monthly, all four brackets, deduction full, phasing and zero). Four pin the default mapping. One covers edge cases. One asserts that the pack is flagged provisional. `node scripts/check-state-module.js WI` passes.

## 2027 status

* No 2027 withholding tables or formula are published. Withholding Tax Update 2026-1 (October 2026) says the Department has no plans to change the withholding tax rates and points to W-166 effective January 1, 2022.
* W-166 is open-ended ("periods beginning on or after January 1, 2022"). Unless the Department reissues it, the same alternate method applies to wages paid in 2027.
* No `2027.js` was written: nothing new is published for 2027 and the 2026 pack itself is not certified. Once the checklist above is done, the 2026 pack can serve 2027 as carried-forward guidance. Check the W-166 edition date again in January 2027.
* Wisconsin has no fixed publication month for withholding tables. Revisions were April 2014 and January 2022. The annual Withholding Tax Update appears in October or November.
