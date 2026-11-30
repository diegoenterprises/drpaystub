# Michigan (MI) — state income tax withholding, wages paid in 2026

Status: **DONE** for 2026. No 2027 pack (Michigan has not published 2027 values).
Prepared 2026-11-29. Files: `services/tax-engine/states/MI/formula.js`, `services/tax-engine/states/MI/2026.js`, `tests/states/MI.test.js`.
Michigan city income taxes are out of scope here (handled by the local-tax rules).

## Sources

| # | Document | Publisher | Revision | Used for | URL |
|---|----------|-----------|----------|----------|-----|
| 1 | 2026 Michigan Income Tax Withholding Guide, Form 446 (5 pages) | Michigan Department of Treasury | 446 (Rev. 02-26) | Rate, personal exemption amount, method, zero-exemption rule, bonus rule | https://www.michigan.gov/taxes/-/media/Project/Websites/taxes/Forms/SUW/TY2026/446_Withholding-Guide_2026.pdf?rev=8aefbd04ab6c42f08095252120a08820&hash=98717BB81CE805B6DFC61007B1AB6F06 |
| 2 | 2026 Withholding Tax Forms | Michigan Department of Treasury | page read 2026-11-29 | Lists Form 446 as the 2026 guide; no tables form (446-T) listed | https://www.michigan.gov/taxes/biz-forms/withholding/2026-withholding-tax-forms |
| 3 | Calendar Year Tax Information | Michigan Department of Treasury | page read 2026-11-29 | 2023: 4.05%, $5,400; 2024: 4.25%, $5,600; 2025: 4.25%, $5,800; 2026: 4.25%, $5,900; no 2027 row | https://www.michigan.gov/taxes/business-taxes/withholding/calendar-year-tax-information |
| 4 | Form MI-W4, Employee's Michigan Withholding Exemption Certificate | Michigan Department of Treasury | Rev. 12-20 | Certificate lines 6-8 (default mapping), no-certificate rule | https://www.michigan.gov/taxes/-/media/Project/Websites/taxes/Forms/All-Years/MIW4.pdf?rev=6194075e161d41d3a61af744c47be66a&hash=3FE4BFE66FADB1AC6407012B24F07044 |
| 5 | Withholding Tax Calculator | Michigan Department of Treasury | page read 2026-11-29 | Existence and inputs only (Tax Year; Payroll Period: Annual, Monthly, Semi-Monthly, Bi-Weekly, Weekly, Per Diem; Wage; Exemptions). Its results could not be obtained | https://www.michigan.gov/taxes/business-taxes/withholding/tax-calculator |
| 6 | Michigan Income Tax Withholding Tables, effective January 1, 2021 (Form 446-T) | Michigan Department of Treasury | 2021 | Method check: cents rounding, "This table is based on 365 days per year" on the per diem table | https://www.michigan.gov/documents/taxes/446T_2021_708711_7.pdf |
| 7 | 2020 and 2021 Michigan Income Tax Withholding Guides, Form 446 | Michigan Department of Treasury | Rev. 12-19; Rev. 12-20 | Method check: published worked examples; exemption amounts $4,750 (2020) and $4,900 (2021) | https://www.michigan.gov/documents/taxes/446_2020_674075_7.pdf and https://www.michigan.gov/documents/taxes/446_711611_7.pdf |
| 8 | Michigan State Income Tax Withholding, NFC-26-1781704387 | USDA National Finance Center | published July 15, 2026 | Cross-check only | https://help.nfc.usda.gov/bulletins/2026/1781704387.htm |
| 9 | "Figuring Your Taxes", effective January 1, 2026 | University of Michigan Finance (secondary) | 2026-01 | Per-period allowance figures $491.67 monthly, $226.92 bi-weekly | https://finance.umich.edu/sites/default/files/2026-01/2026%20Figuring%20Your%20Taxes.pdf |
| 10 | "Michigan Releases 2026 Withholding Guide" | Bloomberg Tax (secondary) | January 5, 2026 | Release timing; rate stays 4.25%, exemption rises to $5,900 from $5,800 | https://news.bloombergtax.com/payroll/michigan-releases-2026-withholding-guide |

