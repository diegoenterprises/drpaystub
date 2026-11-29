# Illinois (IL) — state income tax withholding, wages paid in 2026

Status: **DONE** for 2026. No 2027 pack (Illinois has not published 2027 tables).
Prepared 2026-11-29. Files: `services/tax-engine/states/IL/formula.js`, `services/tax-engine/states/IL/2026.js`, `tests/states/IL.test.js`.

## Sources

| # | Document | Publisher | Revision | Used for | URL |
|---|----------|-----------|----------|----------|-----|
| 1 | Booklet IL-700-T, Illinois Withholding Tax Tables, "Effective January 1, 2026", tax rate 4.95% | Illinois Department of Revenue | R-12/25 | Formula, rate, allowance values, both worked examples, all table rows used in the tests | https://tax.illinois.gov/content/dam/soi/en/web/tax/forms/withholding/documents/currentyear/il-700-t.pdf |
| 2 | 2026 IL-700-T Illinois Withholding Tax Tables (web version) | Illinois Department of Revenue | R-12/25 | The one-line formula | https://tax.illinois.gov/forms/withholding/currentyear/il-700-t-withholding-guide-tables.html |
| 3 | 2026 Withholding (Payroll) Tax Forms | Illinois Department of Revenue | page read 2026-11-29 | "Use 2026 forms below for wages paid starting January 1, 2026"; IL-700-T listed as "effective Jan 1 to Dec 31, 2026"; no 2027 forms listed | https://tax.illinois.gov/forms/withholding/currentyear.html |
| 4 | Form IL-W-4, Employee's and other Payee's Illinois Withholding Allowance Certificate and Instructions | Illinois Department of Revenue | R-07/23 | Certificate lines and worksheet (default mapping), no-certificate rule, income limits | https://tax.illinois.gov/content/dam/soi/en/web/tax/forms/withholding/documents/currentyear/il-w-4.pdf |
| 5 | Illinois State Income Tax Withholding, NFC-26-1784121339 | USDA National Finance Center | published July 16, 2026 | Cross-check only | https://help.nfc.usda.gov/bulletins/2026/1784121339.htm |
| 6 | Payroll Bulletin 1-26, Illinois State Income Tax Exemptions - 2026 | Illinois Office of Comptroller | January 05, 2026 | Cross-check only | https://illinoiscomptroller.gov/__media/sites/comptroller/assets/File/PayrollBulletins/Payroll%20Bulletin%201-26%20-%20Illinois%20State%20Income%20Tax%20Exemptions%20-%202026.pdf |

Page references in IL-700-T (R-12/25), as reported by the reader tool from the page footers: tax-table instructions and example p. 3; automated payroll method and example p. 4; Daily table p. 5; Weekly table pp. 6-10; Bi-weekly table pp. 11-14; Semi-monthly table pp. 15-18; Monthly table from p. 19.

## What the booklet says

* Rate: 4.95 percent (.0495).
* Each allowance on Form IL-W-4 **Line 1** (basic allowances) is worth **$2,925** a year. (2025: $2,850, per sources 5 and 6.)
* Each allowance on Form IL-W-4 **Line 2** (additional allowances) is worth **$1,000** a year.
* Automated payroll method (p. 4):
  1. Determine the wages paid for the payroll period.
  2. a. Line 1 allowances x $2,925. b. Line 2 allowances x $1,000. c. Add a and b. d. Divide by the number of pay periods in a year. The result is the exemptions.
  3. Wages minus the exemptions is the taxable amount.
  4. Taxable amount x 4.95 percent is the amount withheld.
  5. Add any additional amount from Form IL-W-4 Line 3.
* The web version gives the same thing as one expression: `Tax withheld = 0.0495 x (Wages - (((Line 1 allowances x $2,925) + (Line 2 allowances x $1,000)) / Number of pay periods in a year))`. (The prose above that formula on the web page prints "$2.925"; the formula line and the PDF print $2,925.)
* Worked example, automated method: weekly $800, Line 1 = 2, Line 2 = 2: $5,850 + $2,000 = $7,850; / 52 = $150.96; $800 - $150.96 = $649.04; x .0495 = **$32.13**.
* Worked example, tables: weekly $300, Line 1 = 2, Line 2 = 1: table amount $9.33, less $0.95 for the Line 2 allowance = **$8.38**.
* Tables: Daily, Weekly, Bi-weekly, Semi-monthly, Monthly; columns for 0 to 10 Line 1 allowances; a printed subtraction for each Line 2 allowance (Daily $0.14, Weekly $0.95, Bi-weekly $1.90, Semi-monthly $2.06, Monthly $4.13); a closing line "4.95% of the amount in excess of $X plus ...".
* No rounding instruction is printed. No instruction for supplemental wages (the booklet refers readers to Publications 130 and 131, which were not read).

## How the module computes

`tax = round_to_cent( 0.0495 x max(0, wages - (basic x 2,925 + additional x 1,000) / pay periods) )`, then `+ Line 3 amount`.

Decisions and the evidence for them:

* **Rounding: nearest cent, half a cent up, applied once to the per-period tax.** The booklet is silent. Its tables are in dollars and cents and are reproduced exactly by this rule: the table amount equals the formula at the midpoint of the wage bracket, e.g. weekly "$500 or more", 8 allowances: $50.00 x .0495 = $2.475, printed $2.48; monthly $980-$990, 4 allowances: $10 x .0495 = $0.495, printed $0.50.
* **No rounding of the per-period exemption.** The example displays $150.96, but the one-line formula has no intermediate rounding, and every table cell tested agrees with full precision. Rounding the exemption to the cent first would change a result by one cent in rare cases; it cannot be told apart using the tables.
* **Daily pay period divides by 365.** The Daily table's figures only fit 1/365 of each allowance: "$100 or more" reads 4.95, 4.55, 4.16, 3.76 ... 0.98 (a step of $2,925 / 365 x 4.95% = $0.3967), and the Line 2 subtraction is $0.14 ($1,000 / 365 x 4.95%). With 260 the step would be $0.557. The contract's `payPeriodsPerYear: 260` (daily) is therefore mapped to `dailyPayPeriodsPerYear: 365`. All other frequencies use the contract's number (1, 2, 4, 12, 24, 26, 52).
* Withholding is never negative, zero wages give zero, and the total is capped at the period's wages.

