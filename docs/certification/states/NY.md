# NY - New York State, New York City and Yonkers withholding (wages paid in 2026)

> **VERIFIED 2026-11-30.** NYS-50-T-NYS (1/26) and NYS-50-T-NYC (1/26) were read in full; every rate, allowance and table row used by the module matches the Department's pages.
>
> State: all 50 single payroll-period rows (pp. 16-18) appear verbatim; the married annual schedule (p. 19) matches row for row, and the module's derived married period rows reproduce the printed weekly, biweekly, semimonthly, monthly and daily tables (p. 19) exactly; Tables B and C and Method III (p. 22: 10.45%, 11.10%, 11.70% from $1,077,550 single and $2,155,350 married) match. New York City: the annual schedule (pp. 25-26) and Tables B and C (p. 24) match. The city's printed Method II rows round some bounds differently from Method I; the module keeps the annualized method, which reproduces Method I's wage bracket cells, and stores the printed Method II rows in the pack for reference.


Prepared 2026-11-29. Module: `services/tax-engine/states/NY/{formula.js,2026.js}`, tests `tests/states/NY.test.js` (35 tests).

## Status

**DONE with a provenance caveat a reviewer must clear before calling the married / top-income / New York City figures "certified".**

The fetch tool available in this session returned only the first part of each Department PDF (about 56,000 characters of text; the cut is mid-sentence):

| Publication | Pages in PDF | Readable | Not readable |
|---|---|---|---|
| NYS-50-T-NYS (1/26) | 23 | 1-18 (p. 18 partly) | 19 married Method II tables, 20-21 dollar-to-dollar tables, 22 Method III, 23 conversion of tables |
| NYS-50-T-Y (1/26) | 27 | 1-18, header of 19 | 19 married tables, 20-27 (dollar-to-dollar, Method III, nonresident earnings tax tables, conversion) |
| NYS-50-T-NYC (1/26) | 32 | 1-11, part of 12 | 12-32 (remaining Method I tables, special tables, Method II pp. 25-26, conversion) |

Everything on the readable pages was taken from the Department. What sat on unreadable pages was taken from the USDA National Finance Center (NFC) tax formula bulletins and then tested against every Department figure that could be read. The table in "Provenance of every number" says exactly which is which. No number came from memory.

## Sources (all retrieved 2026-11-29)

1. **NYS-50-T-NYS (1/26), New York State Withholding Tax Tables and Methods**, NYS Department of Taxation and Finance. Cover: effective January 1, 2026 - December 31, 2026; p. 3: "for payrolls made on or after January 1, 2026". <https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf>
   - p. 3 Important information (2026 schedules revised for the rate reductions of Chapter 59 of the Laws of 2025, Part A); supplemental wage rate 11.70%.
   - pp. 4-13 Method I wage bracket tables (weekly to $650, biweekly to $1,300, semimonthly to $1,360, monthly to $2,720, daily to $130).
   - p. 14 Special tables: A (combined), B (deduction allowance), C (exemption allowance), D (federal-allowance adjustment).
   - p. 16 Method II single instructions and examples 1-4; p. 17 single Tables II-A (weekly), II-B (biweekly), II-C (semimonthly), II-D (monthly), II-E (daily) and the annual tax rate schedule.
   - p. 18 Method II married instructions; examples 1 and 3 complete, example 2 cut off.
2. **NYS-50-T-Y (1/26), Yonkers Withholding Tax Tables and Methods**. Effective January 1 - December 31, 2026. <https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_y.pdf>
   - p. 3 supplemental rates: resident 1.95975%, nonresident 0.50%; "nonresident earnings tax rate has not changed".
   - p. 14 Tables A-D (identical to NYS-50-T-NYS p. 14).
   - pp. 16 and 18 Method II steps (step 5: add column 5, then multiply by 16.75% (0.1675)) and eight worked examples (single 1-4, married 1-4).
