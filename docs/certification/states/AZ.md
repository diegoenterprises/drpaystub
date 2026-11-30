# Arizona (AZ) state income tax withholding

Status: **DONE** for wages paid in 2026. No 2027 pack: Arizona has not published a 2027 Form A-4.
Researched 2026-11-29. Every number in the rule pack was read from an official publication fetched that day.

Files:

- `services/tax-engine/states/AZ/formula.js`
- `services/tax-engine/states/AZ/2026.js` (one pack, effective 2026-01-01)
- `tests/states/AZ.test.js` (13 tests)

## Sources

| # | Title | Publisher | Revision | URL | Used for |
|---|-------|-----------|----------|-----|----------|
| 1 | Arizona Form A-4, Employee's Arizona Withholding Election (2026) | Arizona Department of Revenue (ADOR) | ADOR 10121 (25), form year 2026, publish date 01/01/2026 | https://azdor.gov/sites/default/files/document/FORMS_WITHHOLDING_2026_A-4_f.pdf | Box 1 percentages, box 2 zero election, additional amount, default 2.0% |
| 2 | Employer's Instructions for the Arizona Form A-4 (2026) | ADOR | Form year 2026, publish date 01/01/2026 | https://azdor.gov/sites/default/files/document/FORMS_WITHHOLDING_2026_A-4i.pdf | Default 2.0% until a completed form is received. Zero election renewed each year by February 15 |
| 3 | Arizona Withholding Percentage Election (Form A-4 page) | ADOR | Web page listing form years 2026 and 2025 | https://azdor.gov/forms/withholding-forms/arizona-withholding-percentage-election | Which form years exist. No 2027 form listed |
| 4 | Withholding Tax | ADOR | Web page, no date | https://azdor.gov/business/withholding-tax | List of percentages. Default rate. Definition of gross taxable wages |
| 5 | Withholding Calculations | ADOR | Web page, "tax year 2023 and beyond" | https://azdor.gov/businesses-arizona/withholding-tax/withholding-calculator (canonical: https://azdor.gov/individuals/withholding-calculations) | 12-line worksheet with the only official worked example in dollars |
| 6 | A.R.S. 43-401, Withholding tax; rates; election by employee | Arizona State Legislature | Current statute text | https://www.azleg.gov/ars/43/00401.htm | Who sets the percentages. Deemed election when no form is completed |
| 7 | Withholding Forms (index) | ADOR | Web page, no date | https://azdor.gov/forms/withholding-forms | No 2027 form listed |
| 8 | Arizona State Income Tax Withholding, bulletin NFC-23-1686066172 (cross-check only) | USDA National Finance Center | Published 2023-06-06 | https://help.nfc.usda.gov/bulletins/2023/1686066172.htm | Same percentages and the 2.0% default |
| 9 | Arizona's 2026 Withholding Rates Unchanged From 2025 (secondary) | Bloomberg Tax | 2025-12-29 | https://news.bloomberglaw.com/payroll/arizonas-2026-withholding-rates-unchanged-from-2025 | Release date of the 2026 form |

## Formula

Arizona withholding is a percentage of gross taxable wages. The employee picks the percentage on Form A-4.

1. Gross taxable wages for the pay period. ADOR: "Gross taxable wages refers to the amount that meets the federal definition of wages contained in U.S. Code § 3401", generally box 1 of the federal Form W-2.
2. Multiply by the elected percentage.
3. Add any additional amount per paycheck the employee wrote on Form A-4 box 1.
4. Round to the cent, half up. Arizona prints no rounding rule.

Official percentages on the 2026 Form A-4, box 1: **0.5%, 1.0%, 1.5%, 2.0%, 2.5%, 3.0%, 3.5%**. Box 2 is a zero withholding election for an employee who expects no Arizona income tax liability for the year.

**Default when no Form A-4 is on file: 2.0%.**

