# Colorado (CO) state income tax withholding

> **VERIFIED 2026-11-30.** DR 1098 (11/17/26), the 2027 worksheet, was read directly: brackets 3.7% to $25,000; $925 + 4.2% to $100,000; $4,075 + 4.4% to $500,000; $21,675 + 7.4% to $750,000; $40,175 + 7.9% to $1,000,000; $59,925 + 8.4% above; default allowances $5,500 single or married filing separately, $11,000 married filing jointly, $8,500 head of household. All equal the 2027 pack.


Status: DONE. 2026 rule pack is official. 2027 rule pack is official (the Department of Revenue has published the 2027 worksheet).

Research date: 2026-11-29. Module files: `services/tax-engine/states/CO/formula.js`, `2026.js`, `2027.js`, `tests/states/CO.test.js`.

## Sources

| # | Document | Publisher | Revision | URL | What was read |
|---|----------|-----------|----------|-----|---------------|
| 1 | 2026 Colorado Withholding Worksheet for Employers, form DR 1098 | Colorado Department of Revenue | DR 1098 (10/21/25) | https://tax.colorado.gov/sites/default/files/documents/DR_1098_Colorado_Withholding_Worksheet_for_Employees.pdf | p. 1: rules 1-5, worksheet lines 1a-2f, Pay Period Table |
| 2 | 2027 Colorado Withholding Worksheet for Employers, form DR 1098 | Colorado Department of Revenue | DR 1098 (11/17/26) | https://tax.colorado.gov/sites/default/files/2026-11/DR_1098_2027.pdf | p. 1: rules 1-5, lines 1a-1e, 2, 3a-3e, Withholding Table Columns A-E, lines 2a-2d, Pay Period Table |
| 3 | DR 1098 landing page ("View & Download Form DR 1098 for 2027", "... for 2026", and the two Excel calculators) | Colorado Department of Revenue | page as of 2026-11-29 | https://tax.colorado.gov/DR1098 | which worksheet applies to which year |
| 4 | 2026 Colorado Employee Withholding Certificate, form DR 0004 | Colorado Department of Revenue | DR 0004 (10/29/25) | https://tax.colorado.gov/sites/tax/files/documents/DR_0004_2026.pdf | certificate Lines 2-3, Table 1 (standard allowance), Table 2, Worksheets 1-2 |
| 5 | Colorado Wage Withholding Tax Guide | Colorado Department of Revenue | Revised January 2026 | https://tax.colorado.gov/sites/tax/files/documents/Wage_Withholding_Tax_Guide_Jan_2026.pdf | Parts 1-3 |
| 6 | "Supporters of Colorado's graduated income tax measure declare victory" (news, background only) | Colorado Newsline / States Newsroom | 2026-11-05 | https://www.newsfromthestates.com/article/supporters-colorados-graduated-income-tax-measure-declare-victory | why the 2027 worksheet has brackets |

How the documents were read: through the session's web fetch tool, which returns the PDF text through a summarizing model. Each figure in the rule packs was read at least twice with differently worded requests (three times for the 2027 table), and the 2027 table was checked arithmetically (see below).

Not obtained:

* The Department's Excel calculators (`DR_1098_Withholding_Calculator_Nov_2025_Revision_for_2026.xlsx`, `DR_1098_Withholding_Calculator_Nov_2026_Revision_for_2027.xlsx`). The fetch tool returns only "[binary data]" for .xlsx files.
* A USDA National Finance Center bulletin for Colorado. No URL was located before the session's shared search budget ran out, so there is no NFC cross-check for this state.
* The Legislative Council Blue Book for the graduated income tax measure (`https://leg.colorado.gov/ballots/graduated-income-tax-2/files/blue-book`). The fetch was refused by the tool's hourly rate limit twice.

## What the official documents say

### 2026 worksheet, DR 1098 (10/21/25)

Rules above the worksheet:

