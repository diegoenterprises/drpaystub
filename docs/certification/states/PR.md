# PR - Puerto Rico income tax withholding on wages (2026)

Status: **module written and tested; `scripts/check-state-module.js PR` does NOT pass** (see
"Checker result"). Retrieval date for every source: 2026-11-29.

Puerto Rico is not a state. Wages paid by a Puerto Rico employer to a resident employee are
subject to Puerto Rico income tax withholding (Departamento de Hacienda), not to U.S. federal
income tax withholding. This module computes the Puerto Rico income tax only. Social security,
Medicare, SINOT disability and chauffeurs' insurance are outside the module (see
`research_notes/US payroll tax rules 2026 2027/territories.md`).

## Sources

| # | Document | Publisher | Revision | URL | Pages used |
|---|----------|-----------|----------|-----|------------|
| 1 | "Retención en el origen de la contribución sobre ingresos en el caso de salarios - Instrucciones a los patronos" / "Withholding of Income Tax at Source on Wages - Employer's Guide" (bilingual booklet) | Departamento de Hacienda de Puerto Rico | No "Rev." date printed. Cover: "THE WITHHOLDING TABLES SHOWN IN THIS BOOKLET ARE APPLICABLE TO WAGES PAID AFTER DECEMBER 31, 2016" | https://hacienda.pr.gov/sites/default/files/tablas_retencion_2017_2.pdf | pp. 1-4 computation and examples A, B; pp. 5-7 alternative withholding, examples X, Y; pp. 8-15 supplementary salaries, examples A-D; Appendix 1 p. 24; Appendix 2 pp. 25 (Spanish) and 26 (English); Appendix 3 p. 27 |
| 2 | "Tablas de retención / Withholding Tables" (index of the booklets by wage-payment date; text: "El contribuyente se debe regir por las siguientes tablas de retención") | Departamento de Hacienda | Web page | https://hacienda.pr.gov/comerciantes/patronos-y-agentes-retenedores/tablas-de-retencion-withholding-tables | Lists source 1 first, for wages paid after December 31, 2016; the next entry is the 2014 booklet |
| 3 | Form 499 R-4.1, Withholding Exemption Certificate (English) | Departamento de Hacienda | Rev. Dec 2016 | https://hacienda.pr.gov/sites/default/files/documentos/499_r-4_1.pdf | Parts A-D and instructions |
| 4 | Formulario 499 R-4, Certificado de Exención para la Retención (Spanish) | Departamento de Hacienda | "Rev. 2 dic 16" | https://hacienda.pr.gov/sites/default/files/documentos/499_r-4_2.pdf | Parts A-D and instructions |
| 5 | Download page for the certificate ("Formulario 499 R-4 / Form 499 R-4.1") | Departamento de Hacienda | Web page | https://hacienda.pr.gov/documentos/certificado-de-exencion-para-la-retencion-e-instrucciones-withholding-exemption-certificate-and-instructions-0 | Links to sources 3 and 4 |
| 6 | Carta Circular Núm. 1300-37-23, wage withholding under Section 1062.01(b) follows the "Manual para Patronos" and Form 499 R-4 | Departamento de Hacienda | June 13, 2023 | https://hacienda.pr.gov/publicaciones/carta-circular-num-1300-37-23 | Whole circular |
| 7 | Form 499R-2/W-2PR, Withholding Statement 2026 (informative copy) | Departamento de Hacienda | Rev. 05.26 | https://hacienda.pr.gov/sites/default/files/documentos/comprobante_de_retencion_2026_informativo.pdf | Exempt salary codes, boxes 16-18 |
| 8 | Regulation adding Articles 1062.01-1 to 1062.01(q)-1 to Regulation 8049 (percentage method, exemption certificates) | Departamento de Hacienda | Wages paid after December 31, 2010 | https://hacienda.pr.gov/sites/default/files/8298.pdf | Art. 1062.01(b)-1, (b)-2, (f)-2 (method only; its example amounts are from older tables) |

The USDA National Finance Center cross-check named in the contract was **not done**: no NFC
Puerto Rico bulletin could be located before the session's web search budget ran out.

## Why a booklet dated for 2017 is used for 2026

* Hacienda's own "Tablas de retención / Withholding Tables" page (source 2) says the taxpayer
  must be governed by the listed tables and lists the booklet for wages paid after
  December 31, 2016 as the latest one. Nothing newer is listed.
* The certificate Hacienda distributes today (sources 3-5) is the December 2016 revision.
* Carta Circular 1300-37-23 of June 13, 2023 (source 6) still tells government payrolls to
  withhold under the "Manual para Patronos" with Form 499 R-4.
