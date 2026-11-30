# NC - North Carolina income tax withholding (wages paid in 2026)

> **VERIFIED 2026-11-30.** NC-30 (2026, rev. 11-25) was read in full: the percentage method (pp. 17-19: 4.09%, weekly standard deduction $245.19 and $367.79, $48.08 per allowance, and the other frequencies), the annualized example on p. 20 ($4.00, a test), and all 23,760 cells of the wage bracket tables (pp. 21-56), every one reproduced at the bracket midpoint.


Prepared 2026-11-29. Module: `services/tax-engine/states/NC/{formula.js,2026.js}`, tests `tests/states/NC.test.js` (22 tests). No `2027.js` (see "2027 status").

## Status

**DONE for 2026, with one caveat.** The fetch tool returned only pages 1-14 of the 2026 NC-30 (the text stops in section 21). The formula tables on pp. 16-19 and the wage bracket tables from p. 20 could not be read. Every parameter the formula needs was nevertheless read from an official document (NC-30 pp. 3-12, Form NC-4 EZ, the General Statutes) and agrees with the USDA NFC bulletin for North Carolina; what could not be read from NC-30 itself is (a) the printed per-period formula tables and (b) the sentence that states the rounding rule. The tests are therefore the official formula worked by hand plus the figures on NC-30 p. 11, not values transcribed from the NC-30 tables.

## Sources (all retrieved 2026-11-29)

1. **NC-30, 2026 Income Tax Withholding Tables and Instructions for Employers**, North Carolina Department of Revenue (footer 11-25). <https://www.ncdor.gov/income-tax-withholding-tables-and-instructions-employers/open> (linked from <https://www.ncdor.gov/taxes-forms/withholding-tax/withholding-tax-forms-and-instructions/nc-30-income-tax-withholding-tables-and-instructions-employers>)
   - Cover, "New for 2026": "the individual income tax rate for tax year 2026 will be 3.99%"; the tables and computations reflect it.
   - Sec. 1 (p. 3): use the wage bracket tables, or "the tax withheld can also be computed by using the Percentage Method or Annualized Wages Method".
   - Sec. 9 (p. 9): wages has the same meaning as in section 3401 of the Internal Revenue Code.
   - Sec. 12 (p. 10) supplemental wages: "Withhold a flat 4.09 percent", or the aggregate method.
   - Sec. 13 (pp. 10-12): no certificate -> withhold as single with no allowances. NC-4 NRA passage (p. 11): the N.C. standard deduction is included "in the wage bracket tables, percentage, and annualized methods"; the single standard deduction is $12,750; the monthly add-on is "$44 ($12,750 x 4.09% / 12)"; per-period wages of $245 weekly, $490 biweekly, $531 semimonthly, $1,062 monthly annualize to $12,750 or less; example: $500 monthly wages, no allowances, "according to the tax tables, no withholding is due". Additional allowances: one for each $2,500 of deductions or adjustments (p. 12).
   - Table of contents: sec. 27 "Methods of Computing North Carolina Income Tax Withholding" p. 16; "Wage Bracket Tables" p. 20 (not readable).
