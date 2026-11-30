# New Mexico (NM) state income tax withholding

Status: DONE for 2026. 2027 status could not be determined in this session (see "2027 status").

Research date: 2026-11-29. Module files: `services/tax-engine/states/NM/formula.js`, `2026.js`, `tests/states/NM.test.js`.

## Sources

| # | Document | Publisher | Revision | URL | What was read |
|---|----------|-----------|----------|-----|---------------|
| 1 | FYI-104, New Mexico Withholding Tax, "Effective January 1, 2026" | New Mexico Taxation and Revenue Department | Rev. 11/2025 | https://klvg4oyd4j.execute-api.us-west-2.amazonaws.com/prod/PublicFiles/34821a9573ca43e7b06dfad20f5183fd/99f34f8c-568d-42ab-8569-659e31586239/FYI-104%202026.pdf | pp. 2-4 (General Information, Amount to Withhold, How to use the Withholding Tax Tables, supplemental wages, Special Situations), pp. 5-8 (Tables 1-8) |
| 2 | Wage Withholding Tax (web page) | New Mexico Taxation and Revenue Department | page as of 2026-11-29 | https://www.tax.newmexico.gov/businesses/wage-withholding-tax/ | "Employers should refer to the New Mexico State Wage Withholding Tables located in the FYI-104" |
| 3 | New Mexico State Income Tax Withholding, bulletin NFC-26-1776874663 (cross-check only) | USDA National Finance Center | Published June 25, 2026, effective Pay Period 11, 2026 | https://help.nfc.usda.gov/bulletins/2026/1776874663.htm | annual Single / Married / Head of Household tables, status mapping |
| 4 | FYI-104, New Mexico Withholding Tax, "Effective January 1, 2025" (prior year, comparison only) | New Mexico Taxation and Revenue Department | Rev. 11/2024 | https://tax.newmexico.gov/businesses/wp-content/uploads/sites/4/2022/12/FYI-104_2025.pdf | Table 7 (annual) |
| 5 | "New Mexico Releases 2026 Withholding Formula" (news, background only) | Bloomberg Tax | 2025-11-21 | https://news.bloombergtax.com/payroll/new-mexico-releases-2026-withholding-formula | release date and zero-bracket amounts |

About the host of source 1: the Department's Forms & Publications page (https://www.tax.newmexico.gov/forms-publications/) is a folder browser ("Expand the folders below ... Open File") and the file itself is served from the address above, which a web search returned for "FYI-104 REV. 11/2025". The document identifies itself as FYI-104, Rev. 11/2025, effective January 1, 2026, with the page heading "New Mexico State Wage Withholding Tax Tables for Percentage Method of Withholding (For wages paid on or after January 1, 2026)". Its annual tables equal the NFC bulletin's tables, and its zero brackets equal the figures Bloomberg Tax reported from the Department's 2025-11-20 release. A reviewer who wants the same file from the Department's own menu should open Forms & Publications > Publications > FYIs.

How the documents were read: through the session's web fetch tool, which returns the PDF text through a summarizing model. Tables 1-8 were requested two tables at a time.

Transcription checks:

1. All 357 per-period figures (Tables 1-6 and 8) equal the Table 7 annual figure divided by the pay periods and rounded the way the Department rounds: thresholds to the nearest dollar (nearest 10 cents in Table 8), base amounts to the cent. Zero mismatches. `tests/states/NM.test.js` repeats this check.
2. Table 7 is internally consistent: every base amount equals the tax accumulated on the rows below it.
3. Table 7 equals all 30 rows of the NFC bulletin's annual tables.

## What the official document says

### Certificate and statuses

* "New Mexico does not have a state equivalent of the Federal Form W-4. Instead, employees should complete a copy of the Federal Form W-4 for New Mexico withholding tax purposes, writing 'For New Mexico State Withholding Only' across the top in prominent letters."
* "The withholding tables in this publication have been updated to reflect the standard deduction for the year and the change to the federal W-4 by removing withholding allowance deduction amounts from wages." Withholding allowances are therefore not subtracted. The tables alone determine the amount.
* Each table has three sub-tables: "(a) SINGLE person", "(b) MARRIED person", "(c) HEAD of HOUSEHOLD person".
* "NOTE: In the case of a married employee who has elected withholding at the higher single rate for federal purposes, the single rate for New Mexico state withholding purposes must also be used."
* "No withholding is required if the total withholding for an employee during any one month is less than one dollar."