## What the 2026 guide says (Form 446, Rev. 02-26)

* Header, p. 1: "Withholding Rate: 4.25%  Personal Exemption Amount: $5,900".
* "How Much to Withhold", p. 2: "The withholding rate is 4.25 percent of compensation after deducting the personal and dependency exemption allowance." The employer determines the amount "using a direct percentage computation or the withholding calculator" on Treasury's website. The guide says the withholding calculator is not part of the publication and is on Treasury's website; it contains no withholding tables.
* "Employee Exemptions", p. 4: the total exemption amount is the personal exemption amount multiplied by the number of personal and dependency exemptions. Michigan's special exemptions are claimed on the income tax return, not on Form MI-W4. If an employee does not correct an invalid certificate, "withhold from the employee's total compensation based on zero exemptions."
* "Bonuses and Other Payments", p. 2: for payments made separately from regular payroll, "The withholding amount equals the payment amount multiplied by 4.25 percent (0.0425)." "Do not make any adjustment for exemptions."
* The guide prints no worked wage example, no per-period allowance table and no rounding rule. The only other dollar figures are pension limits ($67,610 / $135,220), not used here.

## How the module computes

`tax = round_to_cent( 0.0425 x max(0, wages - exemptions x 5,900 / pay periods) )`, then `+ Form MI-W4 line 7 amount`.

Decisions and the evidence for them:

* **Proration of the exemption by pay periods.** The 2026 guide states the method in one sentence and gives no per-period figures. The proration is the one Treasury itself printed in earlier guides ("Allowance per Exemption" $395.83 a month for $4,750 in 2020, $408.33 for $4,900 in 2021), the one the NFC bulletin uses in annualized form, and the one behind the University of Michigan's 2026 figures ($491.67 monthly, $226.92 bi-weekly).
* **Rounding: nearest cent, half a cent up, applied once to the per-period tax.** The 2026 guide is silent, so the contract default applies. It is also what Treasury's published examples and its last tables show (2021 bi-weekly "excess over 1206.00": $1,206 x 4.25% = 51.255, printed 51.26).
* **No rounding of the per-period allowance.** Treasury's older pension examples display the monthly allowance to the cent; the replayed examples give the same answer either way.
* **Daily pay period divides by 365.** The 2026 guide has no per diem figure. Treasury's last published tables (2021) state on the per diem pages "This table is based on 365 days per year", and their per-exemption step of $0.57 a day equals $4,900 / 365 x 4.25% (a 260-day basis would give $0.80). The current calculator still offers a "Per Diem" period, but its arithmetic could not be inspected. The contract's `payPeriodsPerYear: 260` is mapped to `dailyPayPeriodsPerYear: 365`. **This is the one Michigan parameter that rests on an older publication**; change that single value to 260 if a reviewer prefers the contract default.

## Default certificate (wizard facts -> Form MI-W4)

| Certificate key | Default | Basis |
|---|---|---|
| `exemptions` (line 6) | 1 + 1 if `marriedJoint` + dependents | Line 6: "Enter the number of personal and dependent exemptions". Instructions: do not claim a spouse's exemption if the spouse claims it with an employer; dependents are qualifying children and qualifying relatives |
| `additionalWithholdingCents` (line 7) | 0 | |
| `exempt` (line 8) | false | |

* `age65OrBlindCount` adds nothing: Michigan's special exemptions are not claimed on Form MI-W4 (guide p. 4). A note is added to `assumptions` when the count is above zero.
* Michigan has no filing-status tables. Married filing separately and head of household map like single.
* No certificate on file: Form MI-W4 says the employer must then withhold without allowing any exemptions. Pass `certificate: { exemptions: 0 }` for that case.

## Tests (`tests/states/MI.test.js`, 17 tests)

