# Oregon (OR) state income tax withholding: certification notes

Status: DONE for wages paid in 2026. No 2027 pack (the department has not published 2027
formulas). Researched 2026-11-29. Every number in `services/tax-engine/states/OR/2026.js` was read
from a document fetched that day.

Scope: Oregon personal income tax withholding only. The statewide transit tax and Paid Leave
Oregon are handled elsewhere and are not in this module.

## Sources

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | Oregon Withholding Tax Formulas, effective January 1, 2026 (150-206-436) | Oregon Department of Revenue | Rev. 12-31-25 | https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-formulas_206-436_2026.pdf | The formula. p. 4 rounding. p. 5 computer formula and examples 1-4. p. 6 annual wages up to $50,000. p. 7 annual wages of $50,000 or higher and phase-out tables. p. 8 FAQ. |
| 2 | Oregon Withholding Tax Tables, effective January 1, 2026 (150-206-430) | Oregon Department of Revenue | Rev. 12-18-25 | https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-tables_206-430_2026.pdf | Cross-check of brackets, rates and deductions (weekly and monthly tables). |
| 3 | 2026 Form OR-W-4 Instructions (150-101-402-1) | Oregon Department of Revenue | Rev. 02-17-26 | https://www.oregon.gov/dor/forms/FormsPubs/form-or-W-4-instr_101-402-1_2026.pdf | Line 1 boxes, Worksheet A allowances, Worksheet B conversion, income limit for allowances, no-form rule. |
| 4 | Oregon Withholding Tax Formulas, effective January 1, 2025 (150-206-436) | Oregon Department of Revenue | Rev. 12-10-24 | https://www.oregon.gov/dor/forms/FormsPubs/withholding-tax-formulas_206-436_2025.pdf | Prior edition, to tell 2026 figures from text carried over from 2025. |
| 5 | Oregon State Income Tax Withholding, NFC-26-1778117419 | USDA National Finance Center | Published September 11, 2026, effective pay period 16, 2026 | https://help.nfc.usda.gov/bulletins/2026/1778117419.htm | Cross-check only. |

## Formula in plain steps (source 1, pp. 5-7)

1. Annual wages = wages for the pay period x pay periods a year. Annual federal tax withheld =
   federal income tax withheld for the pay period x pay periods a year (FICA is not included).
2. Decide the formula set: "Single with fewer than 3 allowances" [S], or "Single with 3 or more
   allowances, or married" [M]. Married means the "Married" box on the form. "Married, but
   withhold at the higher single rate" is single.
3. Federal tax subtraction limit:
   * annual wages under $50,000: $8,750;
   * annual wages of $50,000 or more: the PHASE OUT table. Single box (any number of allowances):
     $8,750 below $125,000 of wages, then $7,000, $5,250, $3,500, $1,750 in $5,000 steps, and $0
     from $145,000. Married box: $8,750 below $250,000, then $7,000, $5,250, $3,500, $1,750 in
     $10,000 steps, and $0 from $290,000.
4. BASE = annual wages - min(annual federal tax withheld, limit) - standard deduction
   ($2,910 [S], $5,820 [M]).
5. Annual wages of $50,000 or more only: "If single and wages are greater than $100,000 then
   allowances = 0." "If married and wages are greater than $200,000 then allowances = 0."
6. WH from the printed line for the BASE:

   | Annual wages | [S] single, fewer than 3 allowances | [M] married, or single with 3 or more |
   |---|---|---|
   | up to $50,000 | BASE 0-4,550: 263 + BASE x 0.0475 | BASE 0-9,100: 263 + BASE x 0.0475 |
   | | 4,550-11,400: 479 + (BASE - 4,550) x 0.0675 | 9,100-22,800: 695 + (BASE - 9,100) x 0.0675 |
   | | 11,400-50,000: 941 + (BASE - 11,400) x 0.0875 | 22,800-50,000: 1,620 + (BASE - 22,800) x 0.0875 |
   | $50,000 or higher | 38,340-125,000: 678 + (BASE - 11,400) x 0.0875 | 35,430-250,000: 1,357 + (BASE - 22,800) x 0.0875 |
   | | 125,000 and over: 10,618 + (BASE - 125,000) x 0.099 | 250,000 and over: 21,237 + (BASE - 250,000) x 0.099 |

   then subtract 263 x allowances. A negative result is zero (FAQ 10).
