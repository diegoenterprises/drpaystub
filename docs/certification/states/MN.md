# Minnesota (MN) state income tax withholding

> **VERIFIED 2026-11-30.** Page 34 of the 2026 booklet (Computer Formula) was read directly: $5,300 per allowance, 360 periods for daily pay, round to the nearest dollar, and both Step 5 charts equal the pack.
>
> Single: 5.35% over $4,700; $1,782.09 + 6.80% over $38,010; $6,958.25 + 7.85% over $114,130; $14,315.27 + 9.85% over $207,850. Married: over $14,700; $2,605.45 over $63,400; $12,450.49 over $208,180; $23,789.82 over $352,630.


Status: **DONE for 2026, with one caveat a reviewer must read (page 34 of the booklet was verified through the booklet's own tables, not read directly). No 2027 pack: Minnesota has not published 2027 guidance yet.**
Certified on 2026-11-29. Files: `services/tax-engine/states/MN/formula.js`, `2026.js`, `tests/states/MN.test.js`.

## Sources read in this session

| # | Document | Publisher | Revision | URL | What was read |
|---|----------|-----------|----------|-----|---------------|
| 1 | 2026 Minnesota Income Tax Withholding, Instruction Booklet and Tax Tables ("Start using this booklet Jan. 1, 2026") | Minnesota Department of Revenue | 2026 edition, posted December 2025 | https://www.revenue.state.mn.us/sites/default/files/2025-12/wh-inst-26.pdf | Table of contents, p. 3 What's New, p. 6 forms, p. 7 Determine Amount to Withhold, p. 15 table instructions, tables pp. 16-23 (daily single and married, weekly single and married, every-two-weeks single) and the start of p. 24. The fetch tool returns only the first 72,531 characters of the PDF text, which ends inside the table on p. 24. **The Computer Formula page (p. 34) is listed in the contents but could not be read.** |
| 2 | Minnesota State Income Tax Withholding | USDA National Finance Center | NFC-26-1782924992, published July 17, 2026 (effective Pay Period 13, 2026) | https://help.nfc.usda.gov/bulletins/2026/1782924992.htm | Whole bulletin: formula steps, allowance $5,300 (previously $5,200), Single and Married tables. |
| 3 | Minnesota income tax brackets, standard deduction and dependent exemption amounts for tax year 2026 (press release) | Minnesota Department of Revenue | December 16, 2025 | https://www.revenue.state.mn.us/press-release/2025-12-16/minnesota-income-tax-brackets-standard-deduction-and-dependent-exemption | Brackets by filing status, standard deduction, dependent exemption $5,300, inflation factor 2.369%. |
| 4 | Income Tax Rates and Brackets | Minnesota Department of Revenue | Last updated January 9, 2026 | https://www.revenue.state.mn.us/mndor-pp/6511?type=html | 2026 bracket table (second reading of the same figures). |
| 5 | 2026 Form W-4MN, Minnesota Employee Withholding Allowance/Exemption Certificate | Minnesota Department of Revenue | Rev. 4/26 | https://www.revenue.state.mn.us/sites/default/files/2026-04/w-4mn.pdf | Marital status boxes, Section 1 lines A-F, lines 1-2, Section 2, worksheet (Step 8 divides by $5,300), instructions. |
| 6 | 2026 Minnesota Withholding Tax Employer Responsibilities Webinar Handouts Supplement | Minnesota Department of Revenue | Slides dated 5/6/2026 | https://www.revenue.state.mn.us/sites/default/files/2026-07/2026-employer-responsibilities-handouts.pdf | W-4MN worksheet ($5,300), 2026 rate table, standard amounts $15,300 / $23,000 / $30,600. |
| 7 | Minnesota Withholding Computer Formula, 2016 edition (the same page 34, older numbers) | Minnesota Department of Revenue | "Supersedes any formulas before Jan. 1, 2016" | https://www.revenue.state.mn.us/sites/default/files/2015-12/wh_formula_16.pdf | Whole page. Used only for the wording of the steps: payroll periods 360 daily / 52 / 26 / 24 / 12, and Step 6 "You may round the amount to the nearest dollar." It prints no worked example. |
| 8 | Withholding Tax (landing page) | Minnesota Department of Revenue | Last updated December 26, 2025 | https://www.revenue.state.mn.us/withholding-tax | Lists the 2026 instruction booklet and the online calculator only. |
| 9 | Omnibus Tax Bill, Revised Analysis of Session Laws 2026, Chapter 128 (H.F. 2438) | Minnesota Department of Revenue | August 27, 2026 | https://www.revenue.state.mn.us/sites/default/files/2026-08/hf2438sf2082-enacted-otb-3.pdf | No provision changes individual income tax rates, brackets, standard deduction, dependent exemption or employer withholding. |

## Formula

Computer formula, booklet p. 34 (step wording from source 7, 2026 numbers as below):

1. Take the employee's total wages for one payroll period.
2. Multiply by the number of payroll periods in a year to get the annual wage: 360 if paid by the day, 52 weekly, 26 every two weeks, 24 twice a month, 12 monthly.
3. Multiply the number of withholding allowances (Form W-4MN line 1) by **$5,300**.
4. Subtract step 3 from step 2.
5. Apply the chart for the employee's marital status. Tax = add + rate x (step 4 - subtract).
6. Divide by the number of payroll periods used in step 2. "You may round the amount to the nearest dollar." The result is the Minnesota income tax to withhold.

2026 charts (annual):

| Single: more than | but not more than | subtract | rate | add |
|---|---|---|---|---|
| 4,700 | 38,010 | 4,700 | 5.35% | 0 |
| 38,010 | 114,130 | 38,010 | 6.80% | 1,782.09 |
| 114,130 | 207,850 | 114,130 | 7.85% | 6,958.25 |
| 207,850 | | 207,850 | 9.85% | 14,315.27 |

| Married: more than | but not more than | subtract | rate | add |
|---|---|---|---|---|
| 14,700 | 63,400 | 14,700 | 5.35% | 0 |
| 63,400 | 208,180 | 63,400 | 6.80% | 2,605.45 |
| 208,180 | 352,630 | 208,180 | 7.85% | 12,450.49 |
| 352,630 | | 352,630 | 9.85% | 23,789.82 |

Form W-4MN line 2 (additional withholding per pay period) is added after step 6.

### How the 2026 numbers were verified without page 34

The chart rows were read from the NFC bulletin (source 2). NFC is a cross-check source, so each number was then tied to Department of Revenue publications:

* **Thresholds.** Every "more than" amount equals: DOR standard deduction - built-in allowances x $5,300 + DOR bracket limit, with 2 built-in allowances for Single and 3 for Married. Single: 15,300 - 10,600 = 4,700, then + 33,310, + 109,430, + 203,150. Married: 30,600 - 15,900 = 14,700, then + 48,700, + 193,480, + 337,930. The standard deductions and bracket limits are in sources 3 and 4. A test asserts this identity.
* **Add amounts.** Each equals the tax accumulated through the lower rows, to the cent. A test asserts it.
* **Allowance.** $5,300 is printed on the 2026 Form W-4MN worksheet (source 5) and is the 2026 dependent exemption (source 3).
* **The booklet's own tables.** The formula was run against rows read from the 2026 booklet: weekly single (pp. 18-19), weekly married (pp. 20-21), every-two-weeks single (pp. 22-23) and daily single (p. 16). 21 bracket rows and 15 "percent of the excess over" rows, 11 allowance columns each, **396 printed cells, all equal to the formula**. The printed thresholds also match: $3,997 = 207,850 / 52, $2,195 = 114,130 / 52, $4,003 and $6,781 for married weekly, $4,390 and $7,994 for biweekly, $317 and $577 for daily single, $578 and $980 for daily married.
* **How tightly the tables pin each number.** Changing one parameter at a time and re-running the 396 cells, the printed rows only stay reproduced when: allowance amount is $5,299 to $5,301. Single thresholds are 4,696 to 4,711, 37,980 to 38,070 and 113,820 to 114,250. Married thresholds are 14,681 to 14,719, 63,330 to 63,540 and 208,090 to 210,330. The 5.35%, 6.80% and 7.85% rates are pinned to the basis point, and 9.85% is printed in the tables. The top thresholds are printed per period ($3,997 weekly, $7,994 biweekly, $577 daily for single; $6,781 weekly, $980 daily for married), which is 207,850 and 352,630 divided by the period count and rounded.
* **Daily married bracket rows (p. 17).** 10 rows, 110 cells: 104 equal, 6 are printed $1 higher. All six are cells where the formula lands on x.48 to x.49 at the nominal midpoint. The three "PLUS" rows of the same table match exactly. This is a property of how the daily table was generated, not of the charts (the weekly married rows pin the married zero bracket as shown above). The test asserts within $1 for these rows and says why.

What was not done: the page 34 text and any worked example printed on it were not read, so no official worked example is reproduced. The 2016 edition of the page has none.

### Rounding

Step 6 of the formula (2016 wording) says "You may round the amount to the nearest dollar". The 2026 tables are in whole dollars and their percentage rows say "round total to the nearest whole dollar". The pack sets `roundToWholeDollar: true`, half a dollar rounds up, so results equal the published tables. Rounding is optional in the formula. Set the flag to `false` to withhold to the cent.

### Daily pay

Minnesota annualizes a daily payroll period with 360, not 260. The 2026 daily tables confirm it (rows and thresholds above). The engine's daily frequency (`payPeriodsPerYear: 260`) is mapped to 360 payroll periods through `params.payrollPeriodsPerYear`. A person paid $250 a day for 260 days is withheld as if earning $90,000 a year, which is what an employer using Minnesota's daily table withholds. `check-state-module.js` prints a frequency-consistency warning for this reason (daily total about $480 above the other frequencies on a $65,000 salary). It is expected.

## Default certificate (wizard facts only)

Form W-4MN (Rev. 4/26) Section 1, with one job in the household:

| Line | Meaning | single | marriedJoint | marriedSeparate | headOfHousehold |
|---|---|---|---|---|---|
| A | 1 if no one else can claim you as a dependent | 1 | 1 | 1 | 1 |
| B | 1 if single with one job, or married with one job and a spouse who does not work | 1 | 1 | 0 | 1 |
| C | 1 if married (may enter 0 with a working spouse) | 0 | 1 | 1 | 0 |
| D | number of dependents | n | n | n | n |
| E | 1 if head of household | 0 | 0 | 0 | 1 |
| F | total allowances | 2 + n | 3 + n | 2 + n | 3 + n |
| Chart | | single | married | single | single |

Why:

* The charts are built so that these totals reproduce the return: 4,700 + 2 x 5,300 = 15,300 (single standard deduction) and 14,700 + 3 x 5,300 = 30,600 (married joint).
* marriedSeparate: Form W-4MN has no such box. "Married, but withhold at higher Single rate" is used, with A and C. Line B is not claimed because a separate filer's spouse is presumed to have separate income. 4,700 + 10,600 = 15,300, the married-separate standard deduction.
* headOfHousehold: unmarried, so the Single box, plus line E.
* Age 65 / blind: Form W-4MN has no allowance line for it. The additional standard deduction only enters through the optional worksheet (Step 4), divided by $5,300 with fractions dropped. `age65OrBlindCount` does not change the default. The module says so in `assumptions`.
* No Form W-4MN on file: the booklet (p. 3) says withhold as single with zero allowances. That is not the wizard default, because the wizard supplies the facts a W-4MN would. Pass `certificate: { stateFilingStatus: "single", allowances: 0 }` for that case.

Certificate keys accepted: `stateFilingStatus` (`single` or `married`), `allowances`, `additionalWithholdingCents`, `exempt`.

## Mid-year changes in 2026

None. The booklet took effect January 1, 2026 and was not reissued. The NFC bulletin is dated July 2026 because NFC implemented the 2026 formula late (Pay Period 13). Its numbers reproduce the December 2025 booklet tables. Form W-4MN was revised in April 2026 (Rev. 4/26). The 2026 session law (Chapter 128) has no withholding provision.

Other 2026 facts in the booklet, not used by the module: supplemental payments may be withheld at 6.25%. Minnesota has not adopted the federal H.R. 1 withholding changes. Minnesota Paid Leave premiums started January 1, 2026 (a separate payroll tax, outside this module).

## Tests

`node --test tests/states/MN.test.js`: 18 tests. Official table rows for weekly single, weekly married, biweekly single, daily single and daily married. Percent-of-excess rows. The chart identity against DOR figures. Semimonthly, monthly, quarterly and annual cases worked by hand. Five default-mapping tests. Edge cases. `node scripts/check-state-module.js MN` passes with the one expected daily warning.

## 2027 status

Not published as of 2026-11-29.

* The Withholding Tax page (source 8) lists only the 2026 booklet and was last updated December 26, 2025.
* Minnesota brackets, the standard deduction and the exemption amount are indexed every year. The Department announced the 2026 figures on December 16, 2025 and posted the 2026 booklet the same month. The 2027 figures and booklet are expected in mid to late December 2026.
* No enacted law changes Minnesota rates, brackets or withholding for 2027 (source 9). The rates stay 5.35%, 6.80%, 7.85%, 9.85%. The thresholds and the $5,300 allowance will change with indexing.
* No `2027.js` was written. Do not carry the 2026 numbers into 2027. When the 2027 booklet is posted, read page 34 for the allowance amount and both charts, and create `2027.js`.