### How to use the tables (official example, p. 2)

Married employee, weekly taxable wages $1,000.00, $20.00 additional withholding requested:

1. Withholding is based on the taxable wage payment of $1,000.00.
2. Use Table 1 (weekly), section (b) married: over $790 but not over $1,098 is $12.77 plus 4.3% of excess over $790.
3. $1,000.00 - $790.00 = $210.00 x 0.043 = $9.03.
4. $12.77 + $9.03 = $21.80 withholding tax due.
5. $21.80 + $20.00 = $41.80.

### Tables

Table 7, ANNUAL (the other seven tables are this table divided by the pay periods):

| Rate | (a) SINGLE over | base | (b) MARRIED over | base | (c) HEAD of HOUSEHOLD over | base |
|---|---|---|---|---|---|---|
| 0 | not over $8,050 | $0.00 | not over $16,100 | $0.00 | not over $12,075 | $0.00 |
| 1.5% | $8,050 | $0.00 | $16,100 | $0.00 | $12,075 | $0.00 |
| 3.2% | $13,550 | $82.50 | $24,100 | $120.00 | $20,075 | $120.00 |
| 3.2% | $20,550 | $306.50 | $32,100 | $376.00 | $28,075 | $376.00 |
| 4.3% | $24,550 | $434.50 | $41,100 | $664.00 | $37,075 | $664.00 |
| 4.3% | $33,550 | $821.50 | $57,100 | $1,352.00 | $53,075 | $1,352.00 |
| 4.7% | $41,550 | $1,165.50 | $66,100 | $1,739.00 | $62,075 | $1,739.00 |
| 4.7% | $58,550 | $1,964.50 | $102,100 | $3,431.00 | $98,075 | $3,431.00 |
| 4.9% | $74,550 | $2,716.50 | $116,100 | $4,089.00 | $112,075 | $4,089.00 |
| 5.9% | $218,050 | $9,748.00 | $331,100 | $14,624.00 | $327,075 | $14,624.00 |

Tables 1-6 and 8 (weekly, bi-weekly, semi-monthly, monthly, quarterly, semi-annual, daily or miscellaneous) are in `2026.js` exactly as printed, keyed by pay periods per year (52, 26, 24, 12, 4, 2, 260).

Zero brackets: $8,050, $16,100 and $12,075. The 2025 edition used $7,500, $15,000 and $11,250. Observation, not a quoted rule: these are one half of $16,100, $32,200 and $24,150, which I understand to be the 2026 federal standard deductions (not fetched from a federal source in this session). FYI-104 says only that the tables "have been updated to reflect the standard deduction for the year".

### Bracket restructuring effective 2025

The 2026 tables carry the same six-rate structure as the 2025 edition (Rev. 11/2024, effective January 1, 2025): 1.5%, 3.2%, 4.3%, 4.7%, 4.9% and 5.9%, with identical bracket widths and identical base amounts ($82.50 ... $9,748.00 single, $120.00 ... $14,624.00 married and head of household). Only the zero bracket moved. For a single employee the rates above the zero bracket apply to the first $5,500, the next $11,000, the next $17,000, the next $33,000, the next $143,500, and everything over $210,000. So the 2026 tables do reflect the structure first published for 2025. I did not fetch the session law or section 7-2-7 NMSA 1978 itself, and I did not fetch a pre-2025 table to show the older structure.

### Supplemental wages

"The same method used for calculating federal withholding on irregular or supplemental wages should be used for state withholding. If the federal withholding is calculated using a flat percent, a flat 5.9% of the supplemental wage or fringe benefit amount should be withheld for state tax purposes." The engine uses the aggregate method, so the 5.9% figure is stored in the pack for reference only.

## Formula as implemented

1. Period wages are taken as given (no annualizing). FYI-104 prints a table for each of the eight payroll periods the engine supports.
2. Pick the table for the pay frequency and the sub-table for the status.
3. Find the row where wages are over `over` and not over `notOver`. A wage exactly equal to a threshold stays in the lower row, as the printed wording says.
4. Tax = base + rate x (wages - over). Wages not over the first threshold give zero.
5. Add `certificate.additionalWithholdingCents`.
6. Round to the nearest cent, half up.
7. `certificate.exempt: true` returns zero.

Why period tables and not annualizing: the Department's own method is the period table, and the official example is worked that way. The NFC bulletin annualizes with the annual table. The two agree within 5 cents per pay period for every case in the test sweep. The gap comes from the Department rounding each period threshold to a whole dollar and each base amount to a cent.

