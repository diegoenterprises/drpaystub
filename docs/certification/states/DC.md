# District of Columbia (DC) - income tax withholding, wages paid in 2026

Status: DONE, with one open item a reviewer must know: the current Form D-4 allowance
worksheet could not be read (see "Not verified / open questions").

Researched and implemented 2026-11-29. Rule pack `stateCode: "DC"`, `stateName: "WASHINGTON DC"`.

Files: `services/tax-engine/states/DC/formula.js`, `services/tax-engine/states/DC/2026.js`,
`tests/states/DC.test.js`. No `2027.js` (see "2027 status").

## Sources

All read on 2026-11-29 through the WebFetch tool (page and PDF text extraction; the files
were not downloaded).

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | OTR Tax Notice 2022-08, District of Columbia Withholding for Tax Year 2022 | DC Office of Tax and Revenue (OTR) | October 17, 2022 | https://otr.cfo.dc.gov/release/otr-tax-notice-2022-08-district-columbia-withholding-tax-year-2022 (also https://otr.cfo.dc.gov/node/1625521; PDF: https://otr.cfo.dc.gov/sites/default/files/dc/sites/otr/release_content/attachments/Important_Information_Regarding_the_District_of_Columbia_Withholding_for_Tax_Year_2022_updated_10_17_2022.pdf) | Instruction in force: use the 2022 tax rate schedule and the federal allowance amount |
| 2 | District of Columbia Tax Changes Take Effect October 1 (2022) | OTR | Rate schedule "for tax year 2022" | https://otr.cfo.dc.gov/release/district-columbia-tax-changes-take-effect-october-1-real-property-individual-income-and | The rate schedule the notice links to |
| 3 | D.C. Official Code 47-1806.03 | Council of the District of Columbia | Subsection (a)(11), taxable years beginning after December 31, 2021 (D.C. Law 24-45); no later schedule | https://code.dccouncil.gov/us/dc/council/code/sections/47-1806.03 | Confirms the schedule is current law for 2026 |
| 3a | 2026 D-40ES Book, Estimated Payment for Individual Income Tax | OTR | REV. 03/2026, posted April 1, 2026 | https://otr.cfo.dc.gov/sites/default/files/dc/sites/otr/publication/attachments/2026_D40ES_Book_wLinks04012026.pdf (page: https://otr.cfo.dc.gov/node/1824756) | A 2026 OTR publication that prints the same rate schedule; also the 2026 standard deduction amounts, which withholding does not use |
| 4 | 2018 FR-230, Income Tax Withholding Instructions and Tables | OTR | Rev. 11/17, the latest FR-230 issued | https://otr.cfo.dc.gov/sites/default/files/dc/sites/otr/publication/attachments/2018%20FR-230_12.13.17.pdf | Method: Percentage of Wages Paid Method (pp. 9-11), one table for all filing statuses, no standard deduction, Form D-4 rules (pp. 3-5) |
| 5 | Income Tax Withholding Instructions and Tables (index of FR-230 editions) | OTR | Lists 2009 to 2018; note pointing to Tax Notice 2022-08 | https://otr.cfo.dc.gov/node/499222 | Shows that no FR-230 was issued after 2018 |
| 6 | OTR Tax Notices and Guidance (list) | OTR | Notices through 2026-01 (August 2026) | https://otr.cfo.dc.gov/page/otr-tax-notices-and-guidance | No withholding notice after 2022-08 |
| 7 | Publication 15-T, Federal Income Tax Withholding Methods, for use in 2022 and for use in 2026 | Internal Revenue Service | December 13, 2021 (2022 edition); December 3, 2025 (2026 edition) | https://www.irs.gov/pub/irs-prior/p15t--2022.pdf, https://www.irs.gov/pub/irs-pdf/p15t.pdf | Federal allowance amount: $4,300 in both editions (Worksheet 1A line 1k) |
| 8 | TAXES 22-28, District of Columbia Income Tax Withholding | USDA National Finance Center | Published November 14, 2022, effective Pay Period 22, 2022 | https://nfc.usda.gov/Publications/HR_Payroll/Taxes/Bulletins/2022/TAXES-22-28.htm | Cross-check: $4,150 changed to $4,300, same table, same steps |
| 9 | Withholding Tax Forms | OTR | Lists 2025 and 2026 FR-900 forms; "The D-4 is currently under review" | https://otr.cfo.dc.gov/page/withholding-tax-forms | Form D-4 status |
| 10 | 2026 Form D-4, certificate page as reissued by the Maryland Central Payroll Bureau | State of Maryland | 2026 | https://roads.maryland.gov/OOA/2026_DC_D4_Withholding_Form.pdf | Line 1 filing statuses; Line 2 = worksheet Section A line i + Section B line m |
| 11 | 2026 FR-900A instructions | OTR | Rev. 09/2025 | https://otr.cfo.dc.gov/sites/default/files/dc/sites/otr/publication/attachments/2026_FR900A_Instructions%20v1.0_Final.pdf | Checked; contains no withholding computation rules |

