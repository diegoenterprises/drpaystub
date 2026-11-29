# Idaho (ID) state income tax withholding: certification notes

Status: DONE for wages paid in 2026, as two rule packs (Idaho revised its tables in July 2026).
No 2027 pack (nothing published for 2027). Researched 2026-11-29. Every number in
`services/tax-engine/states/ID/2026.js` was read from a document fetched that day.

## Sources

| # | Document | Publisher | Revision | URL | Used for |
|---|----------|-----------|----------|-----|----------|
| 1 | Table for Percentage Computation Method of Withholding (EPB00744) | Idaho State Tax Commission | 07-23-2026 (3 pages) | https://tax.idaho.gov/wp-content/uploads/pubs/EPB00744/EPB00744_07-23-2026.pdf | Pack 2 charts: 5.3% over the printed amount for each payroll period, single (including head of household) and married. |
| 2 | Table for Wage Bracket Method of Withholding (EPB00745) | Idaho State Tax Commission | 07-23-2026 (24 pages) | https://tax.idaho.gov/wp-content/uploads/pubs/EPB00745/EPB00745_07-23-2026.pdf | Pack 2 test values (biweekly, monthly, weekly). |
| 3 | Computing Withholding (web guide) | Idaho State Tax Commission | Last updated July 29, 2026 | https://tax.idaho.gov/taxes/income-tax/withholding/computing/ | The three official methods, rounding, two worked examples, the Idaho Child Tax Credit Allowance Table (ICTCAT) now at $0. |
| 4 | "Withholding tables updated for 2026" news release | Idaho State Tax Commission | Friday July 31, 2026 | https://tax.idaho.gov/pressrelease/withholding-tables-updated-for-2026/ | Effective date of pack 2, no recalculation of earlier 2026 pay. |
| 5 | Table for Percentage Computation Method of Withholding (EPB00744) | Idaho State Tax Commission | 04-28-2025 (3 pages) | https://tax.idaho.gov/wp-content/uploads/pubs/EPB00744/EPB00744_04-28-2025.pdf | Pack 1 charts. |
| 6 | Table for Wage Bracket Method of Withholding (EPB00745) | Idaho State Tax Commission | 04-28-2025 (24 pages) | https://tax.idaho.gov/wp-content/uploads/pubs/EPB00745/EPB00745_04-28-2025.pdf | Pack 1 test values, allowance columns 0 to 10. |
| 7 | Form ID W-4, Employee's Withholding Allowance Certificate (EFO00307) | Idaho State Tax Commission | 04-28-2025 (still the current form) | https://tax.idaho.gov/wp-content/uploads/forms/EFO00307/EFO00307_04-28-2025.pdf | Withholding status A / B / C, line 1 allowances, worksheet figures 5.3%, $15,000, $3,868. |
| 8 | "Withholding tables updated for 2025" news release | Idaho State Tax Commission | May 1, 2025 | https://tax.idaho.gov/?p=213135 | Origin of the tables in force on January 1, 2026. |
| 9 | Idaho Code 63-3024 (income tax rate) | Idaho Legislature | Last amended 2025, ch. 13, sec. 3 | https://legislature.idaho.gov/statutesrules/idstat/title63/t63ch30/sect63-3024/ | 5.3% rate, no 2026 amendment. |
| 10 | Idaho Code 63-3029L (child tax credit) | Idaho Legislature | Last amended 2020, ch. 271, sec. 3 | https://legislature.idaho.gov/statutesrules/idstat/title63/t63ch30/sect63-3029l/ | $205 credit for taxable years beginning before January 1, 2026. |
| 11 | Withholding Guides (list of current publications) | Idaho State Tax Commission | Lists EPB00744 and EPB00745 dated 07-23-2026 | https://tax.idaho.gov/taxes/income-tax/withholding/withholding-guides/ | Confirms the editions in force on 2026-11-29. EPB00006 is not listed. |
| 12 | Idaho State Income Tax Withholding, NFC-25-1747930413 and NFC-26-1786997961 | USDA National Finance Center | June 18, 2025 (pay period 10, 2025) and September 23, 2026 (pay period 17, 2026) | https://help.nfc.usda.gov/bulletins/2025/1747930413.htm and https://help.nfc.usda.gov/bulletins/2026/1786997961.htm | Cross-check only. |
| 13 | EY payroll chart of state withholding table revision dates (January 9, 2026) and EY alert 2026-1829, "Idaho issues revised income tax withholding tables, formula for immediate use" (August 26, 2026) | Ernst & Young (third party) | January 9, 2026 and August 26, 2026 | https://taxnews.ey.com/news/2026-0153-2026-state-supplemental-flat-tax-and-highest-income-tax-withholding-rates-with-hyperlinks-to-the-latest-withholding-tables-instructions and https://taxnews.ey.com/news/2026-1829-idaho-issues-revised-income-tax-withholding-tables-formula-for-immediate-use | Secondary evidence on which edition was in force when. No number is taken from it. |