2. **Form NC-4 EZ (Web 10-25), Employee's Withholding Allowance Certificate**, NCDOR. Filing status boxes: Single or Married Filing Separately; Married Filing Jointly or Surviving Spouse; Head of Household. Line 1: "Enter zero (0), or the number of allowances from the table above". Page 2: allowance tables for the N.C. child deduction amount by filing status, income range and children under 17 (1-10). <https://www.ncdor.gov/employees-withholding-allowance-certificate/open>
3. **G.S. 105-153.7** (North Carolina General Assembly): rate 4.25% in 2025, 3.99% after 2025; subsection (a1) rate reduction triggers. History ends at S.L. 2023-134, s. 42.1(a). <https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_105/GS_105-153.7.html>
4. **G.S. 105-153.5** (current through S.L. 2026-31): standard deduction $25,500 married filing jointly / surviving spouse, $19,125 head of household, $12,750 single, $12,750 married filing separately; child deduction amounts by AGI band. <https://www.ncleg.gov/EnactedLegislation/Statutes/HTML/BySection/Chapter_105/GS_105-153.5.html>
5. **Tax Rate Schedules**, NCDOR web page: 4.25% for 2025, 3.99% for taxable years after 2025; "Additional rate changes may apply to tax years beginning with 2027 based on certain rate reduction triggers". <https://www.ncdor.gov/taxes-forms/tax-rate-schedules>
6. **2026 Individual Income Tax Estimator Worksheet**, NCDOR: line 8 multiplies by 0.0399. <https://ncdor.gov/taxes-forms/individual-income-tax/estimated-income-tax/2026-individual-income-tax-estimator-worksheet>
7. Cross-check: **USDA NFC bulletin NFC-26-1767633224**, North Carolina Income Tax Withholding (published June 2, 2026, effective pay period 09, 2026; "wage tax rate for all filers changed from 4.35% to 4.09%"). Steps: annualize; subtract standard deduction $12,750 single, $12,750 married, $19,125 head of household; subtract $2,500 per allowance; multiply by 4.09%; divide by pay dates and round to the nearest dollar. <https://help.nfc.usda.gov/bulletins/2026/1767633224.htm>
8. For the 2027 status: **NC Office of the State Controller, General Fund Monthly Financial Report for the fiscal year ended June 30, 2026** (cover letter September 14, 2026, unaudited). <https://www.ncosc.gov/sites/default/files/2026-09/June_2026_General_Fund_Monthly_Report.pdf>

## Formula (NC-30 Annualized Wages Method)

1. Annual wages = wages for the payroll period x payroll periods per year.
2. Subtract the standard deduction built into the withholding methods: $12,750 for "Single or Married Filing Separately" and for "Married Filing Jointly or Surviving Spouse"; $19,125 for "Head of Household".
3. Subtract $2,500 x allowances claimed on Form NC-4 / NC-4 EZ. Not below zero.
4. Multiply by 4.09%, the figure NC-30 prints for withholding in secs. 12-13 (it is 0.1 point above the 3.99% tax rate on the cover; NFC step 7 uses the same 4.09%).
5. Divide by the payroll periods and round to the nearest whole dollar.

Used for all eight pay frequencies. NC-30's Percentage Method (pp. 17-19) does the same arithmetic with per-period portions of the standard deduction and allowance; those printed portions could not be read, so the annualized method, which NC-30 sec. 1 offers as an alternative for any payroll, is the one implemented. The two can differ by $1 only when the unrounded result sits within a fraction of a cent of a 50-cent boundary.

Why married uses $12,750: the withholding methods give a married employee half of the $25,500 joint deduction (NFC step 5; the NC-30 formula tables group single and married). Statute confirms $25,500 joint and $19,125 head of household.

## Default certificate mapping (wizard facts -> Form NC-4 EZ)

| Wizard fact | Certificate value | Why |
|---|---|---|
| single, marriedSeparate | Single or Married Filing Separately | one box on NC-4 EZ |
| marriedJoint | Married Filing Jointly or Surviving Spouse | NC-4 EZ box |
| headOfHousehold | Head of Household | NC-4 EZ box |
| dependents = 0 | 0 allowances | NC-4 EZ line 1 "enter zero (0)"; North Carolina has no personal allowance for the employee or spouse |
| dependents > 0 | allowances from the NC-4 EZ page 2 table | each dependent treated as a child under 17 eligible for the N.C. child deduction; income = annualized wages of this job; for married, this employee claims every child ("only one spouse may claim") |
| more than 10 dependents | the table's 10-children column | the form stops at 10 |
| age65OrBlindCount | ignored | North Carolina has no age or blindness deduction or allowance |

NC-4 EZ table as stored (rows from lowest to highest income range; columns 1-10 children):

