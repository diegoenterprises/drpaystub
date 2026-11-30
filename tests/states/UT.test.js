"use strict";

// Utah income tax withholding - Publication 14 "Withholding Tax Guide", Utah Schedules 1-8.
//
// Official sources for the expected values:
//   * Publication 14 (Rev. 4/26), tables effective for pay periods beginning on or after
//     June 1, 2026: examples on p. 11, withholding tables on pp. 12-15.
//   * Publication 14 (Rev. 4/25), tables effective for pay periods beginning on or after
//     June 1, 2025 (in force January 1 - May 31, 2026): examples on p. 11, tables pp. 12-15.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/UT/formula");
const packs = require("../../services/tax-engine/states/UT/2026");
const { D } = require("../../services/tax-engine/states/_lib");

const january = packs.find((p) => p.effectiveFrom === "2026-01-01"); // Rev. 4/25, 4.5%
const june = packs.find((p) => p.effectiveFrom === "2026-06-01"); // Rev. 4/26, 4.45%

function withhold(pack, dollars, payPeriodsPerYear, utahFilingStatus) {
  return compute(pack.params, {
    periodWagesCents: Math.round(dollars * 100),
    payPeriodsPerYear,
    filingStatus: utahFilingStatus === "married" ? "marriedJoint" : "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { utahFilingStatus },
  });
}

test("UT 2026 rule packs: two packs, January 1 (4.5%) and June 1 (4.45%)", () => {
  assert.equal(packs.length, 2);
  assert.equal(january.params.rate, 0.045);
  assert.equal(june.params.rate, 0.0445);
  assert.deepEqual(packs.map((p) => p.effectiveFrom), ["2026-01-01", "2026-06-01"]);
});

// ---------------------------------------------------------------------------------------
// Pay periods beginning on or after June 1, 2026 - Publication 14 (Rev. 4/26), p. 11
// ---------------------------------------------------------------------------------------

test("UT from 2026-06-01: Example 1 (p. 11) - weekly, single, $400: $12", () => {
  const out = withhold(june, 400, 52, "single");
  assert.equal(out.detail.line2WagesTimesRate, "18.00"); // 400 x .0445 = 17.80
  assert.equal(out.detail.line3BaseAllowance, "9.00");
  assert.equal(out.detail.line4WagesOverThreshold, "220.00"); // 400 - 180
  assert.equal(out.detail.line5PhaseOut, "3.00"); // 220 x .013 = 2.86
  assert.equal(out.detail.line6AllowanceAfterPhaseOut, "6.00");
  assert.equal(out.withholdingCents, 1200);
});

test("UT from 2026-06-01: Example 2 (p. 11) - biweekly, single, $2,600: $116", () => {
  const out = withhold(june, 2600, 26, "single");
  assert.equal(out.detail.line2WagesTimesRate, "116.00"); // 115.70
  assert.equal(out.detail.line5PhaseOut, "29.00"); // (2,600 - 360) x .013 = 29.12
  assert.equal(out.detail.line6AllowanceAfterPhaseOut, "0.00"); // 19 - 29, not less than 0
  assert.equal(out.withholdingCents, 11600);
});

test("UT from 2026-06-01: Example 3 (p. 11) - semimonthly, married, $1,200: $18", () => {
  const out = withhold(june, 1200, 24, "married");
  assert.equal(out.detail.line2WagesTimesRate, "53.00"); // 53.40
  assert.equal(out.detail.line4WagesOverThreshold, "421.00"); // 1,200 - 779
  assert.equal(out.detail.line5PhaseOut, "5.00"); // 5.47
  assert.equal(out.detail.line6AllowanceAfterPhaseOut, "35.00"); // 40 - 5
  assert.equal(out.withholdingCents, 1800);
});

