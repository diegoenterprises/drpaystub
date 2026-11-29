# Montana (MT) state income tax withholding: certification notes

Status: DONE for wages paid in 2026. No 2027 pack (the department has not published 2027 tables).
Researched 2026-11-29. Every number in `services/tax-engine/states/MT/2026.js` was read from a
document fetched that day.

## Sources

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | Montana Employer and Information Agent Guide with Montana Withholding Tax Tables - 2026 | Montana Department of Revenue | V4 November 2025, "For use beginning January 1, 2026" | https://revenuefiles.mt.gov/files/Forms/Montana_Employer_and_Information_Agent_Guide_with_Tax_Tables.pdf | p. 1 What's new. pp. 17-19 "Montana Withholding Tax Formula": the formula, the period tables for three filing groups, nine worked examples. Wage-bracket tables before p. 17 (cross-check). |
| 2 | Publication page for the guide | Montana Department of Revenue | "For use beginning January 1, 2026" | https://revenue.mt.gov/publications/montana-employer-and-information-agent-guide | Confirms the edition in force and that no other edition is listed. |
| 3 | Form MW-4, 2026 Montana Employee's Withholding and Exemption Certificate | Montana Department of Revenue | MW-4 V1 7/2025 | https://revenuefiles.mt.gov/files/Forms/Montana_Employee_Withholding_Allowance_and_Exemption_Certificate_Form_MW-4.pdf | Lines 1a, 1b, 1c, 2, 3, 4, 5 and their instructions. |
| 4 | "Updated Wage Withholding Tables and Form MW-4" news release | Montana Department of Revenue | December 8, 2025 | https://revenue.mt.gov/news/recent-news/2026-withholding-updates | HB 337 rate change, 4.7% bracket widths, removal of allowances. |
| 5 | Montana Code Annotated 15-30-2103, Rate of tax | Montana Legislature | MCA 2025: temporary version (terminates December 31, 2026) and version effective January 1, 2027. History: Sec. 1 and Sec. 2, Ch. 227, L. 2025 | https://mca.legmt.gov/bills/mca/title_0150/chapter_0300/part_0210/section_0030/0150-0300-0210-0030.html | Statutory 2026 and 2027 rates and brackets. |
| 6 | Montana State Income Tax Withholding, NFC-26-1767632355 | USDA National Finance Center | Published March 27, 2026, effective pay period 05, 2026 | https://help.nfc.usda.gov/bulletins/2026/1767632355.htm | Cross-check only: annual tables. |

## What changed for 2026

* House Bill 337 (2025 session, Ch. 227, L. 2025) lowered the top rate from 5.9% to 5.65% from
  January 1, 2026 and widened the 4.7% bracket to $47,500 (single, married filing separately),
  $71,250 (head of household) and $95,000 (married filing jointly) of taxable income (sources 4, 5).
* The withholding calculation "more closely resembles the federal method": no Montana allowances,
  personal or dependent exemptions. The tables use the federal standard deduction for the
  employee's filing status as a 0% bracket (source 4). The 2026 Form MW-4 has no allowance or
  dependent entries (source 3).

## Formula in plain steps

The guide prints one table per payroll period and filing group and the formula
`W = A + (B x (G - C))`, where G is the gross earnings for the payroll period and W the
withholding for the period (source 1, p. 17). "This formula will duplicate the results found in
the tables immediately preceding this section."

1. Pick the filing group from Form MW-4:
   * box 1a or line 2: Single, Married Filing Separately, or Married Filing Jointly with both
     spouses working ("Use these tables if the employee marks the box on line 1a or line 2");
   * box 1b: Married Filing Jointly or Qualifying Surviving Spouse;
   * box 1c: Head of Household.
2. Pick the table for the payroll period and find the row for the gross wages G.
3. W = A + B x (G - C).
4. Round to the nearest whole dollar (see Rounding).
5. Add any extra withholding from Form MW-4 line 3.

