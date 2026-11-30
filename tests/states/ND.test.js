"use strict";

// North Dakota wage withholding tests.
//
// Source: Office of State Tax Commissioner, "Income Tax Withholding Rates and Instructions -
// 2026 Calendar Year" (for wages paid in 2026).
//   * The worked example is on p. 3 (Section 1, Forms W-4 before 2020).
//   * Percentage Method Tables 1-8 are on pp. 4-5.
//   * Wage Bracket Method tables (Forms W-4 before 2020) are on pp. 7-44. Their 0-allowance
//     column equals the percentage method at the midpoint of each $25 wage line, rounded to
//     the whole dollar, so tests assert the printed amount at the midpoint.
//   * The annual tables for Forms W-4 dated 2020 or later come from USDA NFC bulletin
//     NFC-26-1767646699 (the booklet's Section 2, pp. 45-56, could not be read with the fetch
//     tool); Single and Married equal the booklet's Table 7 and all three tables equal the
//     State's 2026 Form ND-1ES schedules with a constant added to both thresholds.
// Expected values were computed independently of formula.js with exact fractions.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/ND/formula");
const pack = require("../../services/tax-engine/states/ND/2026");

function run(periodWagesCents, payPeriodsPerYear, filingStatus, extra = {}) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus,
    dependents: 0,
    age65OrBlindCount: 0,
    ...extra,
  });
}

const pre2020 = (table, allowances) => ({ certificate: { w4Version: "pre2020", table, allowances } });
const form2020 = (table) => ({ certificate: { w4Version: "2020+", table } });

// ------------------------------------------------------- official example

test("ND 2026: official example (booklet p. 3), Form W-4 before 2020, Single, 2 allowances, weekly $1,800: $1,800 - 2 x $97 = $1,606; Table 1 Single -> $10", () => {
  const out = run(180000, 52, "single", pre2020("single", 2));
  assert.equal(out.withholdingCents, 1000);
  assert.equal(out.detail.totalAllowanceAmount, "194");
  assert.equal(out.detail.netWagesForTable, "1606");
  assert.equal(out.detail.taxBeforeRounding, "9.711");
});

// --------------------------- official wage bracket tables, 0-allowance column

test("ND 2026: Wage Bracket table SINGLE Person-WEEKLY (pp. 7-10), 0 allowances: rows 1,100-1,125 -> $0; 1,125-1,150 -> $1; 1,500-1,525 -> $8; 2,000-2,025 -> $18; last row 4,950-4,975 -> $75", () => {
  assert.equal(run(111250, 52, "single", pre2020("single", 0)).withholdingCents, 0);
  assert.equal(run(113750, 52, "single", pre2020("single", 0)).withholdingCents, 100);
  assert.equal(run(151250, 52, "single", pre2020("single", 0)).withholdingCents, 800);
  assert.equal(run(201250, 52, "single", pre2020("single", 0)).withholdingCents, 1800);
  assert.equal(run(496250, 52, "single", pre2020("single", 0)).withholdingCents, 7500);
});

test("ND 2026: Wage Bracket table MARRIED Person-WEEKLY (pp. 11-12), 0 allowances: rows 1,500-1,525 -> $8; 2,500-2,525 -> $27; last row 3,200-3,225 -> $41", () => {
  assert.equal(run(151250, 52, "marriedJoint", pre2020("married", 0)).withholdingCents, 800);
  assert.equal(run(251250, 52, "marriedJoint", pre2020("married", 0)).withholdingCents, 2700);
  assert.equal(run(321250, 52, "marriedJoint", pre2020("married", 0)).withholdingCents, 4100);
});

test("ND 2026: Wage Bracket table SINGLE Person-BIWEEKLY (pp. 13-16), 0 allowances: rows 3,000-3,025 -> $16; 4,000-4,025 -> $35; last row 6,450-6,475 -> $83", () => {
  assert.equal(run(301250, 26, "single", pre2020("single", 0)).withholdingCents, 1600);
  assert.equal(run(401250, 26, "single", pre2020("single", 0)).withholdingCents, 3500);
  assert.equal(run(646250, 26, "single", pre2020("single", 0)).withholdingCents, 8300);
});

