# California (CA) state income tax withholding

Status: **DONE** for wages paid in 2026 and in 2027.
Researched 2026-11-29. Every number in the rule packs was read from an official publication fetched that day.

Files:

- `services/tax-engine/states/CA/formula.js`
- `services/tax-engine/states/CA/2026.js` (one pack, effective 2026-01-01)
- `services/tax-engine/states/CA/2027.js` (one pack, effective 2027-01-01)
- `tests/states/CA.test.js` (33 tests)

## Sources

| # | Title | Publisher | Revision | URL | Pages used |
|---|-------|-----------|----------|-----|------------|
| 1 | California Withholding Schedules for 2026 - Method B (Exact Calculation Method) | Employment Development Department (EDD) | 2026 edition "(INTERNET)", 10 pages, no revision date printed | https://edd.ca.gov/siteassets/files/pdf_pub_ctr/26methb.pdf | p. 1 (introduction), p. 2 (Steps 1-5, Examples A-B), p. 3 (Examples C-D), p. 4 (Examples E-F), p. 5 (Tables 1-2), p. 6 (Tables 3-4), pp. 7-10 (Tables 5-28) |
| 2 | California Employer's Guide (DE 44), 2026 | EDD | DE 44 Rev. 52 (4-26) | https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de44.pdf | Table of contents: California Withholding Schedules for 2026 p. 20, Method A p. 21, Method B p. 43. Withholding certificate section (before printed p. 19): with no certificate on file "you must use Single with Zero withholding allowance". Printed p. 18: supplemental wage flat rates |
| 3 | Employee's Withholding Allowance Certificate (DE 4) | EDD | DE 4 Rev. 56 (1-26) | https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de4.pdf | Filing status boxes, lines 1a-4, Worksheets A-C |
| 4 | California Withholding Schedules for 2026 - Method A (Wage Bracket Table Method) | EDD | 2026 edition "(INTERNET)", 23 pages | https://edd.ca.gov/siteassets/files/pdf_pub_ctr/26metha.pdf | Examples A and B, Tables 4 and 13 rows |
| 5 | Contribution Rates, Withholding Schedules, and Meals and Lodging Values | EDD | Web page, no date | https://edd.ca.gov/en/payroll_taxes/rates_and_withholding | Links to the 2026 and 2027 schedules |
| 6 | California Withholding Schedules for 2027 - Method B (Exact Calculation Method) | EDD | 2027 edition "(INTERNET)", 10 pages, no revision date printed | https://edd.ca.gov/siteassets/files/pdf_pub_ctr/27methb.pdf | Same layout as source 1 |
| 7 | California State Income Tax Withholding, bulletin NFC-26-1777466554 (cross-check only) | USDA National Finance Center | Published 2026-07-06 | https://help.nfc.usda.gov/bulletins/2026/1777466554.htm | Annual formula and the three annual tax rate tables |

The task named the DE 44. The DE 44 PDF is 132 pages and the fetch tool returned only its first 26 pages, which stop before the schedules. The numbers were therefore read from EDD's standalone publication of the same schedules (source 1), which EDD links from its Rates and Withholding page as the 2026 PIT withholding schedules. The DE 44 table of contents confirms where the same schedules sit in the guide.

## Formula (Method B, exact calculation)

EDD describes Method B as "applying a given percentage to the wages (after deductions) which fall within a taxable income class", "adding to this product the accumulated tax for all lower tax brackets", "and then subtracting a tax credit based upon the number of allowances claimed" (source 1, p. 2).

Steps as printed (source 1, p. 2):

1. "Determine if the employee's gross wages are less than, or equal to, the amount shown in Table 1 - Low Income Exemption Table. If so, no income tax is required to be withheld."
2. "If the employee claims any additional withholding allowances for estimated deductions on a DE 4 form, subtract the amount shown in Table 2 - Estimated Deduction Table from the gross wages."
3. "Subtract the standard deduction amount shown in Table 3 - Standard Deduction Table to arrive at the employee's taxable income."
4. "Use Tables 5-28 - Tax Rate Table for the payroll period and marital status to find the applicable line on which the taxable income is located. Perform the indicated calculations to arrive at the computed tax liability."
5. "Subtract the tax credit shown in Table 4 - Exemption Allowance Table from the computed tax liability to arrive at the amount of tax to be withheld." Footnote: additional allowances for estimated deductions "must not be used in the determination of tax credits to be subtracted."