7. Divide by the pay periods: monthly 12, twice a month 24, every two weeks 26, weekly 52,
   daily 260. The module divides by 4, 2 and 1 for quarterly, semiannual and annual payrolls.
8. Round to the nearest whole dollar (see Rounding) and add Form OR-W-4 line 3.

No intermediate rounding is applied. Example 1's step table shows its intermediate lines in whole
dollars (0.0875 x 9,690 = 847.875 shown as $848). Every printed example result is the same with or
without that display rounding.

### Rounding

p. 4: "When employers use the percentage method, the tax for the pay period may be rounded to the
nearest dollar, but it's not required." The publication's example 2 and the wage-bracket tables are
in whole dollars, so the pack sets `roundToWholeDollar: true`. Setting it to `false` gives cents.
Both are permitted by the department. Reviewer decision point.

### BASE below zero

The printed rows start at a BASE of 0. For wages below the standard deduction the module withholds
nothing. This matters only for an employee who claims 0 allowances: read literally, the first row
would otherwise produce the $263 constant on a BASE of zero or less. The publication does not
address it.

### Federal income tax withheld

The formula subtracts the federal income tax actually withheld. The engine must pass
`federalWithholdingCents` for the pay period. When it is zero or missing the module subtracts
nothing and says so in `assumptions`.

## Things in the official documents that do not agree with each other

### 1. Text carried over from the 2025 edition

Comparing the 2026 edition with the 2025 edition (source 4) shows which figures are stale:

| Place in the 2026 edition | Printed | 2025 edition | Operative 2026 figure and where |
|---|---|---|---|
| p. 5 "The federal tax adjustment in the formula can't be more than ... per year in 2025" | $8,500 | $8,500 | $8,750: formula lines p. 6, phase-out tables p. 7, FAQ 11 |
| FAQ 3 | $8,500 | not checked | $8,750 as above |
| Example 1, sentence before the table | BASE $21,165, result $1,798 | $21,165 and $1,798 | step table: BASE $21,090, $1,789 |
| Example 1, step 9 | "$256 x 0" | "$256 x 0" | credit is $263 (formula lines). No effect with 0 allowances |
| Example 3 | "may only subtract $5,100" | $5,100 | $5,250 (phase-out table p. 7, wages of $130,000 to under $135,000) |
| Tables publication (source 2), page-2 note | "increased federal tax subtraction to $8,500" | not checked | $8,750 |

The 2026 formula lines are internally consistent with $8,750, $2,910 / $5,820 and $263: the printed
lower ends of the high-wage BASE ranges are 38,340 = 50,000 - 8,750 - 2,910 and 35,430 = 50,000 -
8,750 - 5,820, each phase-out step is one fifth of 8,750, and 479, 941, 695, 1,620, 10,618 and
21,237 follow from the brackets and rates. The NFC bulletin (source 5) lists the same change:
standard deduction $2,835 to $2,910 and $5,670 to $5,820, credit $256 to $263, federal maximum
$8,500 to $8,750. The tests assert the operative figures and say so where an example's prose
differs.

### 2. The wage-bracket tables are lower than the formulas by one $263 credit under $50,000

The formulas for annual wages up to $50,000 start with a constant equal to one allowance credit
(263, 479 = 263 + 216, 941 = 263 + 678). The formulas for $50,000 or higher do not (678, 1,357).
The 2025 edition has the same structure with $256, so this is deliberate, not a 2026 misprint, and
the NFC bulletin prints it too.

