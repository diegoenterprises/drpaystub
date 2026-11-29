# Oklahoma (OK) state income tax withholding: certification notes

Status: DONE. Researched and implemented 2026-11-29.

## Sources

All fetched on 2026-11-29.

| # | Document | Publisher | Revision | Used for |
|---|----------|-----------|----------|----------|
| 1 | [Packet OW-2: 2026 Oklahoma Income Tax Withholding Tables](https://oklahoma.gov/content/dam/ok/en/tax/documents/resources/publications/businesses/withholding-tables/WHTables-2026.pdf) | Oklahoma Tax Commission | Revised 11-2025, "Effective Date: January 1, 2026", 20 pages | Every number in the pack. p. 6: allowance amounts, rounding, table choice. p. 7: percentage formula example. pp. 8-9: percentage tables. pp. 10-19: wage bracket tables |
| 2 | [Form OK-W-4, Employee's State Withholding Allowance Certificate](https://oklahoma.gov/content/dam/ok/en/tax/documents/forms/businesses/general/OK-W-4.pdf) | Oklahoma Tax Commission | Revised 3-2021 | Filing status boxes and allowance lines |
| 3 | [Publications page (OW-2 list)](https://oklahoma.gov/tax/reporting-resources/publications.html?q=OW2) | Oklahoma Tax Commission | Viewed 2026-11-29 | Lists the 2026 packet as the newest. No 2027 packet |
| 4 | [2025 Summary of Tax Legislation](https://oklahoma.gov/content/dam/ok/en/tax/documents/resources/publications/legislation/2025LegislativeUpdate.pdf) | Oklahoma Tax Commission | 2025 | HB 2764: 2026 rates and the rate-reduction mechanism |
| 5 | [2026 Summary of Tax Legislation](https://oklahoma.gov/content/dam/ok/en/tax/documents/resources/publications/legislation/2026LegislativeUpdate.pdf) | Oklahoma Tax Commission | 2026 | No individual rate, bracket, standard deduction or withholding change listed |
| 6 | [Oklahoma State Income Tax Withholding, NFC-26-1773324603](https://help.nfc.usda.gov/bulletins/2026/1773324603.htm) | USDA National Finance Center | Published March 13, 2026 | Cross-check of the annual tables, $1,000 allowance and whole-dollar rounding |

## What changed for 2026

HB 2764 (2025), effective for tax year 2026 and later, set a zero bracket and three rates
(source 4):

| Single and married filing separately | Married joint, head of household, surviving spouse | Rate |
|--------------------------------------|-----------------------------------------------------|------|
| $0 to $3,750 | $0 to $7,500 | 0% |
| $3,751 to $4,900 | $7,501 to $9,800 | 2.5% |
| $4,901 to $7,200 | $9,801 to $14,400 | 3.5% |
| $7,201 and above | $14,401 and above | 4.5% |

The 2026 packet reflects it. The annual withholding tables start at $10,100 (single) and $20,200
(married), which equals the first taxed dollar above ($3,750 and $7,500) plus the standard
deduction shown on Form OK-W-4 ($6,350 and $12,700). The packet does not state that the standard
deduction is built in. That reading is an inference from the arithmetic.

There was no mid-year revision in 2026. One rule pack covers the whole year.

## Formula (percentage formula, Packet OW-2 pp. 6-9)

1. Multiply the withholding allowance amount for the payroll frequency by the number of
   allowances claimed on Form OK-W-4.
2. Subtract that from the gross payment for the period. This is the net payment amount.
3. Find the row of the percentage table for the payroll frequency and marital status
   ("Over ... but less than ..."). Withholding = base amount + rate x (net amount - "over" amount).
4. Round to the nearest whole dollar: drop amounts under 50 cents, raise 50 to 99 cents.

Official example (p. 7): $1,825.00 semi-monthly, married, 2 allowances. $41.67 x 2 = $83.34.
$1,825.00 - $83.34 = $1,741.66. $1,741.66 - $1,129.00 = $612.66. $612.66 x 4.5% = $27.57, plus
$9.10 = $36.67, "which must be rounded to $37.00".

The packet prints its own table and allowance amount for each payroll frequency. The module uses
those per-period numbers as printed and does not annualize. All eight contract frequencies are
covered by the packet.

| Payroll (periods) | Allowance | Single: over / rate rows | Married: over / rate rows |
|-------------------|-----------|--------------------------|---------------------------|
| Weekly (52) | $19.23 | $194: 2.5%. $216: $0.55 + 3.5%. $261: $2.10 + 4.5% | $388: 2.5%. $433: $1.11 + 3.5%. $521: $4.20 + 4.5% |
| Bi-Weekly (26) | $38.46 | $388: 2.5%. $433: $1.11 + 3.5%. $521: $4.20 + 4.5% | $777: 2.5%. $865: $2.21 + 3.5%. $1,042: $8.40 + 4.5% |
| Semi-Monthly (24) | $41.67 | $421: 2.5%. $469: $1.20 + 3.5%. $565: $4.55 + 4.5% | $842: 2.5%. $938: $2.40 + 3.5%. $1,129: $9.10 + 4.5% |
| Monthly (12) | $83.33 | $842: 2.5%. $938: $2.40 + 3.5%. $1,129: $9.10 + 4.5% | $1,683: 2.5%. $1,875: $4.79 + 3.5%. $2,258: $18.21 + 4.5% |
| Quarterly (4) | $250.00 | $2,525: 2.5%. $2,813: $7.19 + 3.5%. $3,388: $27.31 + 4.5% | $5,050: 2.5%. $5,625: $14.38 + 3.5%. $6,775: $54.63 + 4.5% |
| Semi-Annual (2) | $500.00 | $5,050: 2.5%. $5,625: $14.38 + 3.5%. $6,775: $54.63 + 4.5% | $10,100: 2.5%. $11,250: $28.75 + 3.5%. $13,550: $109.25 + 4.5% |
| Annual (1) | $1,000.00 | $10,100: 2.5%. $11,250: $28.75 + 3.5%. $13,550: $109.25 + 4.5% | $20,200: 2.5%. $22,500: $57.50 + 3.5%. $27,100: $218.50 + 4.5% |
| Daily or Miscellaneous (260) | $3.85 | $39: 2.5%. $43: $0.11 + 3.5%. $52: $0.42 + 4.5% | $78: 2.5%. $87: $0.22 + 3.5%. $104: $0.84 + 4.5% |

Additional withholding (OK-W-4 line 6) is added after rounding. An exempt employee (lines 7 to 9)
withholds zero.

## Default certificate mapping (wizard facts to Form OK-W-4)

Form OK-W-4 has three boxes: Single, Married, and "Married, but withhold at higher Single rate".
Allowance lines: 1 yourself, 2 your spouse (enter 1 only if the spouse does not work), 3 dependents,
4 additional allowances for itemized deductions, 5 total.

| Wizard filing status | Table | Allowances |
|----------------------|-------|------------|
| single | Single | 1 + dependents |
| marriedJoint | Married | 2 + dependents (spouse assumed not to work, the contract's one-job default) |
| marriedSeparate | Single ("Married, but withhold at higher Single rate") | 1 + dependents |
| headOfHousehold | Single (the form has no head-of-household box) | 1 + dependents |

- Packet p. 6: an employee who elects "Married, but withhold at higher Single rate" uses the Single
  Persons table.
- Married filing separately is mapped to the Single table because Oklahoma taxes single and
  married-separate filers on the same brackets (source 4).
- The NFC bulletin labels the single table "Single or Head of Household" (source 6).
- Form OK-W-4 has no age-65 or blind allowance. `age65OrBlindCount` does not change the result.
- Certificate keys: `withholdingTable` ("single" or "married"), `allowances`,
  `additionalWithholdingCents`, `exempt`.

## Verification performed

- `tests/states/OK.test.js`: 61 tests.
- The packet example reproduces to the cent before rounding ($36.6697) and to $37.00 after.
- 50 wage bracket rows (weekly, bi-weekly, semi-monthly, monthly, daily, single and married) are
  reproduced by running the percentage formula at the middle of each wage range for 0 to 10
  allowances: 550 cells, 547 identical.
- Quarterly, semi-annual and annual tables are tested with hand-worked cases.
- The annual tables match the NFC bulletin (source 6).
- Every per-period threshold and base amount equals the annual figure divided by the number of
  periods and rounded (thresholds to the dollar, base amounts to the cent). That check also fixed
  the heading of six table blocks whose headings were out of order in the extracted PDF text
  (weekly, bi-weekly, quarterly, semi-annual, annual and daily Single).

## Items a reviewer must know

1. **Three wage bracket cells differ by $1 from the percentage formula.** Semi-monthly Single,
   row 1,201 to 1,221, 7 allowances (table $21, formula $20.49 rounds to $20). Semi-monthly Married,
   row 1,142 to 1,162, 6 allowances (table $2, formula $1.4995 rounds to $1). Semi-monthly Married,
   row 1,542 to 1,562, 3 allowances (table $22, formula $22.51 rounds to $23). Each is within one
   cent of a 50-cent rounding point. The three rows were re-read from the packet and are printed
   as stated. The packet offers the two methods as alternatives ("There are two methods you may
   use"). The module follows the percentage formula with the per-period numbers the packet prints,
   exactly as the packet's own example does ($41.67, $1,129.00, $9.10).
   For reference: annualizing the middle of each wage range, subtracting $1,000 per allowance,
   applying the annual table and dividing by the pay periods reproduces 549 of the 550 cells (all
   but the $22 cell). The wage bracket grid therefore appears to be built from unrounded annual
   figures, which is why it can differ by $1 from the per-period percentage tables at a rounding
   point. NFC uses that annualized form (source 6).
2. The percentage tables say "Over ... but less than ...". A wage exactly on a threshold is treated
   as belonging to the lower row. Both rows give the same figure there to within 3 cents.
3. The packet does not say what to withhold when no OK-W-4 is on file. The wizard default assumes
   the employee filed one.
4. Nonresidents: wages of a nonresident are excluded only when Oklahoma wages are $300 or less in a
   calendar quarter (packet general instructions, and OTC Letter Ruling 25-007 as reported in
   [EY Tax News 2026-1289](https://taxnews.ey.com/news/2026-1289)). The module assumes a resident
   working in Oklahoma.
5. The packet has no supplemental wage rule. The contract treats all pay by the aggregate method.

## 2027 status

- The 2027 Packet OW-2 is not published as of 2026-11-29. The Tax Commission's publications page
  lists 2026 as the newest packet (source 3). No `2027.js` was written.
- Timing: the 2026 packet is marked "Revised 11-2025", so the next packet normally appears in
  November or December.
- Enacted changes for 2027: none found. The Tax Commission's 2026 Summary of Tax Legislation lists
  no individual rate, bracket, standard deduction or withholding change (source 5). It says it is
  not a complete list.
- Open point: HB 2764 also created a rate-reduction mechanism (62 O.S. 34.103). The State Board of
  Equalization reviews revenue conditions each December and certifies in February. When the
  conditions are met all rates fall by 0.25 percentage point (source 4). The summary does not say
  which tax year is the first that can be reduced, and the statute text could not be fetched. Check
  the 2027 packet when it appears rather than carrying the 2026 tables forward.