test("UT from 2026-06-01: Example 4 (p. 11) - monthly, married, $7,800: $347", () => {
  const out = withhold(june, 7800, 12, "married");
  assert.equal(out.detail.line2WagesTimesRate, "347.00"); // 347.10
  assert.equal(out.detail.line5PhaseOut, "81.00"); // (7,800 - 1,558) x .013 = 81.15
  assert.equal(out.detail.line6AllowanceAfterPhaseOut, "0.00"); // 81 - 81
  assert.equal(out.withholdingCents, 34700);
});

test("UT from 2026-06-01: Example 5 (p. 11) - quarterly, single, $9,000: $367", () => {
  const out = withhold(june, 9000, 4, "single");
  assert.equal(out.detail.line2WagesTimesRate, "401.00"); // 400.50 rounds up
  assert.equal(out.detail.line5PhaseOut, "87.00"); // (9,000 - 2,337) x .013 = 86.62
  assert.equal(out.detail.line6AllowanceAfterPhaseOut, "34.00"); // 121 - 87
  assert.equal(out.withholdingCents, 36700);
});

test("UT from 2026-06-01: Example 6 (p. 11) - daily, married, $175: $5", () => {
  const out = withhold(june, 175, 260, "married");
  assert.equal(out.detail.line2WagesTimesRate, "8.00"); // 7.79
  assert.equal(out.detail.line5PhaseOut, "1.00"); // (175 - 72) x .013 = 1.34
  assert.equal(out.detail.line6AllowanceAfterPhaseOut, "3.00"); // 4 - 1
  assert.equal(out.withholdingCents, 500);
});

// ---------------------------------------------------------------------------------------
// Pay periods beginning before June 1, 2026 - Publication 14 (Rev. 4/25), p. 11
// ---------------------------------------------------------------------------------------

test("UT from 2026-01-01: Example 1 (Rev. 4/25, p. 11) - weekly, single, $400: $12", () => {
  const out = withhold(january, 400, 52, "single");
  assert.equal(out.detail.line2WagesTimesRate, "18.00"); // 400 x .045
  assert.equal(out.detail.line4WagesOverThreshold, "225.00"); // 400 - 175
  assert.equal(out.detail.line5PhaseOut, "3.00"); // 2.93
  assert.equal(out.withholdingCents, 1200);
});

test("UT from 2026-01-01: Example 2 (Rev. 4/25, p. 11) - biweekly, single, $2,600: $117", () => {
  assert.equal(withhold(january, 2600, 26, "single").withholdingCents, 11700);
});

test("UT from 2026-01-01: Example 3 (Rev. 4/25, p. 11) - semimonthly, married, $1,200: $22", () => {
  const out = withhold(january, 1200, 24, "married");
  assert.equal(out.detail.line2WagesTimesRate, "54.00");
  assert.equal(out.detail.line5PhaseOut, "6.00"); // (1,200 - 759) x .013 = 5.73
  assert.equal(out.detail.line6AllowanceAfterPhaseOut, "32.00"); // 38 - 6
  assert.equal(out.withholdingCents, 2200);
});

test("UT from 2026-01-01: Example 4 (Rev. 4/25, p. 11) - monthly, married, $7,800: $351", () => {
  assert.equal(withhold(january, 7800, 12, "married").withholdingCents, 35100);
});

test("UT from 2026-01-01: Example 5 (Rev. 4/25, p. 11) - quarterly, single, $9,000: $379", () => {
  const out = withhold(january, 9000, 4, "single");
  assert.equal(out.detail.line5PhaseOut, "87.00"); // (9,000 - 2,277) x .013 = 87.40
  assert.equal(out.detail.line6AllowanceAfterPhaseOut, "26.00"); // 113 - 87
  assert.equal(out.withholdingCents, 37900);
});

test("UT from 2026-01-01: Example 6 (Rev. 4/25, p. 11) - daily, married, $175: $6", () => {
  assert.equal(withhold(january, 175, 260, "married").withholdingCents, 600);
});

// ---------------------------------------------------------------------------------------
// Official withholding tables (pp. 12-13), within $1
// ---------------------------------------------------------------------------------------
// The tables give one whole-dollar amount per wage bracket, worked out at the middle of the
// bracket from the unrounded annual figures. The schedules use per-period figures already
// rounded to whole dollars and round lines 2 and 5, so at the middle of a bracket the two
// can differ by $1.