How the module applies them:

- **Tables 1 and 3 column.** Single, dual income married, and married with multiple employers use the first column. Married uses the "'0' or '1'" column or the "'2' or more" column by the number of **regular** allowances. Head of household uses the last column. The NFC bulletin states the same rule ("Number of regular allowances claimed on DE-4").
- **Table 2.** $1,000 a year for each additional allowance, printed per payroll period for 1 to 10. Above 10: "multiply the amount shown for one Additional Allowance by the number claimed."
- **Tables 5-28.** A row applies when taxable income is over its lower bound and not over its upper bound. Tax = rate x (taxable income - lower bound), rounded to the cent, plus the printed accumulated amount.
- **Table 4.** Credit by regular allowances 0 to 10. Above 10: the amount for one allowance times the number of allowances. EDD's own example: married, 15 allowances, weekly = $48.60 (2026) and $50.10 (2027).
- **Result.** Tax less credit, not below zero, in dollars and cents.

Two calculation methods are in the module because EDD prints both:

- `payroll-period-tables` (default). Steps 1-5 on the tables printed for the payroll period. Examples A-D.
- `annualized`. "Employers may determine the amount of income tax to be withheld for an annual payroll period and prorate the tax back to the payroll period" (source 1, p. 4). Examples E and F. Step 1 is still tested on the payroll period wages, as Example E does.

The two methods differ by a few cents because the payroll period tables are the annual tables divided and rounded. Example E gives $4.13 annualized and $4.11 on the semi-monthly tables. A sweep of 56,832 wage, status and allowance combinations per year found a largest gap of 8 cents a pay period (daily tables, wages above $1 million a year). The default is set in the rule pack (`params.calculationMethod`).

### 2026 annual figures (source 1, pp. 5-7)

| Item | Single, dual income married, married 0-1 allowances | Married 2+ allowances, head of household |
|------|------|------|
| Low income exemption (Table 1) | $18,896 | $37,791 |
| Standard deduction (Table 3) | $5,706 | $11,412 |

- Estimated deduction (Table 2): $1,000 per additional allowance.
- Exemption allowance credit (Table 4): $168.30 per regular allowance.
- Rates in every table: 1.1%, 2.2%, 4.4%, 6.6%, 8.8%, 10.23%, 11.33%, 12.43%, 13.53%, 14.63%.
- Annual bracket tops, single (Table 5): $11,079, $26,264, $41,452, $57,542, $72,724, $371,479, $445,771, $742,953, $1,000,000.
- Annual bracket tops, married (Table 6): $22,158, $52,528, $82,904, $115,084, $145,448, $742,958, $891,542, $1,000,000, $1,485,906.
- Annual bracket tops, head of household (Table 7): $22,173, $52,530, $67,716, $83,805, $98,990, $505,208, $606,251, $1,000,000, $1,010,417.

The pack holds all eight payroll periods (weekly, biweekly, semi-monthly, monthly, quarterly, semi-annual, annual, daily/miscellaneous), Tables 1-4 and 5-28 in full. The daily/miscellaneous figures in Tables 1-4 equal the annual figures divided by 260, so that table set is used for 260 pay periods a year.

### Rounding

The publication gives no rounding sentence. Its examples carry dollars and cents and round each product to the cent (Example B: 2.2% x $271 = $5.96). The module does the same, half up.

## Default certificate (wizard facts only)

| Wizard status | DE 4 box | Tables | Regular allowances (line 1a) |
|---------------|----------|--------|------------------------------|
| single | Single or Married (with two or more incomes) | S | 1 + dependents + blindness |
| marriedJoint | Married (one income) | M | 2 (self and spouse) + dependents + blindness |
| marriedSeparate | Single or Married (with two or more incomes) | S | 1 + dependents + blindness |
| headOfHousehold | Head of Household | H | 1 + dependents + blindness |

Why:

- The DE 4 has three boxes. It has no married-filing-separately box. Its Worksheet B gives "single or married filing separately" the single standard deduction ($5,706), so married filing separately goes to the single schedule.
- Married filing jointly follows the contract default of one job in the household. DE 4 Worksheet A line (B) gives an allowance for the spouse "if not separately claimed by your spouse".
- DE 4 Worksheet A: (A) self, (B) spouse, (C) blindness - self, (D) blindness - spouse, (E) dependents.
- **Age 65 / blind count.** The DE 4 has allowances for blindness and none for age 65 or over. The wizard gives one combined count. The module counts it as blindness allowances and caps it at one (two for married filing jointly), which is the most the DE 4 allows. The assumption is written into `assumptions` whenever the count is above zero.
- No additional allowances for estimated deductions, no additional withholding, not exempt.