The department's wage-bracket tables (source 2) do not contain that constant. Every table cell
checked equals the formula result for one more allowance than the column heading. Examples, all at
the midpoint of the wage bracket:

| Table row | Column | Table | Formula, same allowances | Formula, one more allowance |
|---|---|---|---|---|
| Monthly $300-$400 | single, 0 | $5 | $27 | $5 |
| Monthly $500-$600 | single, 0 | $15 | $37 | $15 |
| Monthly $500-$600 | married, 0 | $3 | $25 | $3 |
| Weekly $120-$140 | single, 0 | $4 | $9 | $4 |
| Weekly $120-$140 | married, 0 | $1 | $6 | $1 |

Rows that include federal withholding were spot-checked too (monthly $1,000-$1,100, $2,000-$2,100
and $4,000-$4,100, weekly $300-$320). They fit the same pattern when the federal amount is
estimated, but that estimate is not from a fetched document, so those rows are not in the tests.

Consequences:

* The module implements the formulas publication, as the assignment directs. It is the method the
  department prescribes for computer payroll ("To figure Oregon withholding amounts, you may use
  the formulas shown below. If you use your own formula, it must be approved by the Oregon
  Department of Revenue before use."), and the tables may be used only when the employee claims
  the same number of allowances for federal and state purposes.
* For an employee under $50,000 a year, the formula withholds $263 a year more than the
  wage-bracket table for the same number of allowances (about $10 per biweekly check).
* At exactly $50,000 of annual wages the formula result steps down by $263 a year. That is in the
  printed formulas. A test pins it.
* `tests/states/OR.test.js` uses ten table cells as a cross-check of the standard deductions,
  brackets and rates by calling the formula with one more allowance.

Reviewer decision point: this is the largest judgment call in the three states. The formula
publication is followed literally. If the business prefers the wage-bracket result, the change is
confined to the three `base` constants per schedule in `lowWageFormulas`.

### 3. NFC treats high-wage allowances differently

The NFC bulletin reduces allowances by 1 (single, wages over $100,000) or by up to 2 (married,
wages over $200,000). The department's formula sets them to 0, and example 4 says the employer
"would also not allow any allowances". The module follows the department.

## Default certificate mapping (wizard facts only)

Form OR-W-4 (source 3):

| Wizard filing status | Line 1 box | Line 2 allowances (Worksheet A) |
|---|---|---|
| single | Single | 1 + dependents |
| marriedSeparate | Single | 1 + dependents |
| headOfHousehold | Single | 1 + dependents |
| marriedJoint | Married | 2 + dependents |

* Line 1: the instructions send single, married filing separately and head of household filers
  to "Single", and married filing jointly or qualifying surviving spouse filers to "Married".
* Worksheet A: A1 one for the employee, A2 one for the spouse if married filing jointly, A3 the
  number of dependents. Line A5 (enter 0 above the income limit of $100,000 / $200,000 a year) is
  the same rule the formula applies in step 5, so the module passes the Worksheet A total and
  lets the formula zero it. The worksheet states the limit as $8,300 / $16,600 a month, which is
  $99,600 / $199,200 a year, so an employee paid between $99,600 and $100,000 (or $199,200 and
  $200,000) who followed the worksheet to the letter would have entered 0. The default does not
  model that $400 / $800 window.
* A single filer with two or more dependents has 3 or more allowances and so moves to the [M]
  formulas with the single phase-out. The Oregon formula has no head-of-household schedule of
  its own. This is the only way the number of dependents changes the schedule.
* Age 65 / blind: Worksheet A has no allowance for it. Worksheet B tells an employee who does not
  itemize to enter the additional standard deduction ($1,000 per taxpayer if married or a
  qualifying surviving spouse, $1,200 for everyone else) and line B4 divides by $3,200, rounded
  to the nearest whole number. The default applies exactly that: one exemption adds nothing
  (0.375 or 0.3125 rounds to 0), two add one allowance. Married filing separately uses $1,000.
  Reviewer decision point: remove `worksheetB` from the pack to ignore the count.
* No additional withholding (line 3), not exempt (line 4).

Certificate keys accepted: `stateFilingStatus` ("single", "married",
"marriedWithholdAtSingleRate"), `allowances`, `additionalWithholdingCents`, `exempt`,
`noWithholdingStatement` (true = no Form OR-W-4 or earlier statement on file: 8 percent of wages,
to the cent).

## Mid-year changes in 2026

None found. The department's 2026 file is still Rev. 12-31-25. The NFC bulletin dated September
11, 2026 is NFC adopting the January 2026 figures late (its "previous bulletin" is the 2025 one),
not a new Oregon revision. One pack, effective 2026-01-01.

## Verification

`tests/states/OR.test.js`, 28 tests:

* examples 1 and 2 of the publication (annual $1,789; monthly $149, twice a month $75, every two
  weeks $69, weekly $34, daily $7), exact;
* examples 3 and 4 (federal subtraction limit, allowances set to 0);
* each printed formula line on pp. 6-7, both formula sets, both wage ranges, at bracket edges;
* all twelve phase-out steps, the $100,000 / $200,000 allowance limits, the $50,000 step;
* negative result and BASE below zero, the 8 percent no-statement rule, line 3, exemption;
* ten wage-bracket table cells as the cross-check described above;
* seven wizard-only tests pinning the default mapping, including Worksheet B.

Expected values were also computed by a separate plain-arithmetic script before the tests were
written. `node --test tests/states/OR.test.js` and `node scripts/check-state-module.js OR` both
pass.

## Not verified / open questions

1. Formulas versus wage-bracket tables for wages under $50,000 (section 2 above).
2. Whole-dollar rounding is a choice the department permits, not a requirement.
3. BASE below zero with 0 allowances (above).
4. The federal subtraction limit for 2026 was confirmed inside the formulas publication and by the
   NFC bulletin. A separate Oregon source for the indexed $8,750 (for example the 2026
   estimated-tax instructions) was not fetched.
5. The documents were read through a text-extraction tool, not by eye. The formula lines were
   read twice and agree with the NFC bulletin constant for constant. The examples were
   transcribed with an instruction not to correct apparent errors.
6. The department's online withholding calculator was not consulted.

## 2027 status

* **2027 formulas: not published as of 2026-11-29.** The 2027 file name in the department's
  pattern (`withholding-tax-formulas_206-436_2027.pdf`) returns an error. The 2026 edition is
  Rev. 12-31-25 (tables Rev. 12-18-25) and the 2025 edition is Rev. 12-10-24, so the department
  publishes in December for January 1.
* **What changes each year:** the standard deduction, the allowance credit, the bracket edges and
  the federal tax subtraction limit are indexed. From 2025 to 2026 they moved from $2,835 /
  $5,670, $256, 4,400 / 11,100 / 8,800 / 22,200 and $8,500 to $2,910 / $5,820, $263, 4,550 /
  11,400 / 9,100 / 22,800 and $8,750 (sources 1, 4). The rates (4.75%, 6.75%, 8.75%, 9.9%), the
  $50,000 split, the $125,000 / $250,000 edges and the $100,000 / $200,000 allowance limits were
  unchanged.
* **Enacted rate or threshold changes for 2027:** none found in the documents fetched. A search of
  Oregon session laws could not be completed in this session, so this is not confirmed.
* **No `OR/2027.js` was written.** The indexed 2027 amounts are not published. When the 2027
  edition appears, copy `2026.js` to `2027.js` and replace the numbers from its pp. 6-7. Check
  example 1's step table rather than its prose, because the 2026 edition's prose still carries
  2025 figures. `formula.js` needs no change.