1. If the employee submits form DR 0004, use the amounts on that form, including an amount of zero.
2. If the employee submits only a W-4, complete Step 2a from the W-4's expected filing status, unless they claim exemption.
3. If the employee submits only a W-4 and claims exemption, withhold zero unless the Department adjusts the claim.
4. If the employee submits neither form, complete Step 2a as if they submitted a W-4 with filing status "single".
5. "Do not adjust Colorado withholding outside of this calculation."

Worksheet lines:

| Line | Instruction |
|------|-------------|
| 1a | Employee's total taxable wages this payroll period (including overtime pay) |
| 1b | Number of pay periods per year (Pay Period Table) |
| 1c | Multiply line 1a by line 1b |
| 2a | DR 0004 Line 2 if completed. If no DR 0004, or its Line 2 is blank: "$11,000 if married filing jointly or qualifying surviving spouse; or $5,500 otherwise", from IRS Form W-4 Step 1(c) |
| 2b | Subtract line 2a from line 1c. If zero or less, enter zero |
| 2c | "Multiply line 2b by 4.40% (0.044)" |
| 2d | Divide line 2c by line 1b |
| 2e | DR 0004 Line 3 if completed (or an additional amount requested before 2022). Otherwise zero |
| 2f | Add lines 2d and 2e. "This is the Colorado withholding amount per pay period" |

Pay Period Table: Annually 1, Semiannually 2, Quarterly 4, Monthly 12, Semimonthly 24, Biweekly 26, Weekly 52, Daily 260.

The rate prescribed for 2026 withholding is 4.40%. Form DR 0004 (10/29/25) Worksheet 2 line 4 uses the same 4.40% (0.044). The Wage Withholding Tax Guide (Revised January 2026) states no rate and says the DR 1098 worksheet "prescribes the method for calculating the required amount of withholding".

About "Table 1": the assignment expected the no-DR-0004 allowance in a "Table 1" of DR 1098. The 2026 DR 1098 has no Table 1 and no worked example. The no-DR-0004 amounts are in line 2a ($11,000 / $5,500). "Table 1: Standard Allowance" belongs to form DR 0004 and holds the amount an employee may enter on DR 0004 Line 2:

| Filing status (W-4 Step 1(c)) | 1 job | 2 jobs | 3 jobs | 4+ jobs |
|---|---|---|---|---|
| Single or Married Filing Separately | $14,000 | $7,000 | $4,500 | $3,500 |
| Head of Household | $22,000 | $11,000 | $7,500 | $5,500 |
| Married Filing Jointly or Qualifying Surviving Spouse | $30,000 | $15,000 | $10,000 | $7,500 |

These DR 0004 amounts are not in the rule pack. They reach the formula only when a caller passes `certificate.annualWithholdingAllowance`.

### 2027 worksheet, DR 1098 (11/17/26)

Same five rules. Lines:

| Line | Instruction |
|------|-------------|
| 1a-1c | As 2026 |
| 1d | DR 0004 Line 2. If no DR 0004, or its Line 2 is blank: "$11,000 if married filing jointly or qualifying surviving spouse; $5,500 if single or married filing separately; or $8,500 if head of household" |
| 1e | Adjusted Annual Wages: subtract line 1d from line 1c. If zero or less, enter zero |
| 2 | Tentative withholding from line 2d of the Withholding Calculation |
| 3a | "Tax Credit Allowance, only from 2027 DR 0004 Line 3" |
| 3b | Net withholding: subtract line 3a from line 2. If zero or less, enter zero |
| 3c | Divide line 3b by line 1b |
| 3d | Additional withholding from 2027 DR 0004 Line 4 or 2022-2026 DR 0004 Line 3 (or a pre-2022 request). Otherwise zero |
| 3e | Add lines 3c and 3d. "This is the Colorado withholding amount per pay period" |

Withholding Table ("Choose the Tax Bracket (the row) for which Line 1e above is at least the amount in Column B but not more than the amount in Column C"):

