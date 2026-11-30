# Rhode Island (RI) - state income tax withholding, wages paid in 2026

Status: **DONE for 2026.** No 2027 pack: the Division of Taxation had not posted a 2027 booklet
as of 2026-11-29.

Files: `services/tax-engine/states/RI/formula.js`, `services/tax-engine/states/RI/2026.js`,
`tests/states/RI.test.js`.

## Sources (all fetched 2026-11-29)

| # | Document | Publisher | Revision | Used for |
|---|----------|-----------|----------|----------|
| 1 | [2026 Rhode Island Employer's Income Tax Withholding Tables](https://tax.ri.gov/sites/g/files/xkgbur541/files/2025-12/2026%20Withholding%20Tax%20Booklet.pdf) | RI Division of Taxation | "Updated as of 11/04/2025". Tables "FOR WAGES PAID ON OR AFTER January 1, 2026" | p. 9 percentage method (exemption amounts, phase-out amounts, steps, worked example). p. 10 Tables 1-8. pp. 11-18 wage-bracket tables. Every number in the rule pack. |
| 2 | Form RI W-4 (2026), Employee's Withholding Allowance Certificate | RI Division of Taxation | 2026 form | Lines 1A-1E, 2, 3. Read from a copy hosted by [Dartmouth College](https://www.dartmouth.edu/finance/documents/employee_services_tab_documents/rhodeislandw4.pdf). The [Division's forms page](https://tax.ri.gov/forms/business-tax-forms/withholding-tax-forms) lists "RI W-4 (2026)" but its link could not be retrieved. The copy states the 2026 phase-out figure ($290,800). |
| 3 | [Rhode Island State Income Tax Withholding, NFC-26-1772030778](https://help.nfc.usda.gov/bulletins/2026/1772030778.htm) | USDA National Finance Center | Published March 9, 2026 | Cross-check only: $1,000 exemption, $290,800 phase-out (was $283,250), annual brackets. |
| 4 | [Rhode Island State Income Tax Withholding, NFC-25-1740083023](https://help.nfc.usda.gov/bulletins/2025/1740083023.htm) | USDA National Finance Center | Published February 25, 2025 | 2025 figures, to show the yearly indexing. |
| 5 | [Withholding tax forms page](https://tax.ri.gov/forms/business-tax-forms/withholding-tax-forms) | RI Division of Taxation | Current page | Lists the 2026 booklet and RI W-4 (2026). Nothing for 2027. |

## Formula (booklet p. 9, "Withholding Tax Percentage Method")

1. Multiply the amount of one withholding exemption for the payroll period by the number of
   exemptions claimed on Form RI W-4.
2. Subtract that amount from the employee's wages.
3. Determine the amount to withhold from the rate table for the payroll period.

"HOWEVER, IF" the wages for the payroll period are more than the phase-out amount, the exemption
amount is $0.00.

| Payroll period | One exemption | Exemption is $0 when wages are more than | Table (p. 10) |
|----------------|---------------|-------------------------------------------|---------------|
| Weekly | $19.23 | $5,592.31 | 1 |
| Biweekly | $38.46 | $11,184.62 | 2 |
| Semimonthly | $41.67 | $12,116.67 | 3 |
| Monthly | $83.33 | $24,233.33 | 4 |
| Quarterly | $250.00 | $72,700.00 | 5 |
| Semiannual | $500.00 | $145,400.00 | 6 |
| Annual | $1,000.00 | $290,800.00 | 7 |
| Daily or miscellaneous | $3.85 | $1,118.46 | 8 |

Rate tables ("FOR ALL FILING STATUS TYPES"): 3.75% up to the first bound, then the first base plus
4.75% of the excess, then the second base plus 5.99% of the excess over the second bound.

| Payroll period | First bound | Base | Second bound | Base |
|----------------|-------------|------|--------------|------|
| Weekly | $1,578 | $59.18 | $3,586 | $154.56 |
| Biweekly | $3,156 | $118.35 | $7,171 | $309.06 |
| Semimonthly | $3,419 | $128.21 | $7,769 | $334.84 |
| Monthly | $6,838 | $256.43 | $15,538 | $669.68 |
| Quarterly | $20,513 | $769.24 | $46,613 | $2,008.99 |
| Semiannual | $41,025 | $1,538.44 | $93,225 | $4,017.94 |
| Annual | $82,050 | $3,076.88 | $186,450 | $8,035.88 |
| Daily or miscellaneous | $315.58 | $11.83 | $717.12 | $30.90 |

The module applies the printed table for the pay period. It does not annualize. All eight contract
pay periods have a printed table. Bounds are "Over / But not over": an amount exactly on a bound
uses the lower row.

Rounding: the booklet has no rounding rule. Its tables and its example print dollars and cents. The
module rounds the tax to the nearest cent, half up.

Other facts read from the booklet: the supplemental withholding rate is 5.99% (not used, the
contract's period wages use the aggregate method). Employers must use Form RI W-4 and may not rely
on the federal Form W-4.

## Default certificate (wizard facts only)

Form RI W-4 (2026) line 1:

* 1A: 1 for the employee, if no one else can claim the employee as a dependent.
* 1B: 1 for the spouse, if the employee can claim the spouse as a dependent.
* 1C: number of dependents other than the employee or spouse.
* 1D: additional allowances.
* 1E: total. A total above 10 is entered as 10.
* Line 2 additional withholding per pay period. Line 3 EXEMPT or EXEMPT-MS.

| Wizard fact | Module default |
|-------------|----------------|
| `single` | 1 allowance |
| `marriedJoint` | 2 allowances (employee and spouse, one-earner household per the contract) |
| `marriedSeparate` | 1 allowance |
| `headOfHousehold` | 1 allowance. The form and the tables have no head of household treatment. |
| `dependents` | +1 allowance each (line 1C) |
| `age65OrBlindCount` | Ignored. The form has no allowance for age 65 or blindness. |
| Total | Limited to 10 (line 1E) |

Certificate keys: `allowances` (a value above 10 is limited to 10), `additionalWithholdingCents`,
`exempt`.

## Verification

19 tests in `tests/states/RI.test.js`.

* **Official worked example (booklet p. 9):** $2,195.00 weekly, 1 exemption. $2,195.00 - $19.23 =
  $2,175.77. $59.18 + 4.75% x $597.77 ($28.39) = **$87.57**. Reproduced exactly.
* **Wage-bracket tables (pp. 11-18):** 7 rows x 11 allowance columns = 77 printed amounts, all
  reproduced to the cent. Weekly $300-$310, $600-$610, $1,000-$1,010, $1,190-$1,200 (last row).
  Biweekly $1,000-$1,020, $2,000-$2,020. Monthly $2,720-$2,760. Each printed amount is the
  percentage-method tax at the row midpoint.
* **Internal consistency:** every per-period bound, exemption and phase-out amount equals the annual
  figure ($82,050, $186,450, $1,000, $290,800) divided by the pay periods and rounded as printed.
  Every base equals the bound times the rate, to the cent. A test checks all eight tables.
* **Second readings:** the Table 1-8 numbers were read twice from the booklet with identical
  results. The NFC bulletin gives the same annual table and the same $290,800.
* 3 tests work the higher brackets and the phase-out by hand. They are marked as hand computations.
  The wage-bracket tables stop at $1,200 weekly / $2,400 biweekly and semimonthly.

## Not verified / open points

1. **The booklet's text extracts out of order on p. 9.** The exemption and phase-out amounts are
   printed, but their pairing with payroll periods was confirmed by arithmetic (each equals the
   annual figure divided by the pay periods), not by reading the labels in order.
2. **Form RI W-4 source.** Read from a mirrored copy of the 2026 form, not from tax.ri.gov.
3. **No Form RI W-4 on file.** The booklet gives no default. NFC uses zero exemptions. The module
   has no special case. Pass `certificate.allowances: 0`.
4. **Daily table.** The booklet's Table 8 is "Daily or miscellaneous". Its amounts equal the annual
   figures divided by 260, the same count the contract uses.
5. Tie-breaking on exact half cents is not stated. The module rounds half up.

## Mid-year changes in 2026

None found. The booklet posted on the Division's forms page is the edition updated 11/04/2025.

## 2027 status

* **2027 withholding guidance: not published as of 2026-11-29.** The Division's
  [withholding tax forms page](https://tax.ri.gov/forms/business-tax-forms/withholding-tax-forms)
  lists only the 2026 booklet and RI W-4 (2026). Probes of the 2026 booklet's path with 2027 in it
  returned errors. No `2027.js` was written.
* **The 2027 numbers will change.** The brackets and the phase-out amount are adjusted every year.
  NFC bulletins show 2025: bounds $79,900 / $181,650, phase-out $283,250. 2026: bounds $82,050 /
  $186,450, phase-out $290,800. The 2027 values must come from the 2027 booklet.
* **Not checked: 2026 session legislation.** Whether the 2026 General Assembly enacted any rate or
  bracket change for tax year 2027 could not be checked. The Division's advisory and news pages
  returned old content, and the web search allowance for this run was used up. Unverified
  recollection, not a finding: a new top bracket for high earners was proposed in the 2026 session.
  Check the Division's 2026 "Summary of Legislative Changes" before 2027 wages are paid.
* **Publication timing.** The 2026 booklet is dated 11/04/2025 and sits under a `2025-12` path on
  tax.ri.gov. Expect the 2027 booklet in December 2026.
