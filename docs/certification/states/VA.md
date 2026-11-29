# Virginia (VA) state income tax withholding: certification notes

Status: **DONE**. 2026 and 2027 rule packs are both built from official Virginia Tax publications.
Prepared 2026-11-29. All numbers were read from the documents below on that date.

## Sources

| # | Document | Publisher | Revision / effective wording | URL | Used for |
|---|----------|-----------|------------------------------|-----|----------|
| 1 | Income Tax Withholding Guide for Employers (Form 2614086), 22 pages | Virginia Department of Taxation (Virginia Tax) | Footer "2614086 Rev. 10/26". Formula headed "Effective for wages paid after July 1, 2025 (for Taxable Year 2025 and after filers)" | https://www.tax.virginia.gov/sites/default/files/vatax-pdf/employer-withholding-instructions.pdf | Formula (p. 21), worked example and Pay Period Conversion Table (p. 22), "no VA-4 filed" rule |
| 2 | Employer Withholding Tables (July 2025 - December 2026): "Withholding Tables for Wages Paid after July 1, 2025" | Virginia Tax | "Effective for wages paid after July 1, 2025 (for Taxable Year 2025 and after filers)" | https://www.tax.virginia.gov/sites/default/files/taxforms/withholding/any/employer-withholding-tables-july-2025-december-2026-any.pdf | Same formula, P table, Daily / Weekly / Bi-weekly / Semi-monthly / Monthly tables (test anchors for 2026) |
| 3 | Employer Withholding Tables (January 2027 and Later): "Withholding Table for Wages Paid January 1, 2027, to December 31, 2027" | Virginia Tax | "Effective for wages paid after January 1, 2027, but before January 1, 2028" | https://www.tax.virginia.gov/sites/default/files/taxforms/withholding/any/employer-withholding-tables-january-2027-and-later-any.pdf | 2027 formula, example, P table, tables (test anchors for 2027) |
| 4 | Form VA-4, Employee's Virginia Income Tax Withholding Exemption Certificate (Form 2601064) | Virginia Tax | Rev. 04/26 | https://www.tax.virginia.gov/sites/default/files/taxforms/withholding/any/va-4-any.pdf | Personal Exemption Worksheet, certificate lines 1(a), 1(b), 2, 3 |
| 5 | Forms search, withholding category (lists the three table editions and their periods) | Virginia Tax | Lists "July 2025 - December 2026", "January 2027 and Later", "June 2025 and earlier" | https://www.tax.virginia.gov/forms/search?category=6 | Which edition applies to which payment dates |
| 6 | Employer Withholding Tables (June 2025 and earlier) | Virginia Tax | "Effective for wages paid after April 1, 2024"; standard deduction $8,500 | https://www.tax.virginia.gov/sites/default/files/vatax-pdf/employer-withholding-tables.pdf | Superseded. Read only to confirm it is not the 2026 edition |

No USDA NFC bulletin for Virginia was listed on the NFC bulletin index on 2026-11-29 (the index showed 2026 bulletins only, none for Virginia), so the cross-check for Virginia is source 2 and source 3 (official tables) rather than NFC.

## Formula (as published)

Legend: G = gross pay for pay period, P = number of pay periods per year, A = annualized gross pay (G x P), E1 = personal and dependent exemptions, E2 = age 65 and over & blind exemptions, T = annualized taxable income, W = annualized tax to be withheld, W/H = tax to be withheld for pay period.

1. `(G)P - [standard deduction + (E1 x $930) + (E2 x $800)] = T`
   * 2026 (wages paid after July 1, 2025, through December 31, 2026): standard deduction **$8,750**.
   * 2027 (wages paid January 1 to December 31, 2027): standard deduction **$9,200**.
2. W from the rate schedule (same in both editions):

   | If T is | W is |
   |---------|------|
   | Not over $3,000 | 2% of T |
   | Over $3,000 but not over $5,000 | $60 + (3% of excess over $3,000) |
   | Over $5,000 but not over $17,000 | $120 + (5% of excess over $5,000) |
   | Over $17,000 | $720 + (5.75% of excess over $17,000) |
3. `W / P = W/H`

Pay Period Conversion Table (P): Annual 1, Semiannual 2, Quarterly 4, Monthly 12, Semi-monthly 24, Bi-weekly 26, Weekly 52, **Daily 300**.

Filing status: Virginia's withholding formula has none. The $8,750 (2026) / $9,200 (2027) single-filer standard deduction is used for every employee; the published example applies it to a married employee with five exemptions.

### How the module applies it

* `payPeriodsPerYear` is used as P, except the engine's daily frequency (260) is replaced by Virginia's P = 300 (`payPeriodConversion: { 260: 300 }`), both for annualizing and for dividing. The official Daily table confirms P = 300 to the cent.
* T below zero is treated as zero (nothing withheld).
* Rounding: the formula text has no rounding step. The official Daily and Weekly tables are printed to the cent and equal W / P with no intermediate rounding (48 values checked for 2026, 12 for 2027, all exact), so the module rounds once, the pay-period amount, to the nearest cent (half up).

## Official worked example and the one-to-two-cent difference