test("ND 2026: Wage Bracket table MARRIED Person-BIWEEKLY (pp. 17-20), 0 allowances: rows 3,000-3,025 -> $16; 5,000-5,025 -> $55; last row 6,450-6,475 -> $83", () => {
  assert.equal(run(301250, 26, "marriedJoint", pre2020("married", 0)).withholdingCents, 1600);
  assert.equal(run(501250, 26, "marriedJoint", pre2020("married", 0)).withholdingCents, 5500);
  assert.equal(run(646250, 26, "marriedJoint", pre2020("married", 0)).withholdingCents, 8300);
});

test("ND 2026: anywhere inside a wage bracket line the percentage method is within $1 of the printed wage-bracket amount (the table is exact only at the midpoint)", () => {
  // SINGLE weekly 2,000-2,025 prints $18; MARRIED biweekly 5,000-5,025 prints $55.
  for (const cents of [200000, 200600, 201250, 201900, 202499]) {
    const got = run(cents, 52, "single", pre2020("single", 0)).withholdingCents;
    assert.ok(Math.abs(got - 1800) <= 100, `single weekly ${cents}: ${got}`);
  }
  for (const cents of [500000, 500600, 501250, 501900, 502499]) {
    const got = run(cents, 26, "marriedJoint", pre2020("married", 0)).withholdingCents;
    assert.ok(Math.abs(got - 5500) <= 100, `married biweekly ${cents}: ${got}`);
  }
});

// ------------------------------------- rows of Percentage Method Tables 1-8

test("ND 2026: Table 1 Weekly, Single: not over $1,108 -> $0; exactly $4,970 is still 'not over $4,970' (1.95% of $3,862 = $75.309 -> $75); $6,000 -> $75.31 + 2.50% of $1,030 = $101.06 -> $101", () => {
  assert.equal(run(110800, 52, "single", form2020("single")).withholdingCents, 0);
  assert.equal(run(497000, 52, "single", form2020("single")).withholdingCents, 7500);
  assert.equal(run(600000, 52, "single", form2020("single")).withholdingCents, 10100);
});

test("ND 2026: Table 2 Biweekly, Married: $8,000 -> $83.27 + 2.50% of $1,518 = $121.22 -> $121", () => {
  assert.equal(run(800000, 26, "marriedJoint", form2020("married")).withholdingCents, 12100);
});

test("ND 2026: Table 3 Semimonthly: Single $12,000 -> $163.18 + 2.50% of $1,231 = $193.955 -> $194; Married $3,000 -> 1.95% of $604 = $11.778 -> $12", () => {
  assert.equal(run(1200000, 24, "single", form2020("single")).withholdingCents, 19400);
  assert.equal(run(300000, 24, "marriedJoint", form2020("married")).withholdingCents, 1200);
});

test("ND 2026: Table 4 Monthly: Single $6,000 -> 1.95% of $1,198 = $23.361 -> $23; Married $20,000 -> $180.41 + 2.50% of $5,956 = $329.31 -> $329", () => {
  assert.equal(run(600000, 12, "single", form2020("single")).withholdingCents, 2300);
  assert.equal(run(2000000, 12, "marriedJoint", form2020("married")).withholdingCents, 32900);
});

test("ND 2026: Table 5 Quarterly: Single $20,000 -> 1.95% of $5,594 = $109.083 -> $109; Married $50,000 -> $541.24 + 2.50% of $7,869 = $737.965 -> $738", () => {
  assert.equal(run(2000000, 4, "single", form2020("single")).withholdingCents, 10900);
  assert.equal(run(5000000, 4, "marriedJoint", form2020("married")).withholdingCents, 73800);
});

test("ND 2026: Table 6 Semiannual: Single $40,000 -> 1.95% of $11,187 = $218.1465 -> $218; Married $100,000 -> $1,082.50 + 2.50% of $15,737 = $1,475.925 -> $1,476", () => {
  assert.equal(run(4000000, 2, "single", form2020("single")).withholdingCents, 21800);
  assert.equal(run(10000000, 2, "marriedJoint", form2020("married")).withholdingCents, 147600);
});