* 2026 statements the guide prints: rate and exemption amount; zero exemptions and bonuses at 4.25% of the payment.
* 2026 amounts from the printed formula, arithmetic shown in each comment, for weekly, bi-weekly, semi-monthly, monthly, quarterly, semiannual, annual and daily periods, low and high wages; per-period allowances $491.67, $226.92, $113.46, $245.83, $16.16.
* Cross-check against the NFC annualized formula.
* Method checks with earlier years' printed parameters, same `formula.js`: the 2020 guide's two worked examples ($5.84 and $15.94) and the 2021 guide's second example ($14.88), matched to the cent; 66 cells of the 2021 Form 446-T tables (weekly, bi-weekly, semi-monthly, monthly, per diem). The zero-exemption column and the whole per diem table match to the cent. Other columns are asserted within `ceil(n / 2) + 1` cents for n exemptions, because the old tables subtract a per-exemption credit that was itself rounded to the cent (weekly $4.00, bi-weekly $8.01, semi-monthly $8.68, monthly $17.35).
* Four wizard-only tests (single; married filing jointly with dependents; head of household with an age-65/blind count; married filing separately), line 7, line 8.

`node --test tests/states/MI.test.js` and `node scripts/check-state-module.js MI` both pass.

## Cross-check

USDA NFC bulletin NFC-26-1781704387 (July 15, 2026): annual wages less $5,900 x exemptions, x 4.25%, divided by pay dates; "annual exemption amount rises from $5,800 to $5,900"; zero exemptions if no MI-W4 is filed. Same numbers and, without intermediate rounding, the same result as the module.

## Mid-year changes in 2026

* None affecting the rate or the exemption amount. Treasury's Calendar Year Tax Information page shows one line for 2026 (4.25%, $5,900), and the NFC bulletin of July 2026 shows the same values.
* The guide on Treasury's site is marked Rev. 02-26, while Bloomberg Tax reported its release on January 5, 2026 with the same rate and exemption. What the February revision changed was not established.

## Items not verified

* **Treasury's online calculator could not be queried** (it is an interactive form; the reader tool sees only its labels). The 2026 test amounts are therefore the printed formula applied by hand, not calculator output. A reviewer with a browser should compare a few values, in particular one Per Diem case to confirm the 365-day basis and one case whose third decimal is 5 to confirm the rounding.
* The 2021 guide's first worked example was reported by the reader tool as printing $5.81 where its own inputs give $5.31. It was left out of the tests; the reading may be faulty.
* In the 2021 table extraction, three cells of the monthly "excess over 2512.00" line and two cells of the per diem "excess over 80.00" line were reconstructed by the reader from garbled text. Those cells are not asserted.
* Documents were read through a tool that returns a model-written answer, not the file. The rate and exemption amount were read three times from the guide and agree with the Calendar Year page and the NFC bulletin.
* Supplemental pay inside a regular payroll payment is taxed with the period's wages (aggregate method, as the contract specifies). The guide's flat 4.25% without exemptions applies to payments made separately from regular payroll.

## 2027 status

* **Not published.** On 2026-11-29 Treasury's forms index listed withholding forms for 2020 through 2026 only, and the Calendar Year Tax Information page had no 2027 row (sources 2 and 3; index at https://www.michigan.gov/taxes/biz-forms).
* Timing: the guides for 2020 and 2021 carry revisions 12-19 and 12-20, and the 2026 guide was reported released on January 5, 2026. The 2027 guide should be expected in December 2026 or early January 2027.
* The personal exemption amount has changed every year on Treasury's page ($5,400, $5,600, $5,800, $5,900 for 2023 to 2026), so the 2026 value must not be assumed for 2027.
* The rate has not been constant either (4.05% for 2023, 4.25% since). Bloomberg Tax notes that a rate decrease is possible under state law depending on prior-year revenue and that the determination is made after the year begins. No 2027 determination was found.
* No `2027.js` was written. When the 2027 guide appears: copy `2026.js`, update `personalExemption` (and `rate` if Treasury announces a change), and add tests.