"A Guide to Idaho Income Tax Withholding" (EPB00006), named in the assignment, is no longer on the
Tax Commission's Withholding Guides page. Its content now lives in the web guide (source 3) and
the two table publications (EPB00744, EPB00745), which are the documents the Commission links
from its 2025 and 2026 news releases.

## Did Idaho change anything during 2026?

Yes, once. The rate did not change.

* **Rate: 5.3% all year.** Idaho Code 63-3024 sets 5.3% (last amended 2025, ch. 13, sec. 3).
  The statute page shows no 2026 amendment (source 9).
* **January 1 to July 30, 2026 (pack 1):** the tables dated 04-28-2025, issued May 1, 2025, were
  still in force. Zero bracket $15,000 single / $30,000 married a year. One withholding
  allowance worth $3,868 a year ($205 child tax credit divided by 5.3%). That no other edition
  came in between rests on three things: the release of July 31, 2026 is the one titled
  "Withholding tables updated for 2026"; a third-party chart dated January 9, 2026 lists Idaho's last table revision as
  4-28-25 (source 13); and the same firm's alert of August 26, 2026 describes the July change as
  raising the thresholds from $15,000 and $30,000 (source 13).
* **From July 31, 2026 (pack 2):** tables dated 07-23-2026. Zero bracket $16,100 single / $32,200
  married. One withholding allowance worth $0, because "The Idaho Child Tax Credit has sunsetted
  per Idaho Code section 63-3029L" (sources 3, 4). The news release: "You don't need to adjust
  withholding back to the beginning of the year, but you should use the revised tables going
  forward."

### Why pack 2 starts on 2026-07-31

The tables carry the footer date 07-23-2026, the web guide was updated July 29, 2026, and the
Commission announced them on Friday July 31, 2026 with the instruction to use them "going
forward". The pack uses the announcement date as the first payment date. A reviewer who prefers
the document date can change `effectiveFrom` to `2026-07-23`. Only pay dates of July 23-30, 2026
are affected.

## Formula in plain steps

The Commission publishes three methods (source 3): Percentage Computation (EPB00744), Annualized
Wage (annual tables), Wage Bracket (EPB00745). For the first two the guide says "Round to the
nearest whole dollar." The wage-bracket table is printed in whole dollars.

**Percentage Computation** (used whenever EPB00744 prints a chart for the payroll period):

1. Wages for the period, minus the number of Idaho withholding allowances times one allowance
   from the ICTCAT for that period.
2. Choose the chart for the withholding status: "Single persons (including head of household)"
   or "Married persons".
3. Tax = 5.3% of the amount over the chart amount. Nothing below it.
4. Round to the nearest whole dollar. Add Form ID W-4 line 2 additional withholding.

**Annualized Wage** (used for quarterly and semiannual payrolls, which EPB00744 does not print,
and in pack 1 whenever allowances are claimed, see below):

1. Wages for the period times the number of pay periods.
2. Minus the allowances times one annual allowance.
3. Tax = 5.3% of the amount over the annual chart amount.
4. Divide by the number of pay periods and round to the nearest whole dollar.

### Chart amounts in the rule packs (5.3% of the amount over ...)

| Payroll period | Pack 1 (04-28-2025) single / married | Pack 2 (07-23-2026) single / married |
|---|---|---|
| Annual | 15,000 / 30,000 | 16,100 / 32,200 |
| Monthly | 1,250 / 2,500 | 1,342 / 2,683 |
| Semimonthly | 625 / 1,250 | 671 / 1,342 |
| Biweekly | 577 / 1,154 | 619 / 1,238 |
| Weekly | 288 / 577 | 310 / 619 |
| Daily or miscellaneous | 58 / 115 | 62 / 124 |
| One allowance, annual | 3,868 | 0 |

### Pack 1 allowances: why the Annualized Wage method

The per-period value of one allowance is listed in the ICTCAT on the "Computing Withholding" web
page (the table publications only point to it). Since July 29, 2026 that page shows $0.00, and
the earlier per-period amounts are no longer published. The annual value, $3,868, is printed on Form ID W-4 (04-28-2025,
worksheet line 6) and in the NFC bulletin of June 18, 2025. Rather than derive per-period
amounts, pack 1 uses the Commission's own Annualized Wage method whenever allowances are claimed,
and the printed period chart when none are claimed. The 04-28-2025 wage-bracket table confirms
the result: all 143 cells tested (13 rows by 11 columns, 130 of them with allowances) match to
the dollar.

## Default certificate mapping (wizard facts only)

Form ID W-4 (source 7):