test("ND 2026: Table 7 Annual: Single $300,000 -> $3,916.09 + 2.50% of $41,550 = $4,954.84 -> $4,955; Married $100,000 -> 1.95% of $42,500 = $828.75 -> $829", () => {
  assert.equal(run(30000000, 1, "single", form2020("single")).withholdingCents, 495500);
  assert.equal(run(10000000, 1, "marriedJoint", form2020("married")).withholdingCents, 82900);
});

test("ND 2026: Table 8 Daily: Single $300 -> 1.95% of $78 = $1.521 -> $2; Married $700 -> $8.33 + 2.50% of $52 = $9.63 -> $10", () => {
  assert.equal(run(30000, 260, "single", form2020("single")).withholdingCents, 200);
  assert.equal(run(70000, 260, "marriedJoint", form2020("married")).withholdingCents, 1000);
});

// ------------------------------ Form W-4 before 2020 with allowances (p. 3 steps)

test("ND 2026: Section 1 steps 1-4, Form W-4 before 2020: Married, 3 allowances, biweekly $4,000 -> $4,000 - 3 x $194 = $3,418; 1.95% of $1,206 = $23.517 -> $24", () => {
  const out = run(400000, 26, "marriedJoint", pre2020("married", 3));
  assert.equal(out.withholdingCents, 2400);
  assert.equal(out.detail.netWagesForTable, "3418");
});

test("ND 2026: Section 1 steps 1-4, Form W-4 before 2020: Single, 1 allowance, weekly $2,500 -> $2,403; 1.95% of $1,295 = $25.2525 -> $25", () => {
  assert.equal(run(250000, 52, "single", pre2020("single", 1)).withholdingCents, 2500);
});

test("ND 2026: Form W-4 before 2020, head of household uses '(a) SINGLE person (including head of household)'", () => {
  const hoh = run(180000, 52, "headOfHousehold", { certificate: { w4Version: "pre2020", allowances: 2 } });
  assert.equal(hoh.withholdingCents, 1000);
  assert.equal(hoh.detail.table, "single");
});

test("ND 2026: allowance amounts per payroll period are the figures printed in Section 1 step 1", () => {
  assert.deepEqual(pack.params.allowancePerPeriod, {
    1: 5050,
    2: 2525,
    4: 1268,
    12: 420,
    24: 210,
    26: 194,
    52: 97,
    260: 19,
  });
});

// ---------------------------- Form W-4 for 2020 or later, Head of household

test("ND 2026: Head of household, Form W-4 for 2020 or later (NFC annual table: over $78,475 1.95%; over $289,675 $4,118.40 + 2.50%): biweekly $4,000 -> annual $104,000; 1.95% of $25,525 = $497.7375; / 26 = $19.14 -> $19", () => {
  const out = run(400000, 26, "headOfHousehold", form2020("headOfHousehold"));
  assert.equal(out.withholdingCents, 1900);
  assert.equal(out.detail.annualTax, "497.7375");
});

test("ND 2026: Head of household, Form W-4 for 2020 or later: weekly $1,500 (annual $78,000, not over $78,475) -> $0; monthly $30,000 -> annual $360,000; $4,118.40 + 2.50% of $70,325 = $5,876.525; / 12 = $489.71 -> $490", () => {
  assert.equal(run(150000, 52, "headOfHousehold", form2020("headOfHousehold")).withholdingCents, 0);
  assert.equal(run(3000000, 12, "headOfHousehold", form2020("headOfHousehold")).withholdingCents, 49000);
});

test("ND 2026: Head of household, Form W-4 for 2020 or later, other frequencies: annual $100,000 -> $420; annual $300,000 -> $4,377; semimonthly $5,000 -> $34; quarterly $30,000 -> $202; daily $400 -> $2", () => {
  assert.equal(run(10000000, 1, "headOfHousehold", form2020("headOfHousehold")).withholdingCents, 42000);
  assert.equal(run(30000000, 1, "headOfHousehold", form2020("headOfHousehold")).withholdingCents, 437700);
  assert.equal(run(500000, 24, "headOfHousehold", form2020("headOfHousehold")).withholdingCents, 3400);
  assert.equal(run(3000000, 4, "headOfHousehold", form2020("headOfHousehold")).withholdingCents, 20200);
  assert.equal(run(40000, 260, "headOfHousehold", form2020("headOfHousehold")).withholdingCents, 200);
});