function assertWithinOneDollar(pack, dollars, periods, column, tableDollars, label) {
  const cents = withhold(pack, dollars, periods, column).withholdingCents;
  assert.ok(
    Math.abs(cents - tableDollars * 100) <= 100,
    `${label}: schedule gives ${cents} cents, table shows $${tableDollars}`
  );
}

test("UT from 2026-06-01: Utah Tables 1-4 (Rev. 4/26, pp. 12-13), mid-bracket spot values within $1", () => {
  // Table 1 weekly, row $390-$423: single $12, married $0
  assertWithinOneDollar(june, 406.5, 52, "single", 12, "Table 1 row 390-423 single");
  assertWithinOneDollar(june, 406.5, 52, "married", 0, "Table 1 row 390-423 married");
  // Table 1 weekly, row $979-$1,012: single $44, married $34
  assertWithinOneDollar(june, 995.5, 52, "single", 44, "Table 1 row 979-1012 single");
  assertWithinOneDollar(june, 995.5, 52, "married", 34, "Table 1 row 979-1012 married");
  // Table 1 weekly, last row $2,221-$2,254: $100 / $100
  assertWithinOneDollar(june, 2237.5, 52, "single", 100, "Table 1 row 2221-2254 single");
  assertWithinOneDollar(june, 2237.5, 52, "married", 100, "Table 1 row 2221-2254 married");
  // Table 2 biweekly, row $781-$846: single $23, married $0
  assertWithinOneDollar(june, 813.5, 26, "single", 23, "Table 2 row 781-846 single");
  assertWithinOneDollar(june, 813.5, 26, "married", 0, "Table 2 row 781-846 married");
  // Table 2 biweekly, row $2,546-$2,612: single $115, married $102
  assertWithinOneDollar(june, 2579, 26, "single", 115, "Table 2 row 2546-2612 single");
  assertWithinOneDollar(june, 2579, 26, "married", 102, "Table 2 row 2546-2612 married");
  // Table 2 biweekly, row $3,985-$4,050: $179 / $179
  assertWithinOneDollar(june, 4017.5, 26, "single", 179, "Table 2 row 3985-4050 single");
  // Table 3 semimonthly, row $1,200-$1,271: single $46, married $20
  assertWithinOneDollar(june, 1235.5, 24, "single", 46, "Table 3 row 1200-1271 single");
  assertWithinOneDollar(june, 1235.5, 24, "married", 20, "Table 3 row 1200-1271 married");
  // Table 3 semimonthly, row $2,971-$3,042: single $134, married $122
  assertWithinOneDollar(june, 3006.5, 24, "single", 134, "Table 3 row 2971-3042 single");
  assertWithinOneDollar(june, 3006.5, 24, "married", 122, "Table 3 row 2971-3042 married");
  // Table 4 monthly, row $2,400-$2,542: single $92, married $41
  assertWithinOneDollar(june, 2471, 12, "single", 92, "Table 4 row 2400-2542 single");
  assertWithinOneDollar(june, 2471, 12, "married", 41, "Table 4 row 2400-2542 married");
  // Table 4 monthly, row $7,783-$7,925: $350 / $350
  assertWithinOneDollar(june, 7854, 12, "single", 350, "Table 4 row 7783-7925 single");
  assertWithinOneDollar(june, 7854, 12, "married", 350, "Table 4 row 7783-7925 married");
});