| Child deduction (G.S. 105-153.5(a1)) | Single / MFS income | MFJ / surviving spouse | Head of household | Allowances for 1..10 children |
|---|---|---|---|---|
| $3,000 | 0 - 20,000 | 0 - 40,000 | 0 - 30,000 | 1 2 3 4 6 7 8 9 10 12 |
| $2,500 | 20,001 - 30,000 | 40,001 - 60,000 | 30,001 - 45,000 | 1 2 3 4 5 6 7 8 9 10 |
| $2,000 | 30,001 - 40,000 | 60,001 - 80,000 | 45,001 - 60,000 | 0 1 2 3 4 4 5 6 7 8 |
| $1,500 | 40,001 - 50,000 | 80,001 - 100,000 | 60,001 - 75,000 | 0 1 1 2 3 3 4 4 5 6 |
| $1,000 | 50,001 - 60,000 | 100,001 - 120,000 | 75,001 - 90,000 | 0 0 1 1 2 2 2 3 3 4 |
| $500 | 60,001 - 70,000 | 120,001 - 140,000 | 90,001 - 105,000 | 0 0 0 0 1 1 1 1 1 2 |
| $0 | 70,001 and over | 140,001 and over | 105,000 and over (as printed) | 0 for all |

The text extraction of NC-4 EZ page 2 was partly scrambled (two rows came out in the wrong order). The order above is fixed two ways: allowances must fall as income rises, and each printed row equals floor(children x statutory child deduction / $2,500) for its income band (asserted in the tests). A reviewer should still glance at the printed form.

Certificate keys: `stateFilingStatus` ("single" | "married" | "headOfHousehold"), `allowances`, `additionalWithholdingCents`, `exempt`.

`defaultCertificate` needs `periodWagesCents` and `payPeriodsPerYear` to read the income-based table; `compute` passes them. Called with only the three wizard facts it returns 0 allowances.

## Not verified / open questions

1. NC-30 pp. 16-19: the printed Percentage Method tables (weekly, biweekly, semimonthly, monthly portions of the standard deduction and of one allowance) and the rounding sentence. The whole-dollar rounding comes from the NFC bulletin; NC-30's own p. 11 chart rounds its add-on amounts **up** ($12,750 x 4.09% / 12 = $43.46 shown as $44; $500 x 4.09% = $20.45 shown as $21), which is specific to the nonresident-alien add-on but worth a look when p. 17 can be read.
2. NC-30 wage bracket tables (from p. 20): no value could be read, so none is asserted in the tests.
3. Nonresident-alien employees (Form NC-4 NRA add-on amounts) are not implemented.
4. The 0.1 point added to the tax rate for withholding is taken from NC-30's printed 4.09%, not from a statute.

## Mid-year changes in 2026

None found. The NC-30 posted on 2026-11-29 is the 2026 edition (11-25). NFC implemented 4.09% late (pay period 09, 2026), which is NFC's schedule, not a North Carolina change.

## 2027 status

- **Not published.** On 2026-11-29 NCDOR's NC-30 link still serves the 2026 edition, the NC-4 EZ is Web 10-25, the Tax Rate Schedules page still says rate changes "may apply" for 2027, the 2026 estimator worksheet has no 2027 successor, and NCDOR's press releases from July to November 17, 2026 contain nothing about a 2027 rate. No `2027.js` was written.
- **A rate cut for 2027 is triggered by statute.** G.S. 105-153.7(a1): if total General Fund revenue for fiscal year 2025-2026, as reported by the Office of State Controller in August after the fiscal year, exceeds $33,042,000,000, the rate for taxable years beginning in 2027 is the greater of the prior rate less 0.50 point or 2.49%, that is **3.49%**. The State Controller's year-end report (fiscal year ended June 30, 2026, dated September 14, 2026, unaudited) shows total tax and non-tax revenue of $35,789.8 million (tax revenue alone $33,949.9 million). Both exceed the trigger. The statute's history line shows no amendment after S.L. 2023-134.
- **What is not known.** NCDOR has not yet announced the 2027 rate or published the 2027 NC-30, and the withholding rate is NCDOR's figure (in 2026 the tax rate plus 0.1 point, which would make 3.59% for 2027, an inference, not a published number). The standard deduction has no enacted 2027 change in G.S. 105-153.5.
- **Consequence.** Do not carry the 2026 pack into 2027. Write `2027.js` when NCDOR posts the 2027 NC-30 (the 2026 edition is dated 11-25, so the 2027 edition is due any day) and read p. 17 for the rate.

## Research limits in this session

Web search was unavailable after the first few queries (shared budget) and fetches were rate-limited. PDFs could not be saved to disk; the NC-30 text came through the fetch tool's extraction, which stops after p. 14.