EDD's own fallback when an employee files no DE 4 is "Single with Zero withholding allowance" (source 2 and source 3). The wizard default is not that fallback. It is the contract's default policy of one allowance for the employee.

Certificate keys accepted in `input.certificate`: `stateFilingStatus` ("S", "M", "H"), `allowances` (line 1a), `estimatedDeductionAllowances` (line 1b), `additionalWithholdingCents` (line 2), `exempt` (lines 3-4).

## Checks that ran

- Tables 5-28 for 2026 were read from the PDF twice with different prompts. Both readings agree on all 240 rows.
- Tables 5-28 for 2027 were read twice. Both readings agree on all 240 rows.
- Chain check on all 48 tax rate tables: each accumulated amount equals the previous one plus rate x bracket width within half a cent. No failures.
- Tables 1-4 for both years: every payroll period figure equals the annual figure divided by the number of periods, rounded half up. No failures.
- The 2026 annual tables, low income exemption, standard deduction and $168.30 credit match NFC bulletin NFC-26-1777466554.
- The DE 4 Rev. 56 (1-26) prints the same $5,706 / $11,412 standard deductions, $168.30 credit and first and top brackets.
- All six Method B examples for 2026 (A-F) and all six for 2027 reproduce to the cent.
- `node --test tests/states/CA.test.js`: 33 pass. `node scripts/check-state-module.js CA`: OK.

## Not verified

- The schedule pages inside the DE 44 PDF itself were not read (fetch size limit). See the note under Sources.
- The Method A wage bracket tables are not used by the engine. A few rows were read once. Their figures could not be reproduced to the cent from the Method B parameters and that reading was not double-checked, so no Method A table row is used as an exact test value. The two Method A worked examples are tested within the width of their wage bracket ($840-$860 weekly, $3,160-$3,220 monthly).
- Supplemental wage flat rates (6.6% and 10.23%, DE 44 printed p. 18) are not implemented. The contract uses the aggregate method.
- Nonresident and out-of-state rules are not implemented. The default is a California resident working in California.

## Mid-year changes in 2026

None found. EDD lists one set of 2026 schedules. The DE 4 dated 1-26 carries the same figures as the schedules read on 2026-11-29. The DE 44 is marked Rev. 52 (4-26). The pages read give no reason for the April date and state no change to the schedules.

## 2027 status

- **Published.** EDD's Rates and Withholding page lists "2027 Withholding Schedules" Method A and Method B (https://edd.ca.gov/siteassets/files/pdf_pub_ctr/27metha.pdf, https://edd.ca.gov/siteassets/files/pdf_pub_ctr/27methb.pdf). The Method B document is titled "California Withholding Schedules for 2027". `2027.js` holds it in full.
- **2027 annual figures.** Low income exemption $19,528 / $39,056. Standard deduction $5,900 / $11,800. Exemption allowance credit $173.80. Estimated deduction $1,000 per additional allowance. Rates unchanged.
- **2027 examples.** A: $0. B: $1.33. C (monthly $5,500): $5.97. D: $1.02. E: $2.52. F: $3.93. All six reproduce.
- **Reviewer note.** In every 2027 head-of-household table the 13.53% bracket ends at the equivalent of $1,034,000 a year. Every other indexed 2027 threshold is the 2026 figure times about 1.034 (the fixed $1,000,000 threshold is unchanged), which would put this one near $1,044,771 (2026: $1,010,417). The pack carries the number EDD printed. It affects only head-of-household filers with taxable wages above $1,034,000 a year, by at most about $118 a year. Recheck if EDD reissues the 2027 schedules.
- **Enacted changes.** The 2027 schedules differ from 2026 only by indexed amounts. No rate change appears in them. Session laws were not searched.
- **Publication timing.** EDD had the 2027 schedules online by 2026-11-29. On that date the DE 44 and DE 4 at EDD's addresses were still the 2026 editions (DE 44 Rev. 52 (4-26), DE 4 Rev. 56 (1-26)).