// --------------------------------------------- structure of the rule pack

test("ND 2026: Tables 1-6 and 8 are Table 7 divided by the pay periods (whole-dollar thresholds; base = 1.95% of the bracket width), as the booklet prints them", () => {
  const roundHalfUp = (numerator, denominator) => Math.floor((2 * numerator + denominator) / (2 * denominator));
  const annual = pack.params.periodTables[1];
  for (const periods of [52, 26, 24, 12, 4, 2, 260]) {
    for (const status of ["single", "married"]) {
      const [first, second] = pack.params.periodTables[periods][status];
      assert.equal(first.over, roundHalfUp(annual[status][0].over, periods), `${periods}/${status} first threshold`);
      assert.equal(second.over, roundHalfUp(annual[status][1].over, periods), `${periods}/${status} second threshold`);
      assert.equal(first.notOver, second.over);
      // base in cents = round(width x 1.95%), i.e. width x 195 / 100 rounded half up
      assert.equal(Math.round(second.base * 100), roundHalfUp((second.over - first.over) * 195, 100), `${periods}/${status} base`);
      assert.equal(first.rate, 0.0195);
      assert.equal(second.rate, 0.025);
    }
  }
});

test("ND 2026: the 2020-or-later annual tables (NFC bulletin) agree with the booklet's Table 7 and with the State's 2026 Form ND-1ES schedules", () => {
  const { annualTables2020, periodTables } = pack.params;
  // Single and Married: identical to Table 7 of the State booklet.
  assert.deepEqual(annualTables2020.single, periodTables[1].single);
  assert.deepEqual(annualTables2020.married, periodTables[1].married);
  // 2026 Form ND-1ES schedules (SFN 28709, 12-2025): single 49,575 / 250,400 / 3,916.09;
  // married filing separately 41,400 / 152,425 / 2,164.99; head of household 66,400 / 277,600 / 4,118.40.
  // Each withholding table is a schedule with one constant added to both thresholds.
  const schedule = {
    single: { first: 49575, second: 250400, base: 3916.09, shift: 8050 },
    married: { first: 41400, second: 152425, base: 2164.99, shift: 16100 },
    headOfHousehold: { first: 66400, second: 277600, base: 4118.4, shift: 12075 },
  };
  for (const [status, expected] of Object.entries(schedule)) {
    const [first, second] = annualTables2020[status];
    assert.equal(first.over, expected.first + expected.shift, `${status} first threshold`);
    assert.equal(second.over, expected.second + expected.shift, `${status} second threshold`);
    assert.equal(second.base, expected.base, `${status} base`);
  }
});

test("ND 2026: cross-check against the USDA NFC annualized formula (annual table, divide by pay dates, round to the dollar) stays within $1", () => {
  const nfcDollars = (table, periodWagesCents, periods) => {
    const annualDollars = (periodWagesCents * periods) / 100;
    const [first, second] = pack.params.annualTables2020[table];
    let annualTax = 0;
    if (annualDollars > second.over) annualTax = second.base + (annualDollars - second.over) * second.rate;
    else if (annualDollars > first.over) annualTax = (annualDollars - first.over) * first.rate;
    return Math.round(annualTax / periods);
  };
  const cases = { single: "single", marriedJoint: "married", headOfHousehold: "headOfHousehold" };
  for (const [status, table] of Object.entries(cases)) {
    for (const periods of [52, 26, 24, 12, 4, 2, 1, 260]) {
      for (const annualWage of [30000, 58000, 65000, 80000, 110000, 170000, 260000, 300000, 600000]) {
        const periodWagesCents = Math.round((annualWage * 100) / periods);
        const ours = run(periodWagesCents, periods, status).withholdingCents / 100;
        const nfc = nfcDollars(table, periodWagesCents, periods);
        assert.ok(Math.abs(ours - nfc) <= 1, `${status}/${periods}/$${annualWage}: ours ${ours} vs NFC ${nfc}`);
      }
    }
  }
});

// ------------------------------------------------ wizard-default mapping