Guidance in force for 2026: OTR has not published an FR-230 for any year after 2018. Its
FR-230 index page ends at 2018 and carries a note pointing to Tax Notice 2022-08. The notice
says the Tax Cuts and Jobs Act affected OTR's ability to produce withholding tables and
encourages taxpayers to use the 2022 tax rate schedule and the federal allowance amount for
tax year 2022. OTR's notice list shows no later withholding notice through 2026. The module
therefore combines the method of the 2018 FR-230 with the two numbers the notice replaces.

## Formula

2018 FR-230, "Percentage of Wages Paid Method" (p. 9):

1. Multiply the amount of one withholding allowance by the number of allowances claimed on
   Form D-4.
2. Subtract that amount from the employee's wages.
3. Determine the tax on the result from the percentage table.

Facts from the 2018 FR-230:

* One table per payroll period, headed for single filers, married persons and registered
  domestic partners filing separately or jointly, qualifying widow(er) and head of household.
  The tables do not differ by filing status.
* "The standard deduction is not used in the withholding calculation."
* An employee who files no Form D-4 is withheld as if no allowances were claimed.
* Each per-period table is the annual table divided by the number of periods (365 for the
  daily or miscellaneous table).

Numbers replaced by Tax Notice 2022-08:

* Allowance amount: "the federal allowance amount for tax year 2022". This is $4,300 a year
  (IRS Publication 15-T for use in 2022, Worksheet 1A line 1k: multiply the allowances on a
  2019 or earlier Form W-4 by $4,300). The 2026 edition prints the same $4,300. The National
  Finance Center applied $4,300 when it implemented the notice. The 2018 FR-230 amount was
  $4,150.
* Rate schedule (tax year 2022, D.C. Official Code 47-1806.03(a)(11)), applied to annual
  wages less allowances:

| Wages less allowances | Tax |
|-----------------------|-----|
| Not over $10,000 | 4% |
| Over $10,000 but not over $40,000 | $400 + 6% of the excess over $10,000 |
| Over $40,000 but not over $60,000 | $2,200 + 6.5% of the excess over $40,000 |
| Over $60,000 but not over $250,000 | $3,500 + 8.5% of the excess over $60,000 |
| Over $250,000 but not over $500,000 | $19,650 + 9.25% of the excess over $250,000 |
| Over $500,000 but not over $1,000,000 | $42,775 + 9.75% of the excess over $500,000 |
| Over $1,000,000 | $91,525 + 10.75% of the excess over $1,000,000 |

OTR has printed no per-period tables for this schedule. The module applies the three steps
on an annual basis: period wages x pay periods, less allowances x $4,300, tax from the
schedule, divided by the pay periods. This is the same arithmetic as the FR-230 per-period
tables and the same steps as the National Finance Center bulletin. The tests confirm that
it reproduces the base amounts printed in the 2018 FR-230 weekly, biweekly, semimonthly and
monthly tables for the brackets whose rates did not change (4%, 6%, 6.5%, start of 8.5%).

Rounding: OTR's FR-230 page says "The tables below reflect withholding amounts in dollars and
cents." The per-period amount is rounded to the nearest cent, half up.

Daily pay: the module annualizes daily pay over 260 pay periods (the contract default). The
daily table in the 2018 FR-230 was built on 365 days. OTR has given no daily rule since 2018.

## Default certificate (wizard facts only)

| Wizard status | Form D-4 Line 1 | Allowances (Line 2) |
|---------------|-----------------|---------------------|
| single | Single | 1 + dependents |
| marriedJoint | Married/domestic partners filing jointly | 2 + dependents |
| marriedSeparate | Married filing separately | 1 + dependents |
| headOfHousehold | Head of household | 1 + dependents |

Why:

* The filing status does not change the tax (one table for all statuses). It is recorded in
  `detail` only.