test("UT from 2026-01-01: Utah Tables 1, 2 and 4 (Rev. 4/25, pp. 12-13), mid-bracket spot values within $1", () => {
  // Table 1 weekly, row $390-$423: single $13, married $2
  assertWithinOneDollar(january, 406.5, 52, "single", 13, "Table 1 row 390-423 single");
  assertWithinOneDollar(january, 406.5, 52, "married", 2, "Table 1 row 390-423 married");
  // Table 1 weekly, row $979-$1,012: single $45, married $36
  assertWithinOneDollar(january, 995.5, 52, "single", 45, "Table 1 row 979-1012 single");
  assertWithinOneDollar(january, 995.5, 52, "married", 36, "Table 1 row 979-1012 married");
  // Table 1 weekly, row $1,992-$2,025: $90 / $90
  assertWithinOneDollar(january, 2008.5, 52, "single", 90, "Table 1 row 1992-2025 single");
  // Table 2 biweekly, row $781-$846: single $25, married $3
  assertWithinOneDollar(january, 813.5, 26, "single", 25, "Table 2 row 781-846 single");
  assertWithinOneDollar(january, 813.5, 26, "married", 3, "Table 2 row 781-846 married");
  // Table 2 biweekly, row $2,546-$2,612: single $116, married $106
  assertWithinOneDollar(january, 2579, 26, "single", 116, "Table 2 row 2546-2612 single");
  assertWithinOneDollar(january, 2579, 26, "married", 106, "Table 2 row 2546-2612 married");
  // Table 2 biweekly, row $3,985-$4,050: $181 / $181
  assertWithinOneDollar(january, 4017.5, 26, "married", 181, "Table 2 row 3985-4050 married");
  // Table 4 monthly, row $2,400-$2,542: single $96, married $49
  assertWithinOneDollar(january, 2471, 12, "single", 96, "Table 4 row 2400-2542 single");
  assertWithinOneDollar(january, 2471, 12, "married", 49, "Table 4 row 2400-2542 married");
  // Table 4 monthly, row $7,783-$7,925: $353 / $353
  assertWithinOneDollar(january, 7854, 12, "single", 353, "Table 4 row 7783-7925 single");
});

test("UT from 2026-06-01: high wages - the base allowance is fully phased out, tax is the flat rate", () => {
  // Annual $250,000, single: 250,000 x .0445 = 11,125; allowance 485 - (240,652 x .013 = 3,128) -> 0.
  assert.equal(withhold(june, 250000, 1, "single").withholdingCents, 1112500);
  // Semiannual $60,000, married: 60,000 x .0445 = 2,670; allowance 485 - (50,652 x .013 = 658) -> 0.
  assert.equal(withhold(june, 60000, 2, "married").withholdingCents, 267000);
  // January-May rate: annual $250,000 x .045 = 11,250.
  assert.equal(withhold(january, 250000, 1, "single").withholdingCents, 1125000);
});

// ---------------------------------------------------------------------------------------
// Wizard facts only (default mapping)
// ---------------------------------------------------------------------------------------

