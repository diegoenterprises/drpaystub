# South Carolina (SC) - state income tax withholding

Certified 2026-11-29. Status: **DONE** for wages paid in 2026 and in 2027 (the 2027 formula and tables are officially
published).

Files: `services/tax-engine/states/SC/formula.js`, `2026.js`, `2027.js`, `tests/states/SC.test.js`.

## Sources (all fetched on 2026-11-29)

| # | Document | Revision | URL | Used for |
|---|----------|----------|-----|----------|
| 1 | Formula for Computing South Carolina 2026 Withholding Tax, Form WH-1603F | Rev. 11/4/25 | https://dor.sc.gov/sites/dor/files/forms/WH1603F_2026.pdf | 2026 steps I-IV, constants, worked examples (1 page) |
| 2 | Withholding Tax Tables 2026, Form WH-1603 | Rev. 10/30/25 | https://dor.sc.gov/sites/dor/files/forms/WH1603_2026.pdf | 2026 daily, weekly, bi-weekly, semi-monthly, monthly tables, allowances 0-10 |
| 3 | SC W-4 (2026), South Carolina Employee's Withholding Allowance Certificate | Rev. 12/5/25 | https://www.dor.sc.gov/sites/dor/files/forms/SCW4_2026.pdf | Certificate lines and Personal Allowances Worksheet |
| 4 | South Carolina Withholding tables updated for 2026 | News release, November 6, 2025 | https://www.dor.sc.gov/news/south-carolina-withholding-tables-updated-2026 | Use from January 1, 2026 |
| 5 | Formula for Computing South Carolina 2027 Withholding Tax, Form WH-1603F | Rev. 10/28/26 | https://dor.sc.gov/sites/dor/files/forms/WH1603F_2027.pdf | 2027 steps, constants, worked examples (1 page) |
| 6 | Withholding Tax Tables 2027, Form WH-1603 | Rev. 11/19/26 | https://dor.sc.gov/sites/dor/files/forms/WH1603_2027.pdf | 2027 tables |
| 7 | SC W-4 (2027) | Rev. 11/3/26 | https://dor.sc.gov/sites/dor/files/forms/SCW4_2027.pdf | 2027 certificate and worksheet |
| 8 | South Carolina Withholding Tables updated for 2027 | News release, November 17, 2026 | https://dor.sc.gov/news/south-carolina-withholding-tables-updated-2027 | Use from January 1, 2027; reflects Act 110 |
| 9 | SC Information Letter #26-20, Individual Income Tax Reform | August 31, 2026 | https://dor.sc.gov/sites/dor/files/policies/IL26-20.pdf | Act 110 of 2026 background |
| 10 | SC Information Letter #26-23, Tax Legislative Update for 2026 | October 1, 2026 | https://dor.sc.gov/sites/dor/files/policies/IL26-23.pdf | Act 110 (H.4216) sections, withholding table mandate |
| 11 | SCDOR withholding page and withholding forms page | pages as of 2026-11-29 | https://dor.sc.gov/withholding , https://dor.sc.gov/index%2ephp/withholding/withholding-forms | One 2026 and one 2027 edition of each document listed |
| 12 | SCDOR software developer updates | page as of 2026-11-29 | https://dor.sc.gov/find-a-form/software-developers/software-developer-updates | SC W-4, WH1603, WH1603F posted 11-17-26; dated entries June-September 2026 do not mention withholding |
| 13 | USDA NFC bulletin NFC-26-1773173131, South Carolina State Income Tax Withholding | Published March 10, 2026; effective Pay Period 03, 2026 | https://help.nfc.usda.gov/bulletins/2026/1773173131.htm | Cross-check of the 2026 formula |

## Official numbers