| A: Tax Bracket | B: Taxable Wages are at least | C: Taxable Wages are not more than | D: Lower Bracket Withholding | E: Marginal Rate |
|---|---|---|---|---|
| 1 | $0 | $25,000 | $0 | 0.037 |
| 2 | $25,001 | $100,000 | $925 | 0.042 |
| 3 | $100,001 | $500,000 | $4,075 | 0.044 |
| 4 | $500,001 | $750,000 | $21,675 | 0.074 |
| 5 | $750,001 | $1,000,000 | $40,175 | 0.079 |
| 6 | $1,000,001 | N/A | $59,925 | 0.084 |

Withholding Calculation: 2a = Column D. 2b = "subtract Column B of the Withholding Table from Line 1e". 2c = line 2b times Column E. 2d = 2a + 2c.

Arithmetic check of the table as read: 25,000 x 0.037 = 925. 925 + 75,000 x 0.042 = 4,075. 4,075 + 400,000 x 0.044 = 21,675. 21,675 + 250,000 x 0.074 = 40,175. 40,175 + 250,000 x 0.079 = 59,925. Every Column D figure matches (a test asserts this).

## Formula as implemented

`formula.js` runs both worksheets from the rule pack:

1. Annual wages = period wages x pay periods per year (line 1c).
2. Allowance = `certificate.annualWithholdingAllowance` when given (DR 0004 Line 2, zero allowed). Otherwise the pack's `defaultAnnualAllowance` for the filing status (line 2a / 1d).
3. Adjusted annual wages = annual wages - allowance, not below zero (line 2b / 1e).
4. Tentative annual withholding = Column D + (adjusted wages - Column B) x Column E for the last row whose Column B is not above the adjusted wages. The 2026 pack has one row: 0, 0, 0.044.
5. 2027 only: subtract `certificate.taxCreditAllowance` (2027 DR 0004 Line 3), not below zero (lines 3a-3b).
6. Divide by pay periods per year (line 2d / 3c).
7. Add `certificate.additionalWithholdingCents` (line 2e / 3d).
8. Round to the nearest cent, half up.
9. `certificate.exempt: true` returns zero (rule 3).

Bracket edges in 2027: line 2b subtracts Column B, which is printed as $25,001, $100,001 and so on. The module follows the worksheet literally. Example: adjusted wages of $100,000 give 925 + 74,999 x 0.042 = $4,074.958, and $100,001 gives $4,075.00. The alternative reading (excess over $25,000) would give 4.2 cents a year more in bracket 2 and at most 8.4 cents a year more in bracket 6. Adjusted wages that fall strictly between Column C and the next Column B (for example $25,000.50) are computed in the lower bracket.

## Rounding

Neither worksheet, the DR 0004, nor the Wage Withholding Tax Guide gives a rounding instruction. The amount fields end in "$" with no pre-printed cents. The module therefore rounds the final per-period amount to the nearest cent (CONTRACT.md default) and keeps every intermediate line unrounded.

## Default certificate mapping (wizard facts only)

The wizard employee is treated as having given the employer a federal Form W-4 and no Colorado DR 0004. That is the state's own default path: DR 0004 is optional, and the worksheet supplies an allowance from the W-4 filing status when it is absent.

| Wizard filing status | 2026 allowance (line 2a) | 2027 allowance (line 1d) |
|---|---|---|
| single | $5,500 | $5,500 |
| marriedJoint | $11,000 | $11,000 |
| marriedSeparate | $5,500 ("otherwise") | $5,500 |
| headOfHousehold | $5,500 ("otherwise") | $8,500 |

Dependents and the age-65/blind count do not change Colorado withholding on this path. They matter only if the employee files DR 0004 (Worksheet 1, Table 2 child tax credit allowance), which the wizard does not collect. The module says so in `assumptions`.

