# PA - Pennsylvania personal income tax withholding (wages paid in 2026 and 2027)

Prepared 2026-11-29. Module: `services/tax-engine/states/PA/{formula.js,2026.js,2027.js}`, tests `tests/states/PA.test.js` (18 tests).

## Status

**DONE.** Flat 3.07% of compensation, no allowances. 2026 and 2027 packs written.

## Sources (all retrieved 2026-11-29)

1. **Employer Withholding** (Tax Types and Information), Pennsylvania Department of Revenue, web page, undated (footer "Copyright 2026"). States that employers withhold at a "flat rate of 3.07 percent of compensation" from resident and nonresident employees earning income in Pennsylvania; lists the reciprocal states (Indiana, Maryland, New Jersey, Ohio, Virginia, West Virginia). <https://www.pa.gov/agencies/revenue/resources/tax-types-and-information/employer-withholding>
2. **REV-415 (SU) 01-23, Employer Withholding Information Guide** (General Information for Withholding Pennsylvania Personal Income Tax), Pennsylvania Department of Revenue. The guide is not reissued yearly; the 01-23 revision is the one posted on the Department's site on the retrieval date. <https://www.pa.gov/content/dam/copapwp-pagov/en/revenue/documents/formsandpublications/formsforbusinesses/employerwithholding/documents/rev-415.pdf>
   - p. 11 "Calculation of Withholding": the tax for each payroll period is computed "by multiplying such compensation subject to withholding by the current percentage rate, 3.07%"; supplemental or other compensation is added to the period's compensation and the total is multiplied by the rate.
   - pp. 9-10 residents and nonresidents; p. 10 reciprocal agreements and Form REV-419 (Employee's Nonwithholding Application Certificate); p. 6 employee elective retirement contributions are taxable compensation.
   - No rounding instruction, no allowances, no standard deduction, no withholding certificate other than REV-419.
3. **Personal Income Tax Rates**, Pennsylvania Department of Revenue, web page: "2004 - Present: 3.07%" (earlier rows 1993-2003 2.8%, and so on). No future change listed. <https://www.pa.gov/agencies/revenue/resources/tax-rates/personal-income-tax-rates>
4. **Tax Reform Code of 1971, Article III, section 302 (Imposition of Tax), 72 P.S. 7302**, Pennsylvania General Assembly official site. Residents (a) and nonresidents (b): "at the rate of three and seven hundredths per cent." Rate set by Act 46 of 2003 for taxable years after December 31, 2003; section last amended by Act 64 of 2023; no expiry or sunset language. <https://www.palegis.us/statutes/unconsolidated/law-information/view-statute?ACTNUM=2&CHPT=3&SCTN=2&SESSIND=0&SESSYR=1971> (text read from the section PDF linked on that page)
5. **Personal Income Tax** overview page, Pennsylvania Department of Revenue: tax "levied at the rate of 3.07 percent"; newsroom list on the page runs through October 2026 collections and mentions no rate change. <https://www.pa.gov/en/agencies/revenue/resources/tax-types-and-information/personal-income-tax>
6. Cross-check: **USDA NFC bulletin NFC-04-1077909242**, Pennsylvania State Income Tax Withholding (February 27, 2004): 3.07 percent. Still the current Pennsylvania entry on the NFC tax map. <https://help.nfc.usda.gov/bulletins/2004/1077909242.htm>

## Formula

1. Withholding = compensation subject to Pennsylvania withholding for the payroll period x 0.0307.
2. Round to the nearest cent, half up (REV-415 is silent on rounding; contract default).
3. Add any additional amount from the certificate.

Nothing is annualized and the pay frequency does not matter. Filing status, dependents and age/blind counts do not enter the computation.

## Default certificate mapping

Pennsylvania has no allowance certificate. Defaults: not exempt, no additional withholding, resident employee working in Pennsylvania. Certificate keys: `exempt` (REV-419 on file: resident of a reciprocal state, or another nonwithholding ground) and `additionalWithholdingCents`.

## Points a caller must know

- **Wage base.** `periodWagesCents` must be Pennsylvania-taxable compensation. Pennsylvania does not exclude employee elective retirement deferrals such as 401(k) salary reductions (REV-415 p. 6), so the Pennsylvania base can exceed federal taxable wages. This module does not adjust the base.
- **Local taxes.** Local earned income tax (Act 32) and the local services tax are separate and handled by the local-tax data set, as instructed. `localComponents` is always empty.
- **Tests.** Pennsylvania publishes no wage bracket tables and REV-415 has no numeric worked example. The test values are the official one-step multiplication done by hand; they pin the rate, the rounding and the default mapping rather than reproduce a printed example.
- **Other states.** A Pennsylvania resident working in a non-reciprocal state, or an employee of a reciprocal state, needs facts the wizard does not collect; the module assumes a resident working in Pennsylvania.

## Mid-year changes in 2026

None. The rate has been 3.07% since 2004.

## 2027 status

- Pennsylvania issues no yearly withholding tables. REV-415 is evergreen and refers to "the current percentage rate".
- The rate is fixed by statute (72 P.S. 7302) with no sunset or scheduled change. The Department's rate table lists "2004 - Present: 3.07%" with no future row, and its employer withholding and personal income tax pages, read on 2026-11-29, mention no change.
- On that basis `2027.js` carries the same 3.07% with `status: "official"` (statute fixes the only number). If the General Assembly amends section 302 before or during 2027, replace the pack.
- Not checked: bills pending in the General Assembly (web search was unavailable for most of this session). The statute text read is the consolidated section as posted on 2026-11-29.