* Hacienda's official publications list was read for its 30 newest entries, dated
  November 26, 2025 to November 12, 2026 (BI RI 25-09 to BI RI 26-06, CC RI 26-01 to 26-13,
  DA 26-01 to 26-03, Publications 26-01 and 26-03). None concerns wage withholding, withholding
  tables, Form 499 R-4.1 or individual tax rates:
  https://hacienda.pr.gov/sobre-hacienda/publicaciones/area-de-rentas-internas-y-area-de-politica-contributiva/publicaciones-oficiales
  (pages `?page=1` and `?page=2` for the older entries).

So the pack is `taxYear: 2026`, `status: "official"`, citing the in-force publication.

## Formula (percentage method, guide pp. 1-4 and Appendices 1-2)

1. Pick the payroll period: weekly (52), biweekly / "cada dos semanas" (26), semimonthly /
   "quincenal" (24), monthly (12), quarterly (4), semiannual (2), annual (1), daily or
   miscellaneous (260, per day). Each has its own printed exemption row and percentage table.
   Nothing is annualized.
2. Withholding exemption for the period (Appendix 1), from Form 499 R-4.1:
   * Part A personal exemption: individual taxpayer complete; married filing jointly complete;
     married claiming half (also: married living with spouse choosing the optional computation
     and claiming all); or "None" = $0.00 (Appendix 1 footnote).
   * additional exemption for veterans, if claimed;
   * Part B: each dependent at the full amount; each dependent under the optional computation,
     joint custody or married filing separately at the half amount;
   * Part C: each allowance based on deductions (estimated deductions / $500, a fraction over
     50% counts as one more allowance).
3. "Amount of wages" = wages of the period minus the withholding exemption (not below zero).
4. Tax = percentage for the row of the Appendix 2 table that contains the amount of wages,
   times the amount of wages, less the amount printed in that row.
5. Add Part D additional withholding, if any (never more than the pay).

Annual figures behind the tables (Appendix 1 and 2 annual rows): personal exemption $3,500
individual / $7,000 married joint / $3,500 half; veterans $1,500; dependent $2,500 (half
$1,250); allowance $500. Tax: 0% up to $9,000; 7% minus $630 up to $25,000; 14% minus $2,380 up
to $41,500; 25% minus $6,945 up to $61,500; 33% minus $11,865 above. The other seven periods are
printed separately and are rounded in the booklet (the daily table is built on 250 days), which
is why the module stores all eight rows and tables exactly as printed.

Verification of the numbers: Appendix 1 and Appendix 2 were read three times in separate
fetches (English pages, Spanish pages, and a digit-by-digit re-read of the Spanish Appendix 2
and the monthly and daily rows of Appendix 1); all readings agree. Eleven printed example results
reproduce to the cent from the stored tables.

### Rounding

The guide contains no rounding sentence. Its example A (p. 4) prints `$1,534.50 x .07` as
`$107.41` (exactly $107.415) and the tax as `$54.91`, in both languages. The module therefore
cuts the percentage product to whole cents (rounds down) before subtracting the Appendix 2
amount. Rounding half up instead would give $54.92 for that printed example. This is the only
printed example in which the product has a third decimal.

## Default certificate mapping (wizard facts only)

| Wizard filing status | Part A | Part B | Why |
|----------------------|--------|--------|-----|
| single | individual taxpayer, complete | dependents at the full amount | Form 499 R-4.1: an individual may claim the complete exemption or none |
| headOfHousehold | individual taxpayer, complete | dependents at the full amount | The certificate has no head-of-household status; an unmarried person is an "individual taxpayer" |
| marriedJoint | married, complete | dependents at the full amount | Contract default: one job in the household, so this spouse claims the couple's whole exemption (the other spouse would mark "None") |
| marriedSeparate | married, half | dependents at the half amount | The couple has one personal exemption; Appendix 1's half-dependent column is headed "optional computation, joint custody or married filing separately"; the guide says the same considerations apply to couples filing separate returns |

Part C allowances 0, no veteran exemption, no additional withholding, not exempt.
`age65OrBlindCount` is ignored: the certificate has no such exemption.

Certificate keys accepted in `input.certificate`: `personalExemption` (`individualComplete`,
`marriedComplete`, `marriedHalf`, `none`), `veteran`, `dependents`, `dependentsHalf`,
`allowances`, `additionalWithholdingCents`, `youthExemption`, `exempt` (Military Spouses
Residency Relief Act election on the certificate: no Puerto Rico withholding).

If an employee files no certificate at all, Form 499 R-4.1 says the employer withholds without
any personal exemption, dependents or allowances. The module does not use that as its default,
because the contract's default policy assumes a filed certificate; pass
`certificate: { personalExemption: "none", dependents: 0 }` to model it.