Guide p. 22 (2026): semi-monthly, G = $2,649, five exemptions.
`($2,649)24 - [$8,750 + ($930)5] = $63,576 - $13,400 = $50,176`; `$720 + 5.75% of $33,176 = W`; printed as `$720 + $1,908 = $2,628`; `$2,628 / 24 = $109.50`.

5.75% of $33,176 is $1,907.62. The example shows W in whole dollars. Without that intermediate rounding the result is $2,627.62 / 24 = **$109.48**, which is what the module returns. The 2027 edition's example ($720 + $1,882 = $2,602; $2,602 / 24 = $108.42) behaves the same way: 5.75% of $32,726 is $1,881.745, giving $108.41 unrounded.

Decision: follow the formula as written and the cent-level official tables (no intermediate rounding). The rule packs carry `roundAnnualTaxToDollar: false`. Setting it to `true` reproduces the printed example figures exactly ($109.50 and $108.42); the tests assert both behaviours. A reviewer who prefers the example's presentation changes one flag per pack. Maximum effect of the flag: $0.50 / P per pay period (about 2 cents bi-weekly, 4 cents monthly).

## Official tables used as test anchors

The wage-bracket tables show, for each row ("at least" / "but less than"), the formula amount at the row's **upper limit**. This was verified on every row used.

* 2026 Daily (cents): rows 98-100, 100-102, 198-200, 200-202, 0-5 exemptions: all 24 values exact.
* 2026 Weekly (cents): rows 490-500, 500-510, 990-1000, 1000-1010, 0-5 exemptions: all 24 values exact.
* 2026 Bi-weekly, Semi-monthly, Monthly (whole dollars): 48 values equal the module's amount rounded to the nearest dollar.
* 2027 Weekly (cents): rows 500-510, 1000-1010: 12 values exact. 2027 Bi-weekly, Semi-monthly, Monthly: 24 values equal after rounding to the dollar.

## Default certificate (wizard facts only)

Form VA-4 (Rev. 04/26) Personal Exemption Worksheet: line 1 yourself, line 2 spouse ("If you are married and your spouse is not claimed on his or her own certificate"), line 3 dependents, line 4 subtotal personal exemptions (certificate line 1(a)); lines 5-6 age 65 or older and blindness for the employee and for a spouse claimed on line 2, line 7 subtotal (certificate line 1(b)).

| Wizard fact | Certificate value |
|-------------|-------------------|
| any filing status | E1 = 1 (employee) + dependents |
| `marriedJoint` | E1 also + 1 for the spouse (one-job household: spouse has no certificate of his or her own) |
| `age65OrBlindCount` | E2 = that count ($800 each) |
| `marriedSeparate`, `headOfHousehold`, `single` | no spouse exemption |

No additional withholding, not exempt. Certificate keys accepted: `personalExemptions` (E1), `age65BlindExemptions` (E2), `additionalWithholdingCents` (VA-4 line 2), `exempt` (VA-4 lines 3-4).

If no Form VA-4 is filed the employer must withhold "as if you had no exemptions" (VA-4; guide). The module does not apply that rule by default because the wizard is assumed to describe an employee who filed a certificate; pass `certificate: { personalExemptions: 0, age65BlindExemptions: 0 }` for that case.

## Mid-year changes in 2026

None. The formula in force for all of 2026 is the one effective for wages paid after July 1, 2025. Virginia Tax's forms page lists that table edition for "July 2025 - December 2026".

## 2027 status

**Published.** Virginia Tax has issued "Employer Withholding Tables (January 2027 and Later)", titled "Withholding Table for Wages Paid January 1, 2027, to December 31, 2027" and "Effective for wages paid after January 1, 2027, but before January 1, 2028" (source 3). It states: "The tables apply to the increases in the standard deduction for taxable year 2027 only ($9,200 for single filers and $18,400 for married filers filing jointly)."

* The only number that changes is the standard deduction in step 1: $8,750 becomes $9,200. Exemption amounts ($930, $800), the rate schedule and the P table are unchanged.
* `services/tax-engine/states/VA/2027.js` carries it, effective `2027-01-01`, status `official`.
* The publication covers taxable year 2027 only. Do not carry the 2027 pack into 2028 without new guidance.
* Inconsistency to be aware of: the guide (source 1, Rev. 10/26) still says the $8,750 standard deduction "is scheduled to sunset after Taxable Year 2026 and revert to ... $3,000 for single filers and $6,000 for married couples filing jointly". The separately published January 2027 tables supersede that statement for withholding in 2027. The enacting legislation for the $9,200 amount was not retrieved in this session; the 2027 pack rests on Virginia Tax's own published table document.
* Virginia normally reissues its withholding tables only when the standard deduction or rates change (April 2024, July 2025, January 2027).

## Open questions / not verified

* The legislative citation for the 2027 standard deduction ($9,200 / $18,400) was not fetched.
* The worked example's whole-dollar W is not described anywhere as a rule; see the rounding decision above.
* The guide's own copy of the wage-bracket tables was not in the retrievable text (the text ended at p. 22); the separately published table documents (sources 2 and 3) were used instead.
* Web search and fetch budgets were exhausted during the session, so no NFC cross-check was possible for Virginia.

## Files

* `services/tax-engine/states/VA/formula.js`
* `services/tax-engine/states/VA/2026.js`
* `services/tax-engine/states/VA/2027.js`
* `tests/states/VA.test.js` (20 tests)