test("UT wizard: single uses the Single column", () => {
  assert.deepEqual(defaultCertificate(june.params, { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 }), {
    utahFilingStatus: "single",
    additionalWithholdingCents: 0,
    exempt: false,
  });
  // Biweekly $2,000: line 2 = 89; line 5 = (2,000 - 360) x .013 = 21; line 6 = 19 - 21 -> 0; tax 89.
  const out = compute(june.params, { periodWagesCents: 200000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(out.withholdingCents, 8900);
  assert.ok(out.assumptions.length >= 3);
});

test("UT wizard: married filing jointly uses the Married column", () => {
  // Biweekly $2,000: line 2 = 89; line 5 = (2,000 - 719) x .013 = 16.65 -> 17; line 6 = 37 - 17 = 20; tax 69.
  const out = compute(june.params, { periodWagesCents: 200000, payPeriodsPerYear: 26, filingStatus: "marriedJoint", dependents: 0, age65OrBlindCount: 0 });
  assert.equal(out.detail.utahFilingStatus, "married");
  assert.equal(out.withholdingCents, 6900);
});

test("UT wizard: head of household and married filing separately use the Single column", () => {
  const base = { periodWagesCents: 50000, payPeriodsPerYear: 52, dependents: 0, age65OrBlindCount: 0 };
  // Weekly $500, single column: line 2 = 22.25 -> 22; line 5 = (500 - 180) x .013 = 4.16 -> 4; line 6 = 5; tax 17.
  const hoh = compute(june.params, { ...base, filingStatus: "headOfHousehold" });
  const separate = compute(june.params, { ...base, filingStatus: "marriedSeparate" });
  assert.equal(hoh.detail.utahFilingStatus, "single");
  assert.equal(hoh.withholdingCents, 1700);
  assert.equal(separate.withholdingCents, 1700);
  // Married column for comparison: line 5 = (500 - 360) x .013 = 1.82 -> 2; line 6 = 17; tax 5.
  assert.equal(compute(june.params, { ...base, filingStatus: "marriedJoint" }).withholdingCents, 500);
});

test("UT wizard: dependents and age-65/blind exemptions do not change Utah withholding", () => {
  const base = { periodWagesCents: 300000, payPeriodsPerYear: 24, filingStatus: "marriedJoint" };
  const none = compute(june.params, { ...base, dependents: 0, age65OrBlindCount: 0 });
  const many = compute(june.params, { ...base, dependents: 4, age65OrBlindCount: 2 });
  assert.equal(none.withholdingCents, many.withholdingCents);
});

test("UT: exempt, additional withholding, zero wages and invalid certificate", () => {
  const base = { periodWagesCents: 200000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.equal(compute(june.params, { ...base, certificate: { exempt: true } }).withholdingCents, 0);
  assert.equal(compute(june.params, { ...base, certificate: { additionalWithholdingCents: 1000 } }).withholdingCents, 9900);
  assert.equal(compute(june.params, { ...base, periodWagesCents: 0 }).withholdingCents, 0);
  assert.throws(() => compute(june.params, { ...base, certificate: { utahFilingStatus: "hoh" } }), TypeError);
});

// ---------------------------------------------------------------------------------------
// Rule pack integrity: every printed schedule figure (Publication 14, pp. 9-10)
// ---------------------------------------------------------------------------------------

test("UT rule packs: Utah Schedules 1-8 hold the printed base allowances and thresholds", () => {
  // [single base allowance, married base allowance, single threshold, married threshold]
  const printed = {
    "2026-06-01": { 52: [9, 19, 180, 360], 26: [19, 37, 360, 719], 24: [20, 40, 390, 779], 12: [40, 81, 779, 1558], 4: [121, 243, 2337, 4674], 2: [243, 485, 4674, 9348], 1: [485, 970, 9348, 18696], 260: [2, 4, 36, 72] },
    "2026-01-01": { 52: [9, 17, 175, 350], 26: [17, 35, 350, 701], 24: [19, 38, 379, 759], 12: [38, 75, 759, 1518], 4: [113, 225, 2277, 4553], 2: [225, 450, 4554, 9107], 1: [450, 900, 9107, 18213], 260: [2, 3, 35, 70] },
  };
  for (const rulePack of packs) {
    assert.equal(rulePack.params.phaseOutRate, 0.013);
    const annual = rulePack.params.schedules[1];
    const annualFigures = [annual.baseAllowance.single, annual.baseAllowance.married, annual.threshold.single, annual.threshold.married];
    assert.deepEqual(Object.keys(rulePack.params.schedules).map(Number).sort((a, b) => a - b), [1, 2, 4, 12, 24, 26, 52, 260]);
    for (const [periods, schedule] of Object.entries(rulePack.params.schedules)) {
      const figures = [schedule.baseAllowance.single, schedule.baseAllowance.married, schedule.threshold.single, schedule.threshold.married];
      assert.deepEqual(figures, printed[rulePack.effectiveFrom][periods], `${rulePack.effectiveFrom} / ${periods} per year`);
      // Each per-period figure is the annual figure divided by the pay periods, rounded half up.
      figures.forEach((figure, index) => {
        assert.ok(D(annualFigures[index]).div(periods).roundToDollar().eq(figure), `${rulePack.effectiveFrom} / ${periods} per year / figure ${index}`);
      });
    }
  }
});