## Tests

`tests/states/PR.test.js`, 15 tests, all passing with `node --test tests/states/PR.test.js`.

Printed examples reproduced (all from source 1): Withholding Tables example A ($54.91) and
example B (age 16-26, $0.00); Alternative Withholding example X regular salary ($5.76);
Supplementary Salaries example A ($238.43), example B ($11.63 and $17.93), example C ($28.63
and $63.63), example D annual basis ($0.00, $602.00, $1,022.00, $2,044.00). They cover the
individual and married-joint columns, dependents and allowances, and the weekly, semimonthly,
monthly and annual tables. Tests for the biweekly, quarterly, semiannual and daily tables and
for the 25% and 33% rows apply a printed Appendix 2 row to a stated amount (the guide has no
wage-bracket tables to take spot values from) and say so in their titles.

## Checker result

`node scripts/check-state-module.js PR` exits 1. Every failure is the same rule:
`withholding ... exceeds 16% of wages`. It fires for every filing status and pay frequency from
$90,000 of annual wages upward (416 lines). The script's ceiling was written for state income
taxes; Puerto Rico's official table reaches 33% (for example single, annual $90,000:
$86,500 x 33% - $11,865 = $16,680, which is 18.5% of wages). A formula that follows the official
tables cannot pass that rule, and the script was not edited. It also prints one warning: the
annualized withholding on a $65,000 salary differs by $321.88 across pay frequencies, because
the printed daily table is built on a 250-day year and the wizard's daily frequency is 260
periods. No other error or warning is reported.

## Not verified / open questions

* **Rounding rule**: inferred from one printed example (see above).
* **Later revisions**: the publications list was read only back to November 26, 2025; its
  entries from 2018 to October 2025 were not paged through (the web budget of the session ran
  out) and its "Tablas de Retención" category could not be filtered. The statement that the
  booklet is still in force rests on sources 2, 3-5 and 6 and on the 2026 list above.
* **Act 257-2018**: a non-official summary (EY Tax Alert 2018-2560) says the regular tax is
  reduced by 5% for tax years after 2018 and that the Secretary may change how employers
  withhold. No Hacienda withholding table reflecting it was found; the booklet's tables do not
  include the reduction. Not verified from an official source.
* **Age 16-26 exemption**: the guide (p. 1) says the first-$40,000 exemption is effective for
  taxable years beginning before January 1, 2020. The 2026 Form 499R-2/W-2PR (source 7) still
  has exempt salary code E, "Salary not over $40,000 per year under Section 1031.02(a)(37) of
  the Code", with a required date of birth. The law that extended it was not read. The module
  applies it only when `certificate.youthExemption` is true; the wizard cannot reach it.
* **Married filing separately**: the certificate instructions do not address separate returns;
  the mapping above follows the Appendix 1 column heading and one sentence of the guide.
* **Alternative method (Appendix 3)** and the supplementary-salary methods (averaging,
  annualizing, Christmas bonus rules) are not implemented; the contract uses the aggregate
  method, which is the guide's "same date, one payroll period" rule.
* **Part D percentage election** (an extra percentage "from my wages") is not modeled; only a
  dollar amount is.
* **Pre-tax items**: the guide computes on "total wages"; contributions to governmental
  retirement systems reduce reported wages (Carta Circular 1300-06-20). The caller must pass
  wages subject to withholding.

## Mid-year changes

None found for 2026.

## 2027 status

* No 2027 withholding tables, guide or certificate were published by Hacienda as of 2026-11-29
  (source 2 lists nothing after the 2017 booklet; BI RI 26-06 of November 12, 2026 covers only
  the 2026 withholding statements and informative returns:
  https://hacienda.pr.gov/publicaciones/boletin-informativo-de-rentas-internas-num-26-06-bi-ri-26-06).
  No `2027.js` was written.
* Pending legislation: the Governor sent a second phase of the tax reform to the Legislature in
  January 2026 (press reports: brackets of 0/6/12/24/29/33% and a dependent deduction of
  $5,000). Hacienda's Carta Circular 26-10 of May 20, 2026 shows the same 0/6/12/24/29% schedule
  used only to compute a one-time relief check for tax year 2025 under Resolución Conjunta
  6-2026 (https://hacienda.pr.gov/publicaciones/carta-circular-de-rentas-internas-num-26-10-cc-ri-26-10).
  Whether the rate change was enacted for 2026 or 2027 was not established, and no withholding
  table based on it was found.
* Hacienda has no annual cycle for these tables: its page lists booklets for 2003, 2007, 2008,
  2011, 2012, 2013, 2014 and 2017, each issued after a change in the law. Check source 2 before
  wages are paid in 2027.