## Rounding

FYI-104 prints no rounding instruction. The module rounds the final per-period amount to the nearest cent (CONTRACT.md default). The official example is exact in cents ($21.80). The "less than one dollar in a month" sentence is permissive ("No withholding is required") and depends on the month's total, so the module does not zero small amounts.

## Default certificate mapping (wizard facts only)

| Wizard filing status | FYI-104 sub-table | Why |
|---|---|---|
| single | (a) SINGLE | W-4 Step 1(c) box |
| marriedSeparate | (a) SINGLE | The federal W-4 has one box for "Single or Married filing separately". The NFC bulletin maps S and MS to Single. FYI-104 requires the single rate when a married employee elects it federally |
| marriedJoint | (b) MARRIED | W-4 Step 1(c) box, Step 2 not checked |
| headOfHousehold | (c) HEAD of HOUSEHOLD | W-4 Step 1(c) box |

Dependents and the age-65/blind count do not change the amount: New Mexico's tables no longer subtract withholding allowances, and FYI-104 gives no dollar value for an allowance. FYI-104 "Special Situations" item 2 tells an employee who wants lower state withholding to use Step 4(b) of the federal form on the New Mexico copy. The wizard does not collect that, and the module does not model it.

Certificate keys a caller may pass: `table` ("single", "married", "headOfHousehold"), `additionalWithholdingCents`, `exempt`.

## Known misprint in FYI-104 Rev. 11/2025

Table 3 (SEMI-MONTHLY) prints its zero rows as "Not Over $304" (single), "$608" (married) and "$456" (head of household). Its first taxed rows start "Over $335", "$671" and "$503". The $304 / $608 / $456 figures are the 2024 zero brackets ($7,300, $14,600 and $10,950 divided by 24). The taxed rows agree with Table 7 (8,050 / 24 = 335.42, 16,100 / 24 = 670.83, 12,075 / 24 = 503.13) and with every other table. The module treats semi-monthly wages up to $335 / $671 / $503 as zero withholding, which is also what the printed rows produce, because no printed row taxes wages between the two figures. Read twice from the document.

## Mid-year changes in 2026

None found. The edition read is Rev. 11/2025, effective January 1, 2026. The NFC bulletin dated June 25, 2026 (effective Pay Period 11, 2026) carries the same annual tables, so its mid-year date is NFC's own implementation date, not a second state table. I could not search for a later 2026 revision after the session's search budget ran out.

## Tests

`tests/states/NM.test.js`: 27 tests. The official example (with and without the $20 additional amount), one or more rows from each of Tables 1-8 with the row quoted in the test title, all three sub-tables, low / middle / high wages, all eight pay frequencies, the exact-threshold rule, the Table 3 misprint, the Table 7 derivation check for all 357 figures, the NFC annualized cross-check (within 5 cents), and wizard-only default mapping for all four filing statuses.

## Not verified / open questions

1. 2027 edition of FYI-104: not checked (see below).
2. The session law behind the 2025 bracket restructuring was not fetched. The claim above rests on the 2025 and 2026 editions of FYI-104.
3. FYI-104's Step 4(b) route for reducing state withholding is not modelled.
4. Whether a later 2026 revision of FYI-104 exists was not searched after the search budget ran out. The NFC bulletin of June 2026 argues against one.

## 2027 status

Not determined. No `2027.js` was written.

* The 2026 edition is dated Rev. 11/2025, and Bloomberg Tax reported the Department released the 2026 formula on November 20, 2025. New Mexico therefore normally publishes the next year's FYI-104 in the second half of November, so a 2027 edition may already exist on 2026-11-29.
* I could not look for it: the session's shared web search budget was used up, the Department's Forms & Publications page is a script-driven folder browser that the fetch tool cannot list, and a direct request for a "FYI-104 2027.pdf" file beside the 2026 file was refused by the fetch tool's hourly rate limit.
* Expected change, not confirmed: the zero brackets moved between the 2025 and 2026 editions while every rate and bracket width stayed the same, so the 2027 edition will probably move the zero brackets again. No rate or bracket-width change for 2027 was found in the documents read, and none was searched for in the statutes.

Reviewer action: open Forms & Publications > Publications > FYIs on tax.newmexico.gov, look for FYI-104 "Effective January 1, 2027", and add `2027.js` from its Tables 1-8 before the first 2027 pay date.