Certificate keys a caller may pass: `annualWithholdingAllowance` (dollars per year), `taxCreditAllowance` (dollars per year, 2027 worksheet only), `additionalWithholdingCents`, `exempt`.

## Mid-year changes in 2026

None found. The landing page lists a single 2026 worksheet, dated 10/21/25, and the 2026 Excel calculator is the "Nov 2025 Revision for 2026". The 4.40% rate on line 2c is the only rate prescribed for 2026 withholding in the documents read. I found no Department instruction that changes the withholding rate during 2026.

## Tests

`tests/states/CO.test.js`: 35 tests. Colorado prints no worked example and no wage-bracket tables, so the tests are line-by-line walk-throughs of the two official worksheets, with the line values in each title. Expected values were computed separately from the module with exact fractions. Coverage: all four filing statuses, low / middle / high wages, all eight pay frequencies, DR 0004 overrides (including zero), the exempt rule, every 2027 bracket and both sides of two 2027 bracket edges, and wizard-only default mapping for 2026 and 2027.

## Not verified / open questions

1. No official worked example exists, and the Department's Excel calculators could not be opened by the fetch tool. A person should run three cases through each official calculator (suggested: single biweekly $2,000; head of household monthly $5,000; a 2027 case with adjusted wages just above $100,000) and compare with the test file. This would also settle the 2027 bracket-edge reading (Column B = $25,001).
2. No NFC cross-check was possible for Colorado.
3. The 2027 form DR 0004 itself was not read. Its Line 3 (Tax Credit Allowance) and Line 4 (additional withholding) are implemented from the DR 1098 (11/17/26) lines 3a-3d that reference them.
4. Denver-area occupational privilege taxes and FAMLI premiums are out of scope here by assignment.

## 2027 status

Published. The Department of Revenue lists "Form DR 1098 for 2027" on the DR 1098 landing page, file `DR_1098_2027.pdf` in the site's `2026-11` folder, form date 11/17/26, with no draft marking. `2027.js` carries it, `effectiveFrom: "2027-01-01"`.

What changes for wages paid in 2027:

* The single 4.40% rate is replaced by six brackets: 3.7% up to $25,000, 4.2% to $100,000, 4.4% to $500,000, 7.4% to $750,000, 7.9% to $1,000,000 and 8.4% above. The same table applies to every filing status.
* Head of household gets its own no-DR-0004 allowance of $8,500. Single and married filing separately stay at $5,500, married filing jointly at $11,000.
* A Tax Credit Allowance line (2027 DR 0004 Line 3) is subtracted from annual tentative withholding.

Background:

* Web search results on 2026-11-29 listed two Department files in the site's `2026-10` folder, "2027 DR 1098 Draft A for Flat Tax" and "2027 DR 1098 Draft B for Graduated Tax", and a page titled "2027 DR1098 Drafts" (`https://tax.colorado.gov/2027-DR1098-Drafts`). That page address now returns the regular DR 1098 landing page. I did not open the draft files (rate limit).
* Colorado Newsline reported on 2026-11-05 that Amendment 87, a graduated income tax measure, was "on track to be narrowly approved" with about 90% of the vote counted. Per the article it removes the constitution's flat-tax requirement and adds a tiered structure to statute, with 7.4% on income above $500,000 rising to 8.4% above $1 million.
* Inference, not a quoted fact: the Department prepared a draft for each election outcome and finalized the graduated version on 11/17/26 after the measure passed.
* I could not read the Blue Book or the enacted text (rate limit), so the statutory brackets and their effective date are confirmed only through the Department's worksheet.

Reviewer action before 2027-01-01: reopen https://tax.colorado.gov/DR1098 and confirm the 2027 worksheet is still dated 11/17/26. A recount, a court challenge or legislation could lead the Department to reissue it.

Publication timing: the 2026 worksheet is dated 10/21/25 and the 2027 worksheet 11/17/26, so Colorado normally publishes the next year's worksheet in October or November.