- Statute, A.R.S. 43-401(A): the employer "shall deduct and retain from the compensation an amount prescribed by tables adopted by the department."
- Statute, A.R.S. 43-401(E): the election "shall be made within five days of employment", and "Any employee failing to complete an election form as prescribed shall be deemed to have elected the withholding percentage prescribed by the department."
- Form A-4 (source 1): if the employee does not return the form, "the department requires your employer to withhold 2.0% of your gross taxable wages."
- ADOR (source 4): "the employer must withhold Arizona income tax at the rate of 2.0% until the employee elects a different withholding rate."

So the statute leaves the number to the Department, and the Department's number is 2.0%. The wizard default uses it.

Filing status, dependents and age 65 / blindness play no part. Arizona has no allowances.

## Default certificate (wizard facts only)

| Wizard fact | Effect |
|-------------|--------|
| Any filing status | None |
| Dependents | None |
| Age 65 / blind count | None |

The wizard does not collect a Form A-4 election, so every wizard-only calculation withholds 2.0%, the rate the employer must use when no Form A-4 is on file. The module says so in `assumptions`.

Certificate keys accepted in `input.certificate`:

- `withholdingRate`: decimal fraction, one of the seven official values (0.005 to 0.035).
- `zeroWithholdingElection`: true for box 2. `withholdingRate: 0` is treated the same way.
- `additionalWithholdingCents`: extra amount per paycheck (box 1). Not applied under a zero election.
- `exempt`: true withholds nothing.

A `withholdingRate` that is not on the current form (for example the pre-2023 2.7%) is withheld at the 2.0% default, with a note in `assumptions`. That follows the statute's rule for an election form not completed "as prescribed".

## Tests

Arizona publishes no wage bracket tables and no worked examples for the percentages. The one official example in dollars is ADOR's Withholding Calculations worksheet: $52,000 a year over 26 paychecks is $2,000 a paycheck. Line 10 picks 2.5%. Line 11: "2.5% x $2,000 = $50.00". Line 12 adds $4.55 additional withholding for $54.55 a paycheck. Both lines are tests. The other assertions apply each official percentage to wages at weekly, biweekly, semimonthly, monthly, quarterly, annual and daily frequencies.

- `node --test tests/states/AZ.test.js`: 13 pass.
- `node scripts/check-state-module.js AZ`: OK.

## Not verified

- The web search budget for this session ran out before Arizona session laws could be searched. ADOR's pages show no rate or form change for 2026 or 2027, but 2026 legislation was not checked directly.
- ADOR's "Withholding Highlights" page was not read.
- The employer option not to withhold in December (A.R.S. 43-401(B), Form A1-E), reduced withholding for tax credits (Form A-4C), and the nonresident 60-day rule are not implemented. The default is an Arizona resident working in Arizona.
- The A.R.S. 43-1011 page on azleg.gov showed an older rate schedule (2.59% to 4.50%). ADOR states "For tax year 2023 and beyond, the tax rate for Arizona taxable income is 2.5%." The income tax rate is not an input to withholding, so this does not affect the module.

## Mid-year changes in 2026

None found. ADOR lists one 2026 Form A-4, published 01/01/2026. Bloomberg Tax reported on 2025-12-29 that the 2026 percentages are unchanged from 2025.

## 2027 status

- **Not published.** ADOR's Form A-4 page lists form years 2026 and 2025 only, and the withholding forms index lists no 2027 form (both read 2026-11-29).
- **Statute.** A.R.S. 43-401 does not fix the percentages. It refers to the amount "prescribed by tables adopted by the department". No statute therefore fixes the 2027 numbers, and no `2027.js` was written.
- **Enacted changes for 2027.** None found on ADOR's pages. Session laws were not searched (see Not verified).
- **Normal timing.** The 2026 form carries a publish date of 01/01/2026 and was reported released on 2025-12-29. By that pattern the 2027 Form A-4 would appear in late December 2026. That is an inference, not an ADOR statement.
- **Until then.** The 2026 pack is the latest official guidance. Re-read sources 1 to 4 before the first January 2027 pay date and add `2027.js` when the 2027 form is posted.