| Item | 2026 (WH-1603F Rev. 11/4/25) | 2027 (WH-1603F Rev. 10/28/26) |
|------|------------------------------|-------------------------------|
| Personal allowance, per allowance, yearly | $5,000 ($0 if zero allowances claimed) | $2,250 ($0 if zero allowances claimed) |
| 10% deduction | "standard deduction": 10% of annual gross wages, maximum $7,500, only with one or more allowances | "SCIAD": 10% of annual gross wages, maximum $3,750, only with one or more allowances |
| Rate schedule on annual taxable income | under $3,640: 0%; $3,640 to under $18,230: 3%; $18,230 and over: 6% | under $19,000: 1.99%; $19,000 and over: 5.21% |
| Subtraction Method constants | 3% bracket: less $109.20; 6% bracket: less $656.10 | 5.21% bracket: less $611.80 |
| Addition Method constants | 6% bracket: excess over $18,230 x 6% plus $437.70 | excess over $19,000 x 5.21% plus $378.10 |
| Per-period amount per allowance (row A) | monthly $416.67, semimonthly $208.33, bi-weekly $192.31, weekly $96.15 | monthly $187.50, semimonthly $93.75, bi-weekly $86.54, weekly $43.27 |
| Per-period maximum 10% deduction (row C) | monthly $625.00, semimonthly $312.50, bi-weekly $288.46, weekly $144.23 | monthly $312.50, semimonthly $156.25, bi-weekly $144.23, weekly $72.12 |

The NFC bulletin (source 13) gives the same 2026 numbers: $5,000 per exemption (up from $4,860), standard deduction
the lesser of 10% of annual wages or $7,500 (up from $7,300), and "$437.70 plus 6.0% of the excess over $18,230".

Internal consistency: 3% x ($18,230 - $3,640) = $437.70; 6% x $18,230 - $656.10 = $437.70; 1.99% x $19,000 =
$378.10; 5.21% x $19,000 - $611.80 = $378.10.

## The formula in plain steps (same for both years)