* The contract's default policy was applied for the employee, the spouse (joint, one job in
  the household) and dependents.
* No allowance is added for age 65 or over / blind. The 2018 FR-230 "What's New" says the
  District personal exemption for taxpayers who are blind or age 65 and older is no longer
  available.
* No allowance is added for head of household. No fetched document grants one.

Certificate keys accepted: `allowances`, `additionalWithholdingCents` (Line 3), `exempt`
(Line 4), `filingStatus` (informational).

## Tests

`tests/states/DC.test.js`, 12 tests:

* The base amount at each bracket start of the official rate schedule, and one value inside
  each bracket.
* The $4,300 allowance step.
* Twelve base amounts printed in the 2018 FR-230 weekly, biweekly, semimonthly and monthly
  percentage tables.
* Five hand computations that follow the notice and the National Finance Center steps
  (weekly, biweekly, semimonthly, monthly, quarterly).
* Four wizard-only tests and the default certificate mapping.

OTR publishes no worked examples, so there are no official example amounts to assert.

## Not verified / open questions

* Form D-4 worksheet. OTR's forms pages list the D-4 without a link and say "The D-4 is
  currently under review". The only current copy found (source 10) is the certificate page.
  It shows that Line 2 is the sum of worksheet Section A line i and Section B line m, but
  the worksheet lines themselves were not readable. Section A ending at line i suggests
  eight entry lines, which is more than employee, spouse and dependents. If the current
  worksheet still has lines for head of household, age 65 or over, or blind, the default
  here claims fewer allowances than the form allows and withholds more: $4,300 x the
  marginal rate per missing allowance a year (about $365 at 8.5%). Pass
  `certificate.allowances` to override. A reviewer should read the current D-4 worksheet
  and adjust `defaultCertificate` if needed.
* The allowance amount. The notice names "the federal allowance amount for tax year 2022"
  without a dollar figure. $4,300 was read from IRS Publication 15-T (2022 and 2026
  editions, and the early-release 2027 edition at https://www.irs.gov/pub/irs-dft/p15t--dft.pdf)
  and from the National Finance Center bulletin. Publication 15-T also prints rounded
  per-period allowance amounts for manual payroll systems. Those were not read. The module
  divides $4,300 by the pay periods exactly, as the National Finance Center does.
* OTR's "DC Tax Rates" page (https://otr.cfo.dc.gov/page/dc-tax-rates) and "Withholding Tax"
  page (https://otr.cfo.dc.gov/page/withholding-tax) returned an error and were not read. The
  rate schedule was confirmed from sources 2, 3, 3a and 8 instead.
* Over-withholding. The method ignores the standard deduction ($16,100 single, $24,150 head
  of household, $32,200 joint for 2026 in source 3a) and gives $4,300 per allowance. An
  employee with one allowance is withheld more than the tax the return will show. This is
  how the official method works; it is not a defect of the module.
* OTR's individual income tax forms page (https://otr.cfo.dc.gov/page/individual-income-tax-forms)
  lists no Form D-4 in its 2022 to 2026 sections.
* The quarterly, semiannual and annual tables of the 2018 FR-230 were garbled in the text
  extraction and were not used.
* Daily pay basis (260 against the old 365-day table), as described above.

## Mid-year changes in 2026

None found. OTR's notice list has one 2026 notice (2026-01, August 2026, on Recorder of Deeds
appeals) and nothing on withholding. One pack with `effectiveFrom: "2026-01-01"` covers the
year.

## 2027 status

* OTR has published no 2027 withholding tables, FR-230 or notice as of 2026-11-29
  (https://otr.cfo.dc.gov/node/499222, https://otr.cfo.dc.gov/page/otr-tax-notices-and-guidance).
* D.C. Official Code 47-1806.03 shows no rate schedule after subsection (a)(11) and no 2025
  or 2026 amendment, so no enacted rate change for 2027 was found.
* The federal allowance amount stays $4,300 in the IRS early-release Publication 15-T for
  use in 2027 (dated November 9, 2026; a draft, not final).
* OTR does not issue yearly tables. The 2022 notice stays in force until OTR replaces it.
  OTR says the Form D-4 is under review, so a new certificate or FR-230 could appear at any
  time.
* `2027.js` was not written, because nothing 2027-specific is published and the allowance
  amount is set by an OTR notice, not by statute. If the 2026 pack is carried forward,
  re-check the two OTR pages above before the first 2027 payroll.