3. **NYS-50-T-NYC (1/26), New York City Withholding Tax Tables and Methods**. Effective January 1 - December 31, 2026. <https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nyc.pdf>
   - p. 3 supplemental rate 4.25%; pp. 4-11 Method I wage bracket tables (weekly to $1,460, biweekly to $2,920).
4. **Withholding tax rate changes** (web page, updated December 2, 2025). 2026 changes apply to payrolls made on or after January 1, 2026; lists the three (1/26) publications; no New York City rate change. <https://www.tax.ny.gov/bus/wt/rate.htm>
5. **Department e-mail bulletin, 12/12/2025**, "Revised New York State and Yonkers withholding tax tables effective January 1, 2026". <https://content.govdelivery.com/accounts/NYTAX/bulletins/3fa1f5c>
6. **IT-2104-I (2026), Instructions for Form IT-2104** (web page updated December 16, 2025): worksheet lines 6-19 and 29-31. <https://www.tax.ny.gov/forms/current-forms/it/it2104i.htm>
7. **Form Y-203 (2025), Yonkers Nonresident Earnings Tax Return** (current form): lines 3b-6 and exclusion table. <https://www.tax.ny.gov/pdf/current_forms/it/y203_fill_in.pdf>; instructions Y-203-I (2025) <https://www.tax.ny.gov/pdf/current_forms/it/y203i.pdf>
8. **Tax Law section 601** (New York State Senate site): statutory rate tables for 2026 and for 2027-2032. <https://www.nysenate.gov/legislation/laws/TAX/601>
9. **USDA NFC bulletin NFC-26-1772477134, New York State Income Tax Withholding** (published March 5, 2026, effective pay period 02, 2026). <https://help.nfc.usda.gov/bulletins/2026/1772477134.htm>
10. **USDA NFC bulletin NFC-18-1516137348, New York City, New York Income Tax Withholding** (published January 16, 2018; still the current formula on the NFC tax map). <https://help.nfc.usda.gov/bulletins/2018/1516137348.htm>

11. **Withholding tax publications by number** (page updated November 23, 2026): lists the (1/26) PDFs above and the (1/27) web-page editions for 2027. <https://www.tax.ny.gov/pubs_and_bulls/publications/withholding/wt_pubs_and_bulls_by_number.htm>

