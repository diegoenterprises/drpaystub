# Massachusetts (MA) - state income tax withholding, wages paid in 2026

Status: **DONE for 2026.** No 2027 pack: no 2027 Circular M and no 2027 surtax threshold were
found on DOR pages as of 2026-11-29.

Files: `services/tax-engine/states/MA/formula.js`, `services/tax-engine/states/MA/2026.js`,
`tests/states/MA.test.js`.

## Sources (all fetched 2026-11-29)

| # | Document | Publisher | Revision | Used for |
|---|----------|-----------|----------|----------|
| 1 | [Circular M, Income Tax Withholding Tables at 5.0% Effective January 1, 2026](https://www.mass.gov/doc/massachusetts-circular-m-income-tax-withholding-tables-at-50-effective-january-1-2026/download) | MA Department of Revenue (DOR) | Rev. 12/25. Cover: "Percentage Method Tables updated to include 4% Surtax" | p. 12 percentage method (steps 1-7, exemption factors, head of household and blindness tax values, minimum wage amounts, surtax threshold). p. 13 periodic payments (quarterly and semiannual amounts) and the worked surtax example. pp. 2-11 wage-bracket tables. |
| 2 | [Form M-4, Massachusetts Employee's Withholding Exemption Certificate](https://www.mass.gov/doc/form-m-4-massachusetts-employees-withholding-exemption-certificate/download) | DOR | Rev. 3/24 | Lines 1-5, boxes A-D, instructions A-D. How exemptions are counted. |
| 3 | [Massachusetts 4% surtax on taxable income](https://mass.gov/info-details/4-surtax-on-taxable-income-over-1000000) | DOR | Updated June 1, 2026 | Thresholds: 2023 $1,000,000, 2024 $1,053,750, 2025 $1,083,150, 2026 $1,107,750. Employers apply the surtax with the Circular M rules (p. 12 regular wages, p. 13 supplemental). No 2027 threshold listed. |
| 4 | [Massachusetts tax rates](https://www.mass.gov/info-details/tax-rates) | DOR | Updated December 30, 2025 | Wages 5.00%. Tax year 2026: additional 4% on income over $1,107,750. No 2027 row. |
| 5 | [Massachusetts withholding tax guide](https://www.mass.gov/info-details/massachusetts-withholding-tax-guide) | DOR | Undated | Second reading of the exemption factors (weekly $19 + $66 ... annually $1,000 + $3,400). Links only the January 1, 2026 Circular M. |
| 6 | [Topic no. 751, Social Security and Medicare withholding rates](https://www.irs.gov/taxtopics/tc751) | IRS | Updated 09-Nov-2026 | Employee Social Security 6.2%, Medicare 1.45% (2026 wage base $184,500). Used only to estimate the Step 1 deduction. |
| 7 | [Massachusetts State Income Tax Withholding, NFC-26-1769797447](https://help.nfc.usda.gov/bulletins/2026/1769797447.htm) | USDA National Finance Center | Published June 9, 2026 | Cross-check only. |
| 8 | [Working draft TIR: tax provisions in the FY2026 final mid-year supplemental appropriation bill](https://www.mass.gov/technical-information-release/working-draft-tir-tax-provisions-in-the-fiscal-year-2026-final-mid-year-supplemental-appropriation-bill) | DOR | June 23, 2026 (St. 2026, c. 101, signed June 12, 2026) | Mid-year and 2027 status. |
| 9 | [DOR Technical Information Releases list](https://www.mass.gov/lists/dor-technical-information-releases) | DOR | TIR 26-1 to 26-6 listed | 2027 status. |

## Formula (Circular M p. 12, "How to use the percentage method")

From the employee's total wages for the payroll period:

1. Subtract the amount deducted for U.S. Social Security (FICA), Medicare, Massachusetts, United
   States or Railroad Retirement systems. "The total amount subtracted may not exceed $2,000."
   When the year's total reaches the $2,000 maximum, discontinue this step.
2. Subtract the exemption factor for the payroll period. Employee claims "0": skip.

   | Payroll period | Claiming "1" | Claiming more than "1" |
   |----------------|--------------|------------------------|
   | Weekly | $85 | $19 x number claimed, plus $66 |
   | Biweekly | $169 | $38 x number claimed, plus $131 |
   | Semimonthly | $183 | $42 x number claimed, plus $141 |
   | Monthly | $367 | $83 x number claimed, plus $284 |
   | Daily | $12 | $3 x number claimed, plus $9 |
   | Annually | $4,400 | $1,000 x number claimed, plus $3,400 |

3. Multiply by the number of periods in the year (52, 26 or 27, 24, 12).
4. Annual tax: 9% of the portion over **$1,107,750**, 5% of the portion up to $1,107,750.
   Footnote: $1,107,750 "is the 2026 inflation-adjusted threshold for the 4% surtax."
5. Divide by the number of pay periods.
6. Head of household: subtract the tax value. Weekly $2.31, biweekly $4.62, semimonthly $5.00,
   monthly $10.00, daily $0.33, annually $120.00.
7. Blindness (employee and/or spouse): subtract the tax value per blind person. Weekly $2.12,
   biweekly $4.23, semimonthly $4.58, monthly $9.17, daily $0.30, annually $110.00.

Also on p. 12: "Do not withhold from employees who claim one or more exemptions if their wages are
less than: weekly: $154; biweekly: $308; semimonthly: $333; monthly: $667; daily: $22; or
annually: $8,000."

Rounding: Circular M has no rounding rule. Its tables print dollars and cents. The module rounds the
final per-period amount to the nearest cent, half up.

### How the 4% surtax is handled

Circular M folds the surtax into the percentage method. Step 3 annualizes the period's taxable
wages. Step 4 taxes the part of that annual figure above $1,107,750 at 9% (5% + 4%). Step 5 divides
the annual tax back to the pay period. The DOR surtax page says employers apply the surtax with the
computational rules in Circular M (p. 12 for regular wages, p. 13 for supplemental wages). The
module does exactly this for regular wages. The separate p. 13 rule for supplemental payments is not implemented, because the
contract's period wages use the aggregate method.

### Step 1 in the module

* If the caller passes `certificate.retirementDeductionCents`, that amount is used (limited to the
  remaining part of the $2,000).
* Otherwise the deduction is estimated: 6.2% Social Security plus 1.45% Medicare on the period
  wages, each rounded to the cent.
* Year-to-date total: `certificate.ytdRetirementDeductionCents` if passed, otherwise 7.65% of
  `ytdWagesCents`. Once the total reaches $2,000 (about $26,144 of wages) the deduction is zero.
* The Social Security wage base does not matter here: the $2,000 limit is reached long before it.

**The caller must pass `ytdWagesCents` (or the actual year-to-date deduction).** With zero
year-to-date wages every period is treated as the first of the year and gets the full deduction.

### Pay periods not printed on p. 12

* **Quarterly and semiannual wages.** p. 12 prints no amounts. The module uses the exemption amounts
  Circular M p. 13 prints for periodic payments ($250 x n + $850 quarterly, $500 x n + $1,700
  semiannually). Head of household, blindness and minimum-wage amounts are the printed annual
  amounts ($120, $110, $8,000) divided by 4 and 2. These equal 5% of the p. 13 amounts ($600 /
  $1,200 head of household, $550 / $1,100 blindness). The module states this in `assumptions`.
* **Daily.** The printed daily amounts are used ($12, $3 x n + $9, $0.33, $0.30, $22). They are
  consistent with the annual amounts divided by 365 (inference). Step 3 multiplies by the contract's
  260 pay days, which only matters for the surtax threshold.

## Default certificate (wizard facts only)

Form M-4 (Rev. 3/24):

* Line 1: personal exemption "1", or "2" if age 65 or over.
* Line 2: if married and the spouse exemption is allowed, "4", or "5" if the spouse is age 65 or
  over. Instruction C: allowed when the spouse is not working or does not claim the personal
  exemption. Circular M pp. 2-10: "A claimed spouse counts as "4" exemptions for Massachusetts
  income tax withholding purposes."
* Line 3: number of qualified dependents.
* Line 4: total. Box A head of household. Box B employee blind. Box C spouse blind. Box D student
  with income not over $8,000 (do not withhold). Line 5 additional withholding.

| Wizard fact | Module default |
|-------------|----------------|
| `single` | 1 exemption |
| `marriedJoint` | 1 + 4 = 5 exemptions (one-earner household, spouse claimed) |
| `marriedSeparate` | 1 exemption (instruction C: do not claim the spouse when filing separately) |
| `headOfHousehold` | 1 exemption and box A (head of household tax value) |
| `dependents` | +1 exemption each (line 3) |
| `age65OrBlindCount` | Read as age-65 exemptions first, one per person (employee, plus spouse for `marriedJoint`): +1 exemption each. Any remainder is read as blindness (boxes B / C). |

Why age 65 first: the wizard gives one combined count and Form M-4 treats the two differently.
Age 65 is worth $1,000 of exemption ($50 of tax a year). Blindness is worth $110 of tax a year.
Reading the count as age 65 first is the smaller reduction and the more common case. Pass
`certificate.exemptions` and `certificate.blindCount` to state them exactly.

Not claimed by default: the extra "1" Form M-4 instruction D allows when a dependent is under age
12 (the wizard has no ages).

Certificate keys: `exemptions`, `headOfHousehold`, `blindCount`, `additionalWithholdingCents`,
`exempt`, `retirementDeductionCents`, `ytdRetirementDeductionCents`.

## Verification

23 tests in `tests/states/MA.test.js`.

* **Wage-bracket tables, column "0"** (7 printed amounts, all equal to the cent): weekly $200-$210
  $9.47, $500-$510 $23.33, $1,000-$1,010 $48.33, $1,160-$1,170 $56.33. Biweekly $1,000-$1,020
  $46.65, $2,000-$2,020 $96.65. Monthly $3,000-$3,040 $142.67.
* **How the DOR tables are built** (inferred from matching them, not stated by DOR): each amount is
  the tax at the row midpoint. The Step 1 deduction is built in as 7.65% of the midpoint, limited
  to $2,000 spread over the year ($38.46 weekly, $76.92 biweekly, $166.67 monthly). The tests pass
  that amount.
* **Wage-bracket tables, exemption columns** (6 printed amounts, within 2 cents). The tables use the
  annual exemption divided by the pay periods ($4,400 / 52 = $84.62). The p. 12 method prints
  whole-dollar factors ($85). The module follows p. 12. See open point 1.
* **Table instructions**: head of household $2.31 weekly / $4.62 biweekly less, blindness $2.12
  weekly less per person.
* **p. 13 worked example**: $350,000 bonus, $948,000 salary, $2,000 FICA, one exemption. Taxable
  $1,291,600, $183,850 over the threshold, withholding on the bonus **$24,854**. Reproduced exactly
  as the difference in annual tax with and without the bonus.
* NFC cross-check: same 5% / 9% over $1,107,750, same $2,000 limit and year-to-date logic, same
  $120 and $110 credits, same $8,000 minimum.

## Not verified / open points

1. **Two official methods differ by cents.** Circular M's wage-bracket tables and the NFC bulletin
   use exact annual exemptions ($4,400, then $1,000 x n + $3,400, divided by the pay periods). The
   p. 12 percentage method prints rounded period factors. The module follows p. 12. Against the
   tables it is 2 cents lower at 1 exemption weekly and up to 9 cents higher weekly / 22 cents
   higher biweekly at 10 exemptions. A married one-earner employee (5 exemptions) is about 3 cents
   weekly / 10 cents biweekly higher than the table.
2. **Step 1 is an estimate** unless the caller passes the actual amounts. It assumes FICA wages
   equal the state-taxable period wages and no other retirement contributions.
3. **No worked example for regular wages** exists in Circular M. Regular-wage results are tied to
   the wage-bracket tables (column "0" exactly) and to hand computations of steps 1-7.
4. **Quarterly and semiannual** amounts are taken from p. 13 or derived from annual amounts.
5. **27 biweekly pay dates** (Step 3 "26 or 27") are not supported by the contract's pay periods.
6. Tie-breaking on exact half cents is not stated by DOR. The module rounds half up.

## Mid-year changes in 2026

None found. Circular M Rev. 12/25 is the edition linked from DOR's pages (surtax page updated
June 1, 2026). St. 2026, c. 101 (signed June 12, 2026) did not change the withholding rate, the
exemption amounts, the surtax or its threshold, per DOR's working draft TIR of June 23, 2026.
The same TIR notes that the ballot petition to cut the rate from 5% to 4% was ruled ineligible on
June 18, 2026. Outside this module's scope: that act changed how the PFML contribution may be
split between employer and employee for 2026. The state payroll tax data should be checked for it.

## 2027 status

* **2027 withholding guidance: not found as of 2026-11-29.** The DOR
  [tax rates page](https://www.mass.gov/info-details/tax-rates) and
  [surtax page](https://mass.gov/info-details/4-surtax-on-taxable-income-over-1000000) list
  thresholds only through 2026. The
  [withholding tax guide](https://www.mass.gov/info-details/massachusetts-withholding-tax-guide)
  links only the January 1, 2026 Circular M. The
  [TIR list](https://www.mass.gov/lists/dor-technical-information-releases) has no release on a
  2027 threshold. No `2027.js` was written.
* **Not checked:** whether DOR has posted a draft 2027 Circular M. The DOR news page for draft
  Circular M listings returned an error, and the web search allowance for this run was used up.
  Probes of the document path that the 2025 and 2026 editions use, with 2027 in it, returned
  errors (no final 2027 edition at that path).
* **Enacted changes for 2027:** none found to the 5% rate or the exemption amounts. The 4% surtax
  threshold is adjusted for inflation every year (2023 $1,000,000, 2024 $1,053,750, 2025
  $1,083,150, 2026 $1,107,750), so **the 2027 threshold will differ** and must come from DOR.
* **Publication timing.** The 2026 edition is Rev. 12/25. Bloomberg Tax headlines seen in search
  results report a draft and then a final 2026 version (pages and dates not fetched). Inference:
  only Step 4's threshold is expected to change, and it affects only annualized taxable wages above
  about $1.1 million.