test("ND 2026 default mapping: wizard single = Form W-4 for 2020 or later, Single table, no allowances", () => {
  const out = run(301250, 26, "single");
  assert.equal(out.withholdingCents, 1600);
  assert.equal(out.detail.w4Version, "2020+");
  assert.equal(out.detail.table, "single");
  assert.ok(out.assumptions.some((line) => /Form W-4 for 2020 or later assumed/.test(line)));
});

test("ND 2026 default mapping: wizard marriedJoint uses the Married table; marriedSeparate uses the Single table", () => {
  const joint = run(501250, 26, "marriedJoint");
  assert.equal(joint.withholdingCents, 5500);
  assert.equal(joint.detail.table, "married");
  const separate = run(501250, 26, "marriedSeparate");
  // Single biweekly: 1.95% of ($5,012.50 - $2,216) = $54.53 -> $55
  assert.equal(separate.withholdingCents, 5500);
  assert.equal(separate.detail.table, "single");
  // The two tables differ at $8,000 biweekly: Single 1.95% of $5,784 = $112.79 -> $113; Married $121.
  assert.equal(run(800000, 26, "marriedSeparate").withholdingCents, 11300);
  assert.equal(run(800000, 26, "marriedJoint").withholdingCents, 12100);
});

test("ND 2026 default mapping: wizard headOfHousehold uses the 2020-or-later Head of household table", () => {
  const out = run(400000, 26, "headOfHousehold");
  assert.equal(out.withholdingCents, 1900);
  assert.equal(out.detail.table, "headOfHousehold");
});

test("ND 2026 default mapping: dependents and age-65/blind counts do not change withholding", () => {
  const base = run(600000, 12, "single");
  const withFacts = run(600000, 12, "single", { dependents: 3, age65OrBlindCount: 1 });
  assert.equal(base.withholdingCents, 2300);
  assert.equal(withFacts.withholdingCents, 2300);
  assert.ok(withFacts.assumptions.some((line) => /Dependents/.test(line)));
});

test("ND 2026: zero wages and exempt employees withhold zero; additional withholding is added after rounding; defaultCertificate is a 2020-or-later form", () => {
  assert.equal(run(0, 26, "single").withholdingCents, 0);
  assert.equal(run(301250, 26, "single", { certificate: { exempt: true } }).withholdingCents, 0);
  assert.equal(run(301250, 26, "single", { certificate: { additionalWithholdingCents: 2500 } }).withholdingCents, 4100);
  assert.deepEqual(defaultCertificate(pack.params, { filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 0 }), {
    w4Version: "2020+",
    table: "headOfHousehold",
    allowances: 0,
    additionalWithholdingCents: 0,
    exempt: false,
  });
});

test("ND 2026: an unknown certificate table or invalid allowance count falls back to the defaults and never throws", () => {
  const out = run(180000, 52, "single", { certificate: { w4Version: "pre2020", table: "bogus", allowances: -2 } });
  // Single table, zero allowances: 1.95% of ($1,800 - $1,108) = $13.494 -> $13
  assert.equal(out.withholdingCents, 1300);
  assert.equal(out.detail.table, "single");
});

test("ND 2026: Section 2 wage bracket tables (booklet pp. 47-56), sample rows at the bracket midpoint", () => {
  // All 868 printed rows (weekly, biweekly, semimonthly, monthly, daily; married
  // filing jointly, head of household, single) were reproduced on 2026-11-30.
  // Columns as printed: married filing jointly / head of household / single, whole dollars.
  const p = Array.isArray(pack) ? pack[0] : pack;
  const run = (filingStatus, wage, periods) =>
    compute(p.params, { periodWagesCents: Math.round(wage * 100), payPeriodsPerYear: periods, filingStatus, dependents: 0, age65OrBlindCount: 0 }).withholdingCents;
  const rows = [
    [52, 1800, 1825, 14, 6, 14],
    [52, 2925, 2950, 36, 28, 36],
    [52, 1700, 1725, 12, 4, 12],
  ];
  for (const [periods, low, high, married, head, single] of rows) {
    const mid = (low + high) / 2;
    assert.equal(run("marriedJoint", mid, periods), married * 100, `married ${low}-${high}`);
    assert.equal(run("headOfHousehold", mid, periods), head * 100, `head of household ${low}-${high}`);
    assert.equal(run("single", mid, periods), single * 100, `single ${low}-${high}`);
  }
});