| Wizard filing status | Form ID W-4 withholding status | Chart |
|---|---|---|
| single | A, Single | single |
| headOfHousehold | A, Single (the form sends head of household filers to A) | single |
| marriedJoint | B, Married (married filing jointly with one job, spouse does not work) | married |
| marriedSeparate | C, Married, but withhold at Single rate (the form sends married filing separately to C) | single |

* Line 1 allowances = number of dependents (the form counts children in the household age 16 or
  under), plus 2 for head of household (the form tells head of household filers to add 2 to the
  number of qualifying children). The form allows no allowance for the employee or the spouse.
  The wizard does not collect ages, so each dependent is counted as a qualifying child. This
  matters only in pack 1. In pack 2 allowances are worth $0.
* Age 65 / blind: Form ID W-4 has no allowance for it. Nothing applied.
* `marriedJoint` follows the contract default (one job in the household). When both spouses work
  the form directs status C. Pass `certificate: { stateFilingStatus: "marriedWithholdAtSingleRate" }`.
* No additional withholding (line 2), not exempt.

Certificate keys accepted: `stateFilingStatus` ("single", "married",
"marriedWithholdAtSingleRate"), `allowances`, `additionalWithholdingCents`, `exempt`.

## Verification

`tests/states/ID.test.js`, 22 tests:

* both worked examples of the web guide (unmarried, $1,212 biweekly, 4 allowances: $31; married,
  $1,000 weekly, 4 allowances: $20 a week);
* 21 rows of the 07-23-2026 wage-bracket table (biweekly, monthly, weekly; single and married),
  the biweekly rows across all 11 allowance columns, plus the two printed zero ranges;
* 13 rows of the 04-28-2025 wage-bracket table across all 11 allowance columns;
* every printed chart of both EPB00744 editions (annual, monthly, semimonthly, biweekly, weekly,
  daily) at and above the chart amount;
* the NFC annualized formula with $3,868 per allowance;
* quarterly and semiannual annualization, status C, exemption, line 2 additional withholding;
* five wizard-only tests pinning the default mapping in both packs.

`node --test tests/states/ID.test.js` and `node scripts/check-state-module.js ID` both pass.

## Not verified / open questions

1. The web guide's Annualized Wage example prints "5.3% of the amount over $32,000 ... $1,060"
   for a married employee with $52,000 of annual wages. EPB00744 (07-23-2026) prints $32,200 for
   the married annual chart, the NFC bulletin gives $32,200, and every other married chart amount
   is $32,200 divided by the pay periods. The rule pack uses $32,200. The example's final answer,
   $20 a week, is the same either way and the test asserts it.
2. EPB00744 and EPB00745 still carry the column heading "If wages after subtracting child tax
   credit allowances are" and still point to the ICTCAT. The web guide states the allowance
   amount is now zero. Every allowance column of the 07-23-2026 wage-bracket table prints the same
   amount, which confirms it.
3. Form ID W-4 is still the 04-28-2025 edition and still describes 2025 (children age 16 or under
   "as of December 31, 2025", $15,000, $3,868). The Commission had not reissued it by 2026-11-29.
4. First payment date of pack 2 (above): 2026-07-31 chosen, 2026-07-23 is the document date.
5. The pre-July per-period ICTCAT amounts were not available from an official page (above).
6. The documents were read through a text-extraction tool, not by eye. The transcriptions were
   checked by reproducing 284 wage-bracket cells and by arithmetic (each period chart
   amount equals the annual amount divided by the pay periods, rounded to the dollar).

## 2027 status

* **2027 withholding tables: not published as of 2026-11-29.** The Withholding Guides page lists
  EPB00744 and EPB00745 dated 07-23-2026 as current (source 11). Idaho does not issue tables on a January
  schedule: "We revise withholding tables as needed, and it's usually partway into a year. When
  we issue a new table, you don't need to adjust withholding back to the beginning of the year.
  Just use the new table going forward." (source 3). The last two editions are dated
  04-28-2025 and 07-23-2026.
* **Enacted changes for 2027: none found.** Idaho Code 63-3024 shows the 5.3% rate with its last
  amendment in 2025 (ch. 13, sec. 3) and no later or future-dated rate (source 9). The child tax
  credit ended with taxable year 2025 (source 10), which the July 2026 tables already reflect.
* **No `ID/2027.js` was written.** No 2027 table exists and no statute fixes the zero-bracket
  amounts for 2027. Until the Commission issues a new table, the 07-23-2026 tables (pack 2) are
  the guidance in force for wages paid in 2027. Whether the engine should carry pack 2 into 2027
  under a `carried-forward` status is a coordinator decision. When a new edition appears, add a
  pack with its `effectiveFrom` date and the 12 chart amounts from EPB00744.
