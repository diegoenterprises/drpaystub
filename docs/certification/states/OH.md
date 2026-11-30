# Ohio (OH) state income tax withholding: certification notes

> **VERIFIED 2026-11-30.** The Department's own 2026 Percentage Method tables (effective August 1, 2026) were read: weekly $12.50 per exemption, 1.6% to $500.96, $8.02 + 2.99% to $1,923.08, $50.54 + 3.4% above, and the matching biweekly, semimonthly, monthly and daily tables. All are the pack's annual figures divided by the pay periods.
>
> The Optional Computer Formula page (Rev. 07/26) prints its figures in a math font that does not extract as text; the Percentage Method tables carry the same figures and were used for the check.


Status: DONE. Researched and implemented 2026-11-29.

Scope: Ohio state income tax withholding only. Ohio school district income tax and
municipal income tax are separate taxes and are handled elsewhere.

## Sources

All fetched on 2026-11-29.

| # | Document | Publisher | Revision | Used for |
|---|----------|-----------|----------|----------|
| 1 | [Employer Withholding Taxes: Optional Computer Formula (Effective October 1, 2025)](https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/employer_withholding/2025%20Withholding%20Tables/WHT_OptionalComputerFormula_2025.pdf) | Ohio Department of Taxation | Rev. 09/25, 1 page | Formula and every number of the pack that starts 2026-01-01 |
| 2 | [Employer Withholding Taxes - Percentage Method (Effective October 1, 2025)](https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/employer_withholding/2025%20Withholding%20Tables/WHT_PercentageMethod_2025.pdf) | Ohio Department of Taxation | Effective October 1, 2025, 1 page | Per-period tables used as test vectors |
| 3 | [Employer Withholding Taxes: Optional Computer Formula (Effective August 1, 2026)](https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/employer_withholding/2026%20Withholding%20Tables/WHT_OptionalComputerFormula_2026.pdf) | Ohio Department of Taxation | Rev. 07/26, 1 page | Formula layout, $650 exemption, $26,050 and $100,000 thresholds of the pack that starts 2026-08-01 |
| 4 | [Employer Withholding Taxes - Percentage Method (Effective August 1, 2026)](https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/employer_withholding/2026%20Withholding%20Tables/WHT_PercentageMethod_2026.pdf) | Ohio Department of Taxation | Effective August 1, 2026, 1 page | Rates 1.600%, 2.990%, 3.400% and per-period tables used as test vectors |
| 5 | [New Ohio Withholding Rates Effective October 1, 2025](https://content.govdelivery.com/accounts/OHTAX/bulletins/3f1bed0) | Ohio Department of Taxation bulletin | September 9, 2025 | Effective date of the October 2025 tables, House Bill 96 |
| 6 | [Current Ohio Withholding Tables](https://content.govdelivery.com/accounts/OHTAX/bulletins/4093e65) | Ohio Department of Taxation bulletin | February 19, 2026 | "employers should continue using the withholding tables that took effect on October 1, 2025" |
| 7 | [Ohio State Income Tax Withholding, NFC-25-1758202227](https://help.nfc.usda.gov/bulletins/2025/1758202227.htm) | USDA National Finance Center | Published November 6, 2025 | Cross-check of source 1 |
| 8 | [Ohio State Income Tax Withholding, NFC-26-1786990318](https://help.nfc.usda.gov/bulletins/2026/1786990318.htm) | USDA National Finance Center | Published September 23, 2026 | Cross-check of sources 3 and 4, annual base amounts $416.80 and $2,627.91 |
| 9 | [Ohio IT 4, Employee's Withholding Exemption Certificate](https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/forms/employer_withholding/generic/wth_it4.pdf) | Ohio Department of Taxation | Rev. 5/07 (the copy served at this address) | Exemption lines |
| 10 | [Small Business Tax Guide 2026](https://dam.assets.ohio.gov/image/upload/tax.ohio.gov/documents/Small_Business_Tax_Guide_2026.pdf) | Ohio Department of Taxation | 2026 | No IT 4 on file means "0" exemptions |
| 11 | [EY Tax News 2026-1619](https://taxnews.ey.com/news/2026-1619-ohio-releases-modified-2026-income-tax-withholding-formulas-and-tables-reflecting-scheduled-tax-cut) and [2025-1929](https://taxnews.ey.com/news/2025-1929-ohio-department-of-taxation-issues-revised-withholding-tables-effective-october-1-2025) | Ernst & Young | July 27, 2026 and September 24, 2025 | Secondary confirmation of dates and top withholding rates (3.4%, 3.64%) |

## Which tables apply to which 2026 payment dates

| Wages paid | Tables in force | Rule pack |
|------------|-----------------|-----------|
| January 1 to July 31, 2026 | Tables effective October 1, 2025 (Rev. 09/25) | `2026.js` pack with `effectiveFrom: "2026-01-01"` |
| August 1, 2026 onward | Tables revised 07/26, "Effective August 1, 2026" | `2026.js` pack with `effectiveFrom: "2026-08-01"` |

- House Bill 96 (136th General Assembly, the 2025 budget) cut the top income tax rate to 3.125% for
  2025 and set a flat 2.75% on income over $26,050 from 2026 (sources 5 and 11).
- The Department did not issue new tables for January 1, 2026. Its February 19, 2026 bulletin told
  employers to continue with the October 1, 2025 tables and said no update was planned (source 6).
- The Department then revised the tables in July 2026, effective August 1, 2026 (sources 3, 4, 11).
- Ohio withholding rates are set above the statutory rates. The top withholding rate is 3.64% in
  the October 2025 tables and 3.4% in the August 2026 tables.

## Formula (Optional Computer Formula)

PP = number of pay periods per year, TW = taxable wage, WD = withholding deduction.

1. `TW = (pay per period x PP) - ($650 x number of exemptions)`. TW below zero is treated as zero.
2. Apply the row for TW and divide by PP.

| Taxable wage (TW) | Rev. 09/25, wages paid January 1 to July 31, 2026 | Rev. 07/26, wages paid from August 1, 2026 |
|-------------------|----------------------------------------------------|---------------------------------------------|
| $26,050 or less | `WD = (TW x 0.01775) / PP` | `WD = (TW x 0.016) / PP` |
| More than $26,050 but not more than $100,000 | `WD = ((TW - 26,050) x 0.02990 + 462.39) / PP` | `WD = ((TW - 26,050) x 0.0299 + 416.80) / PP` |
| More than $100,000 | `WD = ((TW - 100,000) x 0.03640 + 2,673.50) / PP` | `WD = ((TW - 100,000) x 0.034 + 2,627.91) / PP` |

3. Rounding: neither sheet gives a rounding rule. The module rounds the per-period amount to the
   nearest cent, half up, as the contract directs when the guide is silent.
4. Additional withholding (IT 4 line 5) is added after rounding. An exempt employee withholds zero.

The module supports all eight pay frequencies because the formula takes PP as an input. The
Percentage Method sheets print tables only for weekly, biweekly, semi-monthly, monthly and daily
payrolls. Its daily exemption of $2.50 equals $650 / 260, which matches PP = 260 for daily pay.

## Default certificate mapping (wizard facts to Form IT 4)

| Wizard filing status | Exemptions |
|----------------------|------------|
| single | 1 + dependents |
| marriedJoint | 2 + dependents (line 2: spouse "if not separately claimed") |
| marriedSeparate | 1 + dependents |
| headOfHousehold | 1 + dependents |

- Form IT 4 has one set of exemptions and no filing-status schedules. Ohio has a single set of tables.
- Form IT 4 has no age-65 or blind exemption. `age65OrBlindCount` does not change the result and
  the module says so in `assumptions`.
- Certificate keys: `exemptions`, `additionalWithholdingCents`, `exempt`.
- With no IT 4 on file an employer withholds on "0" exemptions (source 10). The wizard default
  assumes the employee did file one.

## Verification performed

- `tests/states/OH.test.js`: 28 tests. Nine wage cases are worked by hand from each formula sheet and
  asserted to the cent. Every case is also compared with the official Percentage Method table for
  the same date. A grid of 384 wage, frequency and exemption combinations (192 per pack) stays
  within 2 cents of the Percentage Method tables. The 2-cent tolerance exists because the Percentage
  Method rounds per-period thresholds and base amounts to the cent.
- Row boundaries ($26,050 and $100,000) are tested against the sheet wording.
- Both annual tables agree with the NFC bulletins (sources 7 and 8).
- The base amounts reconcile: 26,050 x 0.01775 = 462.39 and 462.39 + 73,950 x 0.0299 = 2,673.50.
  26,050 x 0.016 = 416.80 and 416.80 + 73,950 x 0.0299 = 2,627.91.

## Items a reviewer must know

1. **Rev. 07/26 formula sheet digits.** The Rev. 07/26 sheet typesets its three WD formulas in
   mathematical bold characters with no alternative text. The fetch tool could read the sheet's
   title, dates, the $650 exemption and the $26,050 and $100,000 range labels, but not the digits
   inside the formulas. The rates (1.600%, 2.990%, 3.400%) were read from the Department's
   Percentage Method sheet of the same date. The annual base amounts ($416.80 and $2,627.91) were
   read from NFC bulletin NFC-26-1786990318 and match the arithmetic above and the per-period base
   amounts of the Percentage Method sheet ($8.02 and $50.54 weekly). A person should open source 3
   once and confirm the three formulas by eye. The Rev. 09/25 sheet carries alternative text and
   was read directly.
2. **tax.ohio.gov could not be fetched.** Every tax.ohio.gov page returned a client error to the
   fetch tool. The PDFs on the Department's asset server (dam.assets.ohio.gov) and its GovDelivery
   bulletins were reachable. The Department's table index page was therefore not seen. The wage
   bracket tables (daily, weekly, biweekly, semi-monthly, monthly) were not located. Tests use the
   Percentage Method sheets as the official tables.
3. **Form IT 4 revision.** The copy fetched is Rev. 5/07. The current revision was not reachable.
   The exemption lines used here (self, spouse, dependents, additional withholding) are the ones
   printed on the fetched copy and match the NFC bulletin ("IT-4, number of exemptions").
4. **Effective-date wording.** The Department's September 2025 bulletin applies the October tables
   to "payrolls ending on or after October 1, 2025". The August 2026 sheets say "Effective August 1,
   2026" and EY reports "wages paid on and after August 1, 2026". The pack uses the payment date.
5. The supplemental (bonus) flat rate is not used. The contract treats all pay by the aggregate method.

## 2027 status

- No Ohio withholding tables for 2027 were found as of 2026-11-29. The latest sheets on the
  Department's asset server are Rev. 07/26, effective August 1, 2026 (sources 3 and 4).
- No `2027.js` was written. The August 2026 tables have no end date and stay in force until the
  Department replaces them, so the pack with `effectiveFrom: "2026-08-01"` is the one to use for
  2027 payment dates unless new tables are issued.
- Enacted law: House Bill 96 sets the flat 2.75% rate on income over $26,050 for 2026 and later
  years (source 11). No further rate change for 2027 was found in the sources read.
- Ohio does not publish tables on a fixed annual date. The last two revisions took effect on
  October 1, 2025 (announced by bulletin on September 9, 2025) and August 1, 2026 (sheets revised
  07/26, reported by EY on July 27, 2026).
- Not verified: the Department's own table page (see item 2), so a table issued after August 2026
  cannot be ruled out from that page. Check tax.ohio.gov employer withholding tables before
  January 2027 payrolls.