No NFC bulletin exists for Yonkers on the NFC tax map (<https://help.nfc.usda.gov/systems/taxes/>).

## Formula (as implemented)

### New York State - Method II, Exact Calculation Method (NYS-50-T-NYS pp. 16-18)

1. Net wages = wages for the payroll period minus the combined deduction and exemption allowance for the period, filing status and number of exemptions (Table A; for more than 10 exemptions Table B + exemptions x Table C; the code always uses B + n x C, which equals Table A in all 132 printed cells).
2. Find the line of the payroll-period table (Tables II-A to II-E) whose columns 1-2 contain net wages.
3. Subtract column 3. 4. Multiply by column 4. 5. Add column 5. The sum is the tax.
6. Line 11 of the single tables (weekly $20,722, biweekly $41,444, semimonthly $44,898, monthly $89,796, daily $4,144, annual $1,077,550) sends the employer to Method III; for married the instruction is "annualized net wages at least $2,155,350" (p. 18).
7. Method III (p. 22 not readable; from NFC): tax = net wages x a flat rate chosen by annualized net wages: 10.45% from the Method III threshold, 11.10% from $5,000,000, 11.70% from $25,000,000.
8. Quarterly, semiannual and annual payrolls have no payroll-period table. The code annualizes the wages, uses the annual deduction ($7,400 single, $7,950 married), the $1,000 exemption and the annual tax rate schedule, then divides by the pay periods. (The publication's own "Conversion of tables to common payroll periods", p. 23, could not be read; see Open questions.)

### Yonkers resident surcharge (NYS-50-T-Y pp. 16, 18)

New York State amount from step 5 x 16.75%. The code multiplies the **unrounded** state amount, which reproduces all eight published Yonkers amounts exactly (rounding the state amount first would give $599.09 instead of the published $599.08 in single example 3).

### Yonkers nonresident earnings tax (Form Y-203)

Annualized wages minus the exclusion ($3,000 if wages are over $0 and not over $10,000; $2,000 up to $20,000; $1,000 up to $30,000; none above $30,000), x 0.5%, divided by the pay periods. Applied when the work locality is Yonkers and the employee is not a Yonkers resident; all wages of the job are treated as Yonkers wages. The withholding tables for this tax (NYS-50-T-Y pp. 23-26) could not be read; the annual return's table and rate are used instead, and NYS-50-T-Y p. 3 confirms the 0.50% rate.

### New York City resident tax

Annualized wages minus $5,000 (single) or $5,500 (married) and $1,000 per New York City exemption (IT-2104 line 2); annual schedule 2.05% to $8,000, $164 + 2.80% to $8,700, $184 + 3.25% to $15,000, $388 + 3.95% to $25,000, $783 + 4.15% to $60,000, $2,236 + 4.25% above; divided by the pay periods. Same schedule for single and married. Residents only (no nonresident tax).

Why annualized here and payroll-period tables for the State: the City's Method II tables (NYS-50-T-NYC pp. 25-26) could not be read, so no payroll-period figure for the City was available from the Department. The annualized computation reproduces the Department's own Method I table to the printed nickel in all 260 cells sampled (weekly and biweekly, single and married, wages $150 to $2,920). Expect a difference of at most a few cents per pay period against the City's Method II tables.

### Rounding

None of the three publications states a rounding rule. Per the contract the final per-period amount is rounded to the nearest cent, half up. Results on the published examples:

| Example | Published | Module |
|---|---|---|
| Single 1 weekly $400, 3 exemptions | $8.01 | $8.01 |
| Single 2 semimonthly $5,000, 1 exemption | $258.51 | $258.50 |
| Single 3 monthly $50,000, 3 exemptions | $3,576.63 | $3,576.63 |
| Single 4 daily $750, 2 exemptions | $44.10 | $44.10 |
| Married 1 weekly $400, 4 exemptions | $6.69 | $6.69 |
| Married 2 semimonthly $5,000, 3 exemptions | $248.11 | $248.12 |
| Married 3 monthly $50,000, 3 exemptions | $3,622.09 | $3,622.09 |
| Married 4 daily $750, 2 exemptions | $44.58 | $44.58 |
| Yonkers amounts for the same eight | $1.34, $43.30, $599.08, $7.39, $1.12, $41.56, $606.70, $7.47 | identical |

The two one-cent differences are slips in the publication's own arithmetic, in opposite directions: single example 2 prints $165.00 x 0.0753 as $12.43 (the product is $12.4245) and married example 2 prints $58.80 x 0.0707 as $4.15 (the product is $4.15716). No single rounding rule yields both printed figures; the tests allow one cent on those two examples and assert the exact unrounded figures.

## Provenance of every number

| Number(s) | Source | Check |
|---|---|---|
| Table B, Table C (all periods, both statuses) | DTF NYS-50-T-NYS p. 14 (read twice; identical on NYS-50-T-Y p. 14) | Table A = B + n x C in 132 cells |
| Single annual schedule, 10 lines | DTF p. 17 | equals NFC single table; 50 payroll-period lines consistent |
| Single Tables II-A to II-E, 10 lines each, line 11 thresholds | DTF p. 17 | each line = annual figure / periods, bounds to whole dollars, column 5 to cents |
| Married schedule lines 1-5 | same as single (NFC); lines 1-4 confirmed by DTF married Method I cells; line 2 by DTF married example 1 | |
| Married line 6: 96,800 / 5,143 / **6.57%** | NFC | rate consistent with DTF-confirmed line 7 base (5,143 + 10,850 x 0.0657 = 5,855.85) |
| Married line 7: 107,650 / 5,855 / 7.07% | NFC, confirmed by DTF: NYS-50-T-Y p. 18 example 2 quotes semimonthly line 7 as $4,485 - $6,569, 0.0707, $243.96 | |
| Married line 8: 157,650 / 9,388 / 8.01% | NFC, confirmed by DTF: NYS-50-T-Y p. 18 example 4 quotes daily line 8 as $606 - $814, $36.11, and $105.70 -> $8.47 (= x 0.0801) | |
| Married line 9: 211,550 / **13,708 / 6.40%** | NFC only (lower bound confirmed by the $814 above) | |
| Married line 10: **323,200 / 20,854 / 13.49%** | NFC only | running totals through lines 9 and 10 land within $3 of the DTF-confirmed line 8 and line 11 amounts (the printed single schedule has the same $2-3 slack) |
| Married line 11: 373,200 / 27,600 / 7.35% | NFC, confirmed by DTF: NYS-50-T-NYS p. 18 example 3 quotes monthly line 11 as $31,100 - $89,796, 0.0735, $2,300.00 | |
| Married line 12: 1,077,550 / **79,369 / 7.65%** | NFC only (bounds confirmed by DTF: $89,796 above; $2,155,350 on p. 18) | base = line 11 running total within $1 |
| Married payroll-period tables | **derived** from the annual schedule by the printing convention | the four married lines the Department quotes (weekly 2, semimonthly 7, monthly 11, daily 8) match exactly |
| Method III thresholds 1,077,550 / 2,155,350 | DTF pp. 16-18 | |
| Method III rates **10.45% / 11.10% / 11.70%**, steps **5,000,000 / 25,000,000** | NFC only | top rate equals the DTF supplemental rate (p. 3) |
| Yonkers 16.75% | DTF NYS-50-T-Y pp. 16, 18 | eight examples exact |
| Yonkers nonresident 0.5% and exclusions | DTF Form Y-203 (2025); rate also NYS-50-T-Y p. 3 | |
| New York City deduction 5,000 / 5,500, exemption 1,000, schedule | NFC (2018 bulletin; DTF: no City change for 2026) | 260 DTF Method I cells within the printed 5 cents |
| IT-2104 line 15 = 2 allowances | DTF IT-2104-I (2026) | |

Bold = no Department figure for that exact number could be read in this session.

### Per-period convention

Every printed single payroll-period line equals the annual schedule line divided by the pay periods with column 1-3 amounts rounded half-up to whole dollars and column 5 rounded half-up to cents (50 of 50 lines, plus the five line-11 thresholds; test "every printed single payroll-period line..."). The married tables are built with the same rule and agree with all four married lines the Department quotes in its examples. Tables B and C are stored as printed.

### What the Method I tables show

366 cells of the State's Method I tables (all five pay frequencies, both statuses) were compared with the annual schedule applied to annualized midpoint wages. Every cell rounds to the printed 10-cent value, with one systematic exception: in the 11,700-13,900 bracket the bracket tables are $1 a year higher. That matches Tax Law 601(c)(1)(vii), whose third line is "$473 plus 5.15%", while the Method II schedule on p. 17 prints 472.00 (and 9.08 / 18.15 / 19.67 / 39.33 / 1.82 per period, all 472-based). The module follows Method II as printed. The Method I test therefore allows $0.09 (10-cent printing plus per-period table rounding) and $1 a year more in that bracket.

## Default certificate mapping (wizard facts -> Form IT-2104)

| Wizard fact | Certificate value | Why |
|---|---|---|
| single | "Single or Head of household" tables | IT-2104 box |
| headOfHousehold | single tables, +2 allowances | one box for single and head of household; worksheet line 15 "head of household status and only one job: enter 2" |
| marriedJoint | "Married" tables | IT-2104 box; one job assumed, as for the federal default |
| marriedSeparate | single tables | "Married, but withhold at higher single rate" box; New York taxes married-separate filers on the single schedule. IT-2104-I gives no rule for this status, so the contract's usual mapping is used |
| dependents | 1 allowance each (line 6) | "do not include yourself or, if married, your spouse": New York grants no allowance for the employee or spouse |
| age65OrBlindCount | ignored | IT-2104 has no such allowance |
| New York City allowances (line 2) | dependents (+2 head of household) | Part 4: line 29 = line 6, line 30 = lines 15-18 |
| credits (lines 7-14) | not assumed | they depend on facts the wizard does not collect |

Not assumed, on purpose: worksheet line 13 gives New York City residents 2 extra State allowances for the City school tax credit. Assuming it would lower State withholding by about $4 a biweekly check. A caller who wants it passes `certificate.allowances`.

IT-2104-I: if an employee who gave a 2020-or-later federal W-4 files no IT-2104, the employer may use zero allowances. NFC likewise defaults to single with zero.

Certificate keys: `stateFilingStatus` ("single" | "married"), `allowances`, `nycAllowances` (defaults to `allowances` when only that is given), `additionalWithholdingCents`, `nycAdditionalWithholdingCents`, `yonkersAdditionalWithholdingCents`, `exempt` (IT-2104-E: zeroes State, City and Yonkers resident tax; the Yonkers nonresident earnings tax is left in place), `nycResident`, `yonkersResident`, `yonkersNonresidentEarningsTax` (booleans that override the locality match).

## Localities

`residentLocality` is New York City when it reads New York, New York City, NYC, Manhattan, Brooklyn, Queens, Bronx / The Bronx or Staten Island (case, punctuation, "City of", and a trailing "NY" / "New York" are ignored). Neighbourhood postal names (for example Flushing, Astoria, Jamaica) are **not** recognised; pass `certificate.nycResident: true` for those. Yonkers is matched by name for both `residentLocality` (surcharge) and `workLocality` (nonresident earnings tax). A New York City resident working in Yonkers gets both `NY-NYC` and `NY-YONKERS`.

`localComponents` codes: `NY-NYC` "New York City Resident Tax"; `NY-YONKERS` "Yonkers Resident Tax Surcharge" or "Yonkers Nonresident Earnings Tax".

## Mid-year changes in 2026

None found. The Department's publication list (updated November 23, 2026) shows only two editions of each publication, (1/26) "for payrolls made on or after January 1, 2026" and (1/27) for 2027; the PDFs served on 2026-11-29 are the (1/26) editions marked effective through December 31, 2026. A Yonkers edition dated 11/01/25 reported by Bloomberg Tax on November 10, 2025 was the pre-release of the 2026 tables, not a 2026 mid-year change.

## Cross-check against NFC

NFC's single table equals the Department's p. 17 annual schedule line for line. NFC computes on annualized wages; the Department's Method II uses payroll-period tables, so NFC-style results differ from the module by a few cents (for example published example 1 is $8.01; annualized it is $7.99). NFC writes the top brackets as flat-rate brackets ("all earned income is taxed at the percentage shown"). No disagreement in any number was found.

## Open questions for the reviewer

Read these pages of the PDFs in a browser and compare; each is a few lines:

1. NYS-50-T-NYS p. 19: married Tables II-A to II-E and annual schedule. Check lines 6, 9, 10 and 12 (the bold numbers above) and that each payroll-period line is the annual line divided and rounded as described. If a printed line differs, add `periodTables.married` to the pack; the formula uses printed tables when present.
2. NYS-50-T-NYS p. 22: Method III wording (rate applied to net wages of the period), the rates 0.1045 / 0.1110 / 0.1170 and the $5,000,000 / $25,000,000 steps.
3. NYS-50-T-NYS p. 23: how quarterly, semiannual and annual payrolls are to be converted (the module annualizes).
4. NYS-50-T-NYC pp. 24-26: City Tables B/C and Method II tables. If exact agreement with Method II is wanted, add them as `periodTables` and switch `params.nyc.calculation` to `"payroll-period-tables"` (needs printed `deductionAllowance` / `exemptionAllowance` per period).
5. NYS-50-T-Y pp. 22-26: Yonkers Method III and the nonresident earnings tax withholding tables.
6. Whether IT-2104-E also stops the Yonkers nonresident earnings tax (the module keeps withholding it).

## 2027 status

**The 2027 tables are published, but no `2027.js` could be written: BLOCKED for 2027 by the fetch tool, not by the State.**

- **Published.** The Department's list of withholding publications (page updated November 23, 2026) carries (1/27) editions of all three publications, each "revised for payrolls made on or after January 1, 2027", as web pages rather than PDFs: <https://www.tax.ny.gov/pubs_and_bulls/publications/withholding/wt_pubs_and_bulls_by_number.htm>
  - NYS-50-T-NYS (1/27): <https://www.tax.ny.gov/forms/publications/wt/nys50-t-nys.htm>
  - NYS-50-T-NYC (1/27): <https://www.tax.ny.gov/forms/publications/wt/nys50-t-nyc.htm>
  - NYS-50-T-Y (1/27): <https://www.tax.ny.gov/forms/publications/wt/nys50-t-y.htm>
  
  The older "Withholding tax rate changes" page had not been updated since December 2, 2025 and still shows only 2026; do not rely on it.
- **What could be read** (the fetch tool returns only the first 80,000 characters or so of each page, which ends inside the Method 1 wage bracket tables):
  - All three are effective January 1, 2027 - December 31, 2027.
  - State and Yonkers, "General changes for 2027": the 2027 New York State rate schedules were revised for the rate reductions of Chapter 59 of the Laws of 2025 (Part A); employers must use the revised tables for payrolls made on or after January 1, 2027.
  - Supplemental rates unchanged: State 11.70%, New York City 4.25%, Yonkers resident 1.95975% (so the surcharge is still 16.75% of the State amount), Yonkers nonresident 0.50%. "The Yonkers nonresident earnings tax rate has not changed."
  - New York City: 110 cells of the 2027 weekly Method 1 tables (rows $300, $500, $800, $1,100, $1,400, single and married, exemptions 0-10) are identical to the 2026 edition, and the City page lists no change. The City schedule is evidently unchanged.
  - Yonkers 2027 weekly Method 1 cells agree with the lower statutory rates (for example single $500-$510, 0 exemptions: $2.70; the 2026 schedule would give $2.75).
- **What could not be read:** the special allowance tables, the Method 2 (exact calculation) tables for single and married, Method 3 and the conversion table. These are the numbers a 2027 pack needs.
- **Enacted change behind the new tables.** Tax Law 601(a)(1)(viii) and (c)(1)(viii), "for taxable years beginning after two thousand twenty-six and before two thousand thirty-three": 3.80%, 4.30%, 5.05%, 5.30% and 5.80% on the first five brackets (2026: 3.90%, 4.40%, 5.15%, 5.40%, 5.90%); 6.85% and above unchanged. The withholding schedule cannot be rebuilt from the statute because the Department builds benefit-recapture adjustments into the upper lines, so nothing was extrapolated.
- **Consequence.** The 2026 pack must not be used for wages paid in 2027. Before the first 2027 payroll someone must read Method 2 (single and married tables, Tables A-C), Method 3 and the conversion table from the pages above and write `NY/2027.js`. The pack format already supports printed married tables (`periodTables.married`); the New York City block can be copied from 2026 once its Method 2 page confirms no change; `yonkers.residentSurchargeRate` stays 0.1675.
- **Timing, for future years.** The 2026 editions were announced on December 12, 2025; the 2027 editions were listed by November 23, 2026.

## Research limits in this session

Web search budget (shared with other agents) ran out after six searches, and web fetches were rate-limited; all later navigation was by links found on fetched official pages. PDFs could not be saved to disk, so `pdftotext` was not available; all PDF text came through the fetch tool's extraction, re-read a second time for the Method I rows used in tests.