1. Annualize: wages for the pay period x pay periods per year (the sheet's example multiplies a weekly salary by 52).
2. Taxable income = annual gross wages, less the personal allowance (allowances x yearly amount; $0 with zero
   allowances), less the 10% deduction (lesser of 10% of annual gross wages and the maximum; $0 with zero allowances).
3. Annual withholding tax from the rate schedule (Subtraction or Addition Method, identical results; the module uses
   the Addition Method through `taxFromExcessTable`).
4. Divide by the pay periods per year.

One schedule serves every marital status. The SC W-4 line 3 boxes (Single / Married / Married, but withhold at higher
Single rate) do not enter the formula; only line 5 (allowances), line 6 (additional amount) and line 7 (exempt) do.

Rounding: WH-1603F states no rule. Its examples show cents: 2026, "$549.90 / 52 = $10.58" (exactly 10.575, so half
up); 2027, "$1,550.35 / 52 = $29.81". The module rounds the per-period amount to the nearest cent, half up, and does
not round intermediate values.

Worked examples on the sheets:

* 2026: $750 weekly, 3 allowances. $39,000 - $15,000 - $3,900 = $20,100; x 6% - $656.10 = $549.90 (Addition:
  $1,870 x 6% + $437.70 = $549.90); $10.58 a week.
* 2027: $1,000 weekly, 3 allowances. $52,000 - $6,750 - $3,750 = $41,500; x 5.21% - $611.80 = $1,550.35 (Addition:
  $22,500 x 5.21% + $378.10); $29.81 a week.

## How the printed tables relate to the formula

Every WH-1603 cell checked equals the formula at the midpoint of the wage bracket, **rounded up to the next whole
dollar**. Examples: the 2026 example above ($10.575) is 11 in the weekly 740-760 row; the 2026 daily 360-364 row
prints 15 for an exact 14.004. The daily tables use 260 pay periods. Each table ends with "Amount shown on line
above plus 6.0% of excess over $..." (2026) or "plus 5.21% of excess over $..." (2027); table tops: daily $364,
weekly $1,220, bi-weekly $2,780, semi-monthly $2,220, monthly $3,300.

An employer using the tables therefore withholds a whole-dollar amount up to $1 more than the formula amount. The
module returns the formula amount (cents), which is the method the sheet itself demonstrates.

## Default certificate mapping

SC W-4 Personal Allowances Worksheet (identical in the 2026 and 2027 forms):

| Line | Rule | Default |
|------|------|---------|
| A | Enter 1 for yourself | 1 |
| B | Enter 1 if you will file as married filing jointly | 1 for `marriedJoint` |
| C | Enter 1 if you will file as head of household | 1 for `headOfHousehold` |
| D | Enter 1 if single or married filing separately with only one job; or married filing jointly with only one job and the spouse doesn't work; or second-job / spouse wages are $1,500 or less | **not claimed** |
| E | Number of dependents claimed on the federal return | wizard `dependents` |
| F | Number of line E dependents under age 6 at year end | **not claimed** (age unknown) |
| G | Total, entered on SC W-4 line 5 | sum of the defaults |

Resulting defaults: single 1, married filing separately 1, married filing jointly 2, head of household 2, each plus
the number of dependents. This follows the contract's default policy literally (one for self, one for a spouse, one
per dependent, the state's head-of-household treatment).

Reviewer decision needed: under the contract's own one-job assumption, worksheet line D would add one more allowance
for every filing status (single 2, joint 3, head of household 3). The default does not claim it, so a default stub
withholds more than a stub for an employee who completed the worksheet in full. In 2026 one allowance is worth up to
$300 of annual withholding (6% x $5,000); in 2027 up to $117.23 (5.21% x $2,250). Pass `certificate.allowances` to
use an employee's actual line 5 figure.

The SC W-4 has no allowance for age 65 or blindness (only an estimate line in the optional adjustments worksheet), so
`age65OrBlindCount` is not used.

Certificate keys accepted by `compute`: `allowances` (line 5), `additionalWithholdingCents` (line 6), `exempt`
(line 7).

## Verification performed

* Both WH-1603F worked examples (2026 and 2027), every intermediate line.
* Subtraction Method constants against the Addition Method schedule for both years.
* 2026 tables: 14 rows x 4 allowance columns = 56 cells (daily, weekly, bi-weekly, semi-monthly, monthly).
* 2027 tables: 18 rows x 4 or 5 allowance columns = 85 cells.
* 47 tests in `tests/states/SC.test.js`; `node --test tests/states/SC.test.js` and
  `node scripts/check-state-module.js SC` pass.

## Mid-year changes in 2026

None to withholding. Act 110 of 2026 (H.4216) replaced the three income tax brackets with two (1.99% up to $29,999
of taxable income; 5.21% above, less $966) and created the South Carolina Income Adjusted Deduction for "income tax
years beginning after December 31, 2025" (source 9). It also told the Department to "adjust the income tax
withholding tables to reflect the income tax changes" (sources 9 and 10). On 2026-11-29 the Department's site still
lists a single 2026 formula (Rev. 11/4/25) and a single 2026 table set (Rev. 10/30/25); the dated entries on the
software developer updates page (June 17 to September 3, 2026) do not mention withholding, and SC W-4, WH1603 and
WH1603F appear there only with a post date of 11-17-26; the adjusted method is the 2027 edition.
Wages paid in 2026 therefore use the 0% / 3% / 6% formula all year, even though the 2026 return is computed under
the new law.

Unresolved detail, no effect on the numbers: source 9 says the Governor signed Act 110 on March 30, 2026; source 10,
as read, gives the withholding section an effective date of May 30, 2026.

## 2027 status

* **Published.** WH-1603F (Rev. 10/28/26), WH-1603 (Rev. 11/19/26) and SC W-4 (Rev. 11/3/26) for 2027 are on the
  Department's site. The November 17, 2026 release says employers and payroll providers "should begin using both the
  2027 Withholding Tables and the 2027 SC W-4" on January 1, 2027, and that the tables reflect "Act 110 of the 2026
  legislative session, which condensed South Carolina's Income Tax brackets to two, with modified tax rates."
* **Changes from 2026:** allowance $5,000 to $2,250; 10% deduction cap $7,500 to $3,750 and renamed SCIAD; rates
  0% / 3% / 6% to 1.99% / 5.21% with a single threshold of $19,000; the zero-rate band is gone.
* **Later rate cuts.** Source 10: "Beginning with the 2027 tax year, the top marginal income tax rate of 5.21% will
  be decreased" if projected revenue growth reaches at least 5%, until it reaches 1.99%. The 2027 withholding formula
  uses 5.21%; a statutory rate cut for a later year would arrive in that year's tables.
* **Usual timing.** New tables are released in November (November 6, 2025 for 2026; November 17, 2026 for 2027).

## Not verified

* The Act itself (https://www.scstatehouse.gov/sess126_2025-2026/bills/4216, linked from source 8) was not read; the
  withholding numbers come from the Department's formula, not from the Act.
* The introductory pages of WH-1603, if any, were not in the text returned; no rounding instruction was found in
  either year's tables or formula sheet.
* The fetch tool returns model-read extracts, not the raw PDF. Each constant was read at least twice (formula sheet
  plus NFC bulletin for 2026; two separate reads for 2027) and is exercised by the table rows above.