### Tables transcribed in the rule pack

Each table has three rows: 0.0% up to C1, "$0 plus 4.7%" over C1, "A plus 5.65%" over C2.

| Payroll period | Single / MFS (1a, 2): C1, C2, A | MFJ / QSS (1b): C1, C2, A | Head of household (1c): C1, C2, A |
|---|---|---|---|
| Annual | 16,100 / 63,600 / 2,233 | 32,200 / 127,200 / 4,465 | 24,150 / 95,400 / 3,349 |
| Monthly | 1,342 / 5,300 / 187 | 2,683 / 10,600 / 372 | 2,013 / 7,950 / 280 |
| Semi-monthly | 671 / 2,650 / 94 | 1,342 / 5,300 / 187 | 1,006 / 3,975 / 140 |
| Bi-weekly | 619 / 2,446 / 86 | 1,238 / 4,892 / 172 | 929 / 3,669 / 129 |
| Weekly | 310 / 1,223 / 43 | 619 / 2,446 / 86 | 464 / 1,835 / 65 |
| Daily | 62 / 245 / 9 | 124 / 489 / 18 | 93 / 367 / 13 |

The period tables are transcribed as printed, not derived from the annual table. The printed base
amounts are not the annual base divided by the number of periods (monthly single is $187, while
$2,233 / 12 = $186.08), so annualizing would not reproduce the department's figures.

The guide prints no quarterly or semiannual table. For those two frequencies `formula.js`
annualizes the wages, applies the annual table and divides by the number of periods (the same
approach the NFC bulletin uses for its biweekly payroll). The result says so in `assumptions`.

### Rounding

The guide is inconsistent, and the module follows the worked examples:

* p. 17: "Important: All amounts to be withheld must be rounded up to the nearest dollar."
* All nine worked examples on pp. 18-19 round to the nearest dollar, not up. Five of them would
  be $1 higher with a ceiling: 0.047 x 704 = 33.09 is printed as $33; 86 + 0.0565 x 504 = 114.48
  as $114; 0.047 x 369 = 17.34 as "$17 (rounded up to the nearest dollar)"; 129 + 0.0565 x 1,281 =
  201.38 as $201; 0.047 x 111 = 5.22 as $5.
* The wage-bracket tables in the same guide are computed at the top of each wage bracket and
  rounded up, so a table amount equals the formula amount or is $1 above it.
* The NFC bulletin repeats the department's phrase (step 6: "Divide the annual Montana tax
  withholding by the number of pay dates in the tax year and round up to the nearest dollar."),
  so it does not settle the question.

`formula.js` rounds the period amount half-up to the whole dollar. All nine examples reproduce
exactly. Reviewer decision point: if the department's sentence on p. 17 is to be read literally,
change `roundToDollar("half-up")` to `"up"` in `MT/formula.js`. Five of the nine official examples
would then fail.

## Default certificate mapping (wizard facts only)

| Wizard filing status | Form MW-4 | Table |
|---|---|---|
| single | box 1a | Single / MFS |
| marriedSeparate | box 1a | Single / MFS |
| marriedJoint | box 1b, line 2 not marked | MFJ / QSS |
| headOfHousehold | box 1c | Head of household |

* `marriedJoint` follows the contract default (one job in the household). Form MW-4 line 2 is for
  married couples who both work and earn similar incomes. When it is marked the single table is
  used. Pass `certificate: { stateFilingStatus: "marriedJoint", bothSpousesWorking: true }`.
* Dependents and the age-65/blind count do not change Montana withholding in 2026 (no allowances
  on Form MW-4). The result states this in `assumptions` when either is nonzero.
* No extra withholding (line 3), no exemption (line 5).

Certificate keys accepted: `stateFilingStatus` ("single", "marriedJoint", "headOfHousehold"),
`bothSpousesWorking` (line 2), `additionalWithholdingCents` (line 3), `exempt` (line 5).
Form MW-4 line 4 ("specified withholding", used for retirement distributions and other payments)
is not modelled.

