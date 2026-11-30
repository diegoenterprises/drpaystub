# Connecticut (CT) - state income tax withholding, wages paid in 2026

Status: **DONE for 2026.** No 2027 pack: DRS had not published 2027 rules as of 2026-11-29.

Files: `services/tax-engine/states/CT/formula.js`, `services/tax-engine/states/CT/2026.js`,
`tests/states/CT.test.js`.

## Sources (all fetched 2026-11-29)

| # | Document | Publisher | Revision | Used for |
|---|----------|-----------|----------|----------|
| 1 | [TPG-211, 2026 Withholding Calculation Rules](https://portal.ct.gov/-/media/drs/forms/2025/wth/tpg-211_1225.pdf) | CT Department of Revenue Services (DRS) | Rev. 12/25, "Effective January 1, 2026", 6 pages | Steps 1-16 (p. 1), Table A (p. 2), Table B (p. 3), Table C (p. 4), Table D (p. 5), Table E (p. 6). Every number in the rule pack. |
| 2 | [IP 2026(1), Connecticut Employer's Tax Guide - Circular CT](https://portal.ct.gov/-/media/drs/publications/pubsip/2026/ip-2026-1.pdf) | DRS | Issued 12/12/2025, effective January 1, 2026, replaces IP 2025(1) | "How to Use the Withholding Tables"; no CT-W4 on file = flat 6.99% (p. 10); Examples 8-10 (pp. 11-12); reprint of TPG-211 Tables A-C (second reading of those tables). |
| 3 | [Form CT-W4, Employee's Withholding Certificate](https://portal.ct.gov/-/media/drs/forms/2026/wth/ct-w4_1225fillable.pdf) | DRS | Rev. 12/25, "Effective January 1, 2026" | Withholding codes A-F by filing status, Lines 1-3. Text read from the same form as posted at [ctd.uscourts.gov](https://ctd.uscourts.gov/sites/default/files/2026-CT-W-4.pdf), because the DRS fillable PDF extracts out of order. |
| 4 | [2026 Withholding Tax Tables](https://portal.ct.gov/-/media/drs/forms/2025/wth/2026-withholding-tables.pdf) | DRS | Effective January 1, 2026 | Listed on the DRS forms page. **The PDF has no text layer**, so its rows could not be read with the tools available. |
| 5 | [2024 Withholding Tables](https://portal.ct.gov/-/media/drs/forms/2024/wth/2024-withholding-tables.pdf) | DRS | Effective January 1, 2024 | Text-readable edition of the same wage-bracket tables. Spot values for tests (see "Verification"). |
| 6 | [DRS Withholding Forms page](https://portal.ct.gov/DRS/DRS-Forms/Current-Year-Forms/Withholding-Forms) | DRS | Current-year page | Lists the 2026 documents above (all Rev. 12/2025). No 2027 withholding document listed. |
| 7 | [Connecticut State Income Tax Withholding, NFC-24-1712697342](https://help.nfc.usda.gov/bulletins/2024/1712697342.htm) | USDA National Finance Center | Published July 8, 2024. Still the current CT formula on the [NFC tax map](https://help.nfc.usda.gov/systems/taxes/) (reviewed September 23, 2026) | Cross-check only: code meanings, Table B brackets, table maximums. |
| 8 | [2026 Acts Affecting Taxes, 2026-R-0076](https://prdext3.cga.ct.gov/olr/Documents/year/AA/2026AA-0076_2026%20Acts%20Affecting%20Taxes.pdf) | CT Office of Legislative Research | June 16, 2026 | 2027 status. |
| 9 | [2026 Connecticut State Tax Developments](https://portal.ct.gov/drs/miscellaneous-taxes/other-tax-page/state-tax-developments/2026-developments) | DRS | Undated | 2027 status. |

TPG-211 (Rev. 12/25) states: "The 2026 withholding calculation rules and 2026 withholding
tables are unchanged from 2025." It also states: "There is no percentage method available to
determine Connecticut wage withholding."

## Formula (TPG-211 Steps 1-16)

1. Wages for the pay period.
2. Number of pay periods in the year.
3. Annualized salary = Step 1 x Step 2.
4. Withholding code from Form CT-W4 Line 1 (A, B, C, D, E or F).
5. Personal exemption from **Table A**, by annualized salary and code. Code D: $0.
6. Annualized taxable income = Step 3 - Step 5. If zero or less, withholding is zero (go to Step 14).
7. Initial tax from **Table B**, by taxable income. Groupings: "A, D, or F", "B", "C".
   Rates 2%, 4.5%, 5.5%, 6%, 6.5%, 6.9%, 6.99%.
8. 2% tax rate phase-out add-back from **Table C**, by annualized salary. Groupings: "A or D", "B", "C", "F".
9. Tax recapture from **Table D**, by annualized salary. Groupings: "A, D, or F", "B", "C".
10. Step 7 + Step 8 + Step 9.
11. Personal tax credit decimal from **Table E**, by annualized salary and code. Code D: 0.00.
12. Step 10 x (1.00 - Step 11).
13. Divide by the number of pay periods.
14. Add Form CT-W4 Line 2 (additional withholding per pay period).
15. Subtract Form CT-W4 Line 3 (reduced withholding per pay period).
16. The result cannot be less than zero.

Table bounds are printed as "more than X, less than or equal to Y". The rule pack keeps each row as
`{ over, upTo, ... }` and the formula picks the first row whose `upTo` is not below the amount.

Table sizes as printed: Table A 13 / 20 / 25 / 16 rows for codes A / B / C / F. Table C 11 rows per
grouping. Table D 50 rows per grouping. Table E 28 rows per code.

Other rules implemented:

* Code E: no withholding.
* No Form CT-W4 on file (`certificate.noCertificateOnFile: true`): flat 6.99% of the period wages,
  "without allowance for exemption" (IP 2026(1) p. 10 and the CT-W4 employer instructions).
* Rounding: TPG-211 has no rounding rule. The DRS wage-bracket tables print dollars and cents. The
  module rounds the Step 13 amount to the nearest cent, half up.

## Default certificate (wizard facts only)

Form CT-W4 (Rev. 12/25) assigns a code from the filing status and the expected income. Mapping used:

| Wizard filing status | Code | CT-W4 statement that applies |
|----------------------|------|------------------------------|
| `single` | **F** | Single: "My expected annual gross income is greater than $15,000." |
| `marriedJoint` | **C** | Married Filing Jointly: "My spouse is not employed and our expected combined annual gross income is greater than $24,000." This is the contract's default household (one job). |
| `marriedSeparate` | **A** | Married Filing Separately: "My expected annual gross income is greater than $12,000." |
| `headOfHousehold` | **B** | Head of Household: "My expected annual gross income is greater than $19,000." |

Notes on the mapping:

* Each status also has a code E line for income at or below $15,000 / $24,000 / $12,000 / $19,000.
  The module does not switch to E. Codes F / C / A / B already give zero at those incomes, because
  the Table A exemption equals those same amounts.
* A married couple with two earners would use code A (combined income $100,500 or less) or code D
  (over $100,500). Both withhold more than code C. Pass `certificate.withholdingCode` to use them.
* Form CT-W4 has no line for dependents and none for age 65 or blindness. `dependents` and
  `age65OrBlindCount` do not change Connecticut withholding. The module says so in `assumptions`.
* Qualifying surviving spouse is not a wizard status. The form's block with the $24,000 threshold
  and code C is read as that status (heading position inferred, the PDF text extracts out of order).

Certificate keys: `withholdingCode`, `additionalWithholdingCents` (Line 2),
`reducedWithholdingCents` (Line 3), `noCertificateOnFile`, `exempt`.

## Verification

31 tests in `tests/states/CT.test.js`.

* **Official 2026 examples (IP 2026(1), pp. 11-12).** Example 8: code F, $700 weekly, $17.65.
  Example 9: code A, $1,000 weekly, $39.97. Example 10: code B, $2,300 biweekly, $78.82. All three
  reproduced to the cent.
* **Wage-bracket table rows.** 12 weekly rows, 60 printed amounts across codes A, B, C, D and F, all
  reproduced to the cent. Rows run from $0-$19 to $1,500-$1,519 weekly. One bi-weekly row
  ($2,269-$2,307): the two amounts readable on it ($100.84, $88.16) are reproduced as codes A / D
  and F. The bi-weekly table text extracts out of order, so those code columns are inferred.
* **How the DRS tables are built** (found while matching them): each row is "Greater Than" x,
  "Less Than Or Equal To" y. The printed amount is the TPG-211 result at the midpoint of the printed
  bounds. Example 8 reads $17.65 from the row $692-$701 (midpoint $696.50). The exact TPG-211
  result for $700.00 is $17.79. The module computes the exact result for the actual wage.
* **Second readings.** Tables A, B and C were read twice (TPG-211 and the reprint inside
  IP 2026(1)) with identical results. Tables D and E were read twice from TPG-211 with identical
  results. Table D steps match the fixed step pattern ($25 / $90 / $50 per $5,000 for A, D, F and
  the scaled patterns for B and C). The NFC bulletin gives the same Table B brackets and the same
  table maximums ($250 / $400 / $500 add-back, $3,400 / $5,320 / $6,800 recapture).
* 5 tests work Steps 5-13 by hand for wages above $100,000, where Table D applies. They are
  marked as hand computations, not official examples.

## Not verified / open points

1. **2026 wage-bracket PDF has no text layer.** Table rows in the tests come from the 2024 edition.
   Support for using them: TPG-211 says 2026 is unchanged from 2025. Examples 8 and 9 in
   IP 2026(1) equal the 2024 edition's printed amounts for the same rows and codes. NFC still lists
   its 2024 bulletin as the current formula. A direct DRS statement that 2025 was unchanged from
   2024 was not fetched. A probe of the expected path for a 2027 TPG-211 returned "page not found".
2. **No official value above about $100,500 a year.** The DRS tables stop at $1,932 weekly /
   $3,865 bi-weekly. Table D (recapture) is therefore verified by double reading and by its step
   pattern, not by a printed withholding amount.
3. **Half-cent ties.** One semi-monthly amount in the 2024 table text ($201.53) appears to be an
   exact $201.535 tie printed rounded down. The text of that table extracts out of order, so the row
   could not be confirmed. The module rounds half up. A one-cent difference on exact ties is possible.
4. The weekly table's header text extracts out of order. The column order A, B, C, D, F is the order
   printed in the semi-monthly and monthly headers, and all 60 weekly amounts match only in that
   order.
5. The CT-W4 column layout extracts out of order. The code for each status was confirmed three
   ways: the letter printed beside each statement, the $12,000 / $15,000 / $19,000 / $24,000
   thresholds (equal to the Table A exemptions for A / F / B / C), and the NFC code descriptions.

## Mid-year changes in 2026

None found. The DRS forms page still lists TPG-211 Rev. 12/25 as the 2026 rules. The 2026 change
noted by DRS (suspension of withholding on certain pension lump-sum distributions) does not affect
wages.

## 2027 status

* **2027 withholding guidance: not published as of 2026-11-29.** The
  [DRS Withholding Forms page](https://portal.ct.gov/DRS/DRS-Forms/Current-Year-Forms/Withholding-Forms)
  lists only 2026 documents. No `2027.js` was written.
* **Enacted changes for 2027: none to rates, brackets, exemptions, the phase-out, recapture or
  the personal credit.** The OLR report
  [2026 Acts Affecting Taxes](https://prdext3.cga.ct.gov/olr/Documents/year/AA/2026AA-0076_2026%20Acts%20Affecting%20Taxes.pdf)
  (June 16, 2026) lists no such change. Items it does list: new subtractions (honor guard pay 2026,
  National Guard active service pay 2027, Public Health Service retirement pay 2026), a family
  caregiver credit from 2027, and a one-year extension through December 31, 2027 of the suspension
  of withholding on pension lump-sum distributions (PA 26-130 section 18). The
  [DRS 2026 developments page](https://portal.ct.gov/drs/miscellaneous-taxes/other-tax-page/state-tax-developments/2026-developments)
  shows the same picture.
* Not checked: any special session after June 16, 2026.
* **Publication timing.** DRS issues TPG-211 each December (file names `tpg-211_1222`, `tpg-211_1223`,
  `tpg-211_1225` for the 2023, 2024 and 2026 rules).
  IP 2026(1) was issued 12/12/2025. Inference: the rules did not change from 2025 to 2026 and no
  change is enacted for 2027, so an unchanged 2027 TPG-211 is likely. Confirm against the 2027
  document before creating `2027.js`.