## Default certificate (wizard facts -> Form IL-W-4)

| Certificate key | Default | Basis |
|---|---|---|
| `basicAllowances` (Line 1) | 1 + 1 if `marriedJoint` + dependents | IL-W-4 worksheet Step 1: one for the employee ("No one else can claim me as a dependent"), one for a spouse the employee can claim, one per dependent |
| `additionalAllowances` (Line 2) | `age65OrBlindCount` | Worksheet Step 2: one per box (employee or spouse 65 or older, legally blind) |
| `additionalWithholdingCents` (Line 3) | 0 | |
| `exempt` | false | Exempt box on the form |

* Illinois has no filing-status tables. Single, married filing separately and head of household differ from married filing jointly only by the spouse allowance.
* Step 2 lines 6-7 (one extra allowance per $1,000 of deductions) cannot be derived from the wizard and default to none.
* Not applied by default, noted in `assumptions` instead: the IL-W-4 instructions say the exemption "may not be claimed on your Form IL-1040 if your adjusted gross income for the taxable year exceeds $500,000" (married filing jointly) "or $250,000 for all other returns". IL-700-T does not alter the withholding formula for this, and the form leaves it to the employee to file a new certificate. When annualized wages exceed the limit the module keeps the allowances and adds a note. A reviewer who wants zero allowances above the limit can pass `certificate: { basicAllowances: 0, additionalAllowances: 0 }`.
* No certificate on file: the IL-W-4 instructions say the employer "must withhold Illinois Income Tax on the entire amount of your compensation, without allowing any exemptions". Pass `certificate: { basicAllowances: 0, additionalAllowances: 0 }` for that case; the wizard default assumes a certificate that claims what the employee is entitled to.

## Tests (`tests/states/IL.test.js`, 20 tests)

* Both official worked examples ($32.13 and $8.38).
* 160 cells of the printed tables, each matched to the cent at the bracket midpoint: Weekly ($0-$2, $300-$302, $498-$500, "$500 or more"), Bi-weekly ($500-$525, $995-$1,000, "$1,000 or more"), Semi-monthly ($995-$1,000, "$1,000 or more"), Monthly ($900-$1,020), Daily ($98-$100, "$100 or more").
* The five printed Line 2 subtraction amounts.
* High wages through the "in excess of ... plus" lines, low wages, zero wages, annual/semiannual/quarterly periods, Line 3, exempt.
* Five wizard-only tests (single, married filing jointly with dependents, head of household with an age-65/blind exemption, married filing separately, income above the exemption limit).

`node --test tests/states/IL.test.js` and `node scripts/check-state-module.js IL` both pass.

## Cross-check

* USDA NFC bulletin NFC-26-1784121339 (July 16, 2026): annual wages less $2,925 x exemptions less $1,000 x additional exemptions, x 4.95%, divided by pay dates. Same numbers; algebraically the same as the automated payroll method without intermediate rounding. NFC states that the basic amount changed from $2,850 to $2,925.
* Illinois Comptroller Payroll Bulletin 1-26: exemption "increased from $2,850 to $2,925 for the 2026 tax year", rate "remains at 4.95%", per-period amounts bi-weekly $112.50, semi-monthly $121.88, monthly $243.75. No disagreement.

## Mid-year changes in 2026

None found. On 2026-11-29 the current-year page still served the R-12/25 booklet and described it as effective January 1 to December 31, 2026.

## How the numbers were read, and what could not be verified

* The session's web tool returns a model-written answer about each document, not the file. Numbers were therefore read by asking for specific values, then checked arithmetically: every table cell used in the tests equals the stated formula at the bracket midpoint, which would not happen if a rate or allowance value had been misread.
* The reader's text of the PDF stops near 49,700 characters, part-way through the Monthly table (last row read: $1,010-$1,020). The Monthly table's closing "or more" line was not read.
* Page numbers were reported by the reader from the footers and were not checked a second way.
* Publications 130 and 131 (who must withhold, supplemental payments) were not read. The module applies the same formula to the whole period's wages (aggregate method), as the contract specifies.
* Web search was unavailable for the last part of the session (shared limit reached), so no search was made for Illinois legislation enacted in 2026 that would change the rate or exemption for 2027.

## 2027 status

* **Not published.** On 2026-11-29 the Department of Revenue's withholding forms page listed only 2025 and 2026 forms; there is no 2027 IL-700-T and no announcement of 2027 withholding values (source 3).
* The 2026 booklet carries revision R-12/25, i.e. it was issued in December 2025 for January 1, 2026. The 2027 booklet should be expected in December 2026.
* The Line 1 allowance rose from $2,850 (2025) to $2,925 (2026), so the 2026 value must not be assumed for 2027. For 2026 the rate "remains at 4.95%" (source 6) and the bulletins name no other change. Whether the rate or either allowance changes for 2027 was not established.
* No `2027.js` was written. When the 2027 booklet appears: copy `2026.js`, update `basicAllowance` (and anything else the booklet changes), and add the booklet's new example and a few table rows to the tests.