## Mid-year changes in 2026

None found. The guide at the fixed URL is still V4 November 2025, the publication page lists it
as "For use beginning January 1, 2026" with no later edition, and the NFC bulletin of March 27,
2026 carries the same annual figures. One pack, effective 2026-01-01.

## Verification

`tests/states/MT.test.js`, 24 tests:

* the nine worked examples of the guide (pp. 18-19), exact;
* rows of the monthly, daily and annual formula tables for all three filing groups;
* quarterly and semiannual annualization;
* wage-bracket table rows (bi-weekly and monthly) checked as "formula amount or $1 above",
  and the two monthly rows above $10,600 that expose the $372 / $373 anomaly;
* Form MW-4 line 2, line 3 and line 5;
* five wizard-only tests pinning the default mapping.

`node --test tests/states/MT.test.js` and `node scripts/check-state-module.js MT` both pass.

## Not verified / open questions

1. Rounding (above): nearest dollar per the examples versus "rounded up" per the p. 17 sentence.
2. Monthly married-filing-jointly base amount. The formula table prints "$372 plus 5.65% of the
   net taxable earnings over $10,600" (read twice, the second time character by character). Every
   other base amount in the guide equals the 4.7% bracket tax rounded up, which would give $373
   here (0.047 x (10,600 - 2,683) = 372.10), and the last two monthly wage-bracket rows
   ($10,500-$10,750: $382; $10,750-$11,000: $396) are consistent with $373. The rule pack keeps
   the printed $372. Effect: $1 a month for married-filing-jointly employees paid monthly above
   $10,600. A test documents the anomaly.
3. The documents were read through a text-extraction tool, not by eye. Every transcribed table
   value was read at least twice and cross-checked by arithmetic (period thresholds equal the
   annual thresholds divided by the periods and rounded; the nine examples use the semi-monthly,
   bi-weekly and weekly values; the NFC bulletin repeats the annual values).
4. Administrative Rules of Montana 42.17.105, which the guide cites for the tables, was not
   fetched. It may state the rounding rule.

## 2027 status

* **2027 withholding tables: not published as of 2026-11-29.** The guide at the department's
  fixed URL is the 2026 edition (V4 November 2025) and the publication page lists no other
  edition (sources 1, 2). The 2026 edition was announced on December 8, 2025 (source 4), so the
  2027 edition is expected in late November or December 2026.
* **Enacted for 2027** (source 5, MCA 15-30-2103 "(Effective January 1, 2027)", Ch. 227,
  L. 2025 / HB 337): 4.7% on the first $65,000 of Montana taxable income (single and married
  filing separately), $97,500 (head of household) or $130,000 (married filing jointly and
  surviving spouse), and **5.4%** on the excess. The 2026 version of the section (4.7% up to
  $47,500 / $71,250 / $95,000, then 5.65%) terminates December 31, 2026.
* The guide's "What's new" confirms it: "Beginning in tax year 2027, the bill lowers the top
  marginal ordinary income tax rate and increases the income brackets even further", and the
  mineral royalty withholding rate, tied to the top marginal rate, "decreases in 2026 to 5.65%
  and in 2027 to 5.4%" (source 1, p. 1).
* The 2027 version of the statute also directs the department to adjust the bracket amounts for
  inflation each year. The fetched text did not show whether an adjusted amount applies to 2027.
* **No `MT/2027.js` was written.** The statute fixes the 2027 rates and the width of the 4.7%
  bracket, but the withholding tables also contain the federal standard deduction for the year
  (the 0% bracket) and whole-dollar thresholds and base amounts for each payroll period that only
  the department's guide prints. Building them now would be extrapolation. When the 2027 guide is
  published, copy `2026.js` to `2027.js`, replace the 18 table rows from pp. 17-19 and the
  `upperRate`, and add the guide's 2027 examples to the tests. `formula.js` needs no change.
