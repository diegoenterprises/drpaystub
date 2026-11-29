"use strict";

// Michigan withholding tests.
//
// 2026 numbers: 2026 Michigan Income Tax Withholding Guide, Form 446 (Rev. 02-26),
// Michigan Department of Treasury, read 2026-11-29: "Withholding Rate: 4.25%",
// "Personal Exemption Amount: $5,900", and "The withholding rate is 4.25 percent of
// compensation after deducting the personal and dependency exemption allowance."
//
// The 2026 guide prints no worked wage example and Treasury no longer publishes wage
// bracket tables (it points to an online calculator). So the tests come in three groups:
//   1. the 2026 statements the guide does print (zero exemptions, bonuses, $5,900);
//   2. 2026 amounts obtained by applying the printed formula by hand (arithmetic in each
//      comment), cross-checked against the USDA NFC bulletin's annualized formula;
//   3. the same formula.js run with EARLIER years' printed parameters against Treasury's own
//      published worked examples (2020 and 2021 guides) and its last published wage bracket
//      tables (Form 446-T, effective January 1, 2021). These prove the mechanics: proration of
//      the exemption, rounding to the cent, and the 365-day per diem basis.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/MI/formula");
const pack = require("../../services/tax-engine/states/MI/2026");

const cents = (dollars) => Math.round(dollars * 100);

function withhold(params, wages, payPeriodsPerYear, exemptions, extra = {}) {
  return compute(params, {
    periodWagesCents: cents(wages),
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { exemptions, ...extra },
  });
}

const mi2026 = (wages, periods, exemptions, extra) => withhold(pack.params, wages, periods, exemptions, extra).withholdingCents;

// Parameters printed in earlier guides, used only to replay Treasury's published examples and tables.
const PARAMS_2020 = { rate: 0.0425, personalExemption: 4750, dailyPayPeriodsPerYear: 365 }; // Form 446 (Rev. 12-19)
const PARAMS_2021 = { rate: 0.0425, personalExemption: 4900, dailyPayPeriodsPerYear: 365 }; // Form 446 (Rev. 12-20)

test("MI 2026 pack: rate 4.25% and personal exemption $5,900 (Form 446 Rev. 02-26, p. 1 header)", () => {
  assert.equal(pack.stateCode, "MI");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.effectiveFrom, "2026-01-01");
  assert.equal(pack.params.rate, 0.0425);
  assert.equal(pack.params.personalExemption, 5900);
  assert.equal(pack.params.dailyPayPeriodsPerYear, 365);
});

test("MI 2026: zero exemptions withhold 4.25% of compensation (Form 446 p. 4 'based on zero exemptions'; p. 2 bonuses: payment x 0.0425)", () => {
  assert.equal(mi2026(1000, 52, 0), 4250);
  assert.equal(mi2026(2500, 26, 0), 10625);
  assert.equal(mi2026(123.45, 12, 0), 525); // 5.246625
  assert.equal(mi2026(100000, 1, 0), 425000);
});

test("MI 2026: 4.25% of compensation after the $5,900 exemption allowance, weekly and bi-weekly", () => {
  // Weekly $1,000, 1 exemption: (1,000 - 5,900/52) x 4.25% = 886.538462 x .0425 = 37.6779
  assert.equal(mi2026(1000, 52, 1), 3768);
  // Weekly $1,000, 2 exemptions: (1,000 - 226.923077) x .0425 = 32.8558
  assert.equal(mi2026(1000, 52, 2), 3286);
  // Bi-weekly $2,000, 1 exemption: (2,000 - 226.923077) x .0425 = 75.3558
  assert.equal(mi2026(2000, 26, 1), 7536);
  // Bi-weekly $2,000, 4 exemptions: (2,000 - 907.692308) x .0425 = 46.4231
  assert.equal(mi2026(2000, 26, 4), 4642);
});

test("MI 2026: semi-monthly, monthly, quarterly, semiannual and annual pay periods", () => {
  // Semi-monthly $3,000, 2 exemptions: (3,000 - 491.666667) x .0425 = 106.6042
  assert.equal(mi2026(3000, 24, 2), 10660);
  // Monthly $6,000, 3 exemptions: (6,000 - 1,475) x .0425 = 192.3125
  assert.equal(mi2026(6000, 12, 3), 19231);
  // Quarterly $15,000, 2 exemptions: (15,000 - 2,950) x .0425 = 512.125 -> half a cent rounds up
  assert.equal(mi2026(15000, 4, 2), 51213);
  // Semiannual $30,000, 1 exemption: (30,000 - 2,950) x .0425 = 1,149.625 -> 1,149.63
  assert.equal(mi2026(30000, 2, 1), 114963);
  // Annual $60,000, 1 exemption: (60,000 - 5,900) x .0425 = 2,299.25
  assert.equal(mi2026(60000, 1, 1), 229925);
});

test("MI 2026: low and high wages; wages at or below the allowance withhold nothing", () => {
  assert.equal(mi2026(0, 26, 1), 0);
  assert.equal(mi2026(100, 52, 1), 0); // allowance 113.46 a week
  assert.equal(mi2026(800, 52, 10), 0); // allowance 1,134.62 a week
  // Monthly $50,000, 2 exemptions: (50,000 - 983.333333) x .0425 = 2,083.2083
  assert.equal(mi2026(50000, 12, 2), 208321);
});

test("MI 2026: agrees with the USDA NFC annualized formula (NFC-26-1781704387: (annual wages - $5,900 x exemptions) x 4.25% / pay dates)", () => {
  // Bi-weekly $2,000, 1 exemption: (52,000 - 5,900) x .0425 / 26 = 1,959.25 / 26 = 75.3558
  assert.equal(mi2026(2000, 26, 1), 7536);
  // Bi-weekly $3,461.54, 3 exemptions: (90,000.04 - 17,700) x .0425 / 26 = 118.1827
  assert.equal(mi2026(3461.54, 26, 3), 11818);
});

test("MI 2026: per-period exemption allowance $5,900 / pay periods (monthly $491.67, bi-weekly $226.92, weekly $113.46, per diem $16.16)", () => {
  const allowance = (periods) => Number(withhold(pack.params, 5000, periods, 1).detail.exemptionAllowancePerPeriod).toFixed(2);
  assert.equal(allowance(12), "491.67");
  assert.equal(allowance(26), "226.92");
  assert.equal(allowance(52), "113.46");
  assert.equal(allowance(24), "245.83");
  assert.equal(allowance(260), "16.16"); // 5,900 / 365
  // Daily $250, 1 exemption: (250 - 16.164384) x .0425 = 9.9380
  const daily = withhold(pack.params, 250, 260, 1);
  assert.equal(daily.withholdingCents, 994);
  assert.equal(daily.detail.payPeriodsPerYear, "365");
  assert.ok(daily.assumptions.some((line) => line.includes("365")));
});

test("MI method check: 2020 guide worked examples (Form 446 Rev. 12-19, exemption $4,750: $5.84 and $15.94)", () => {
  // Example 1: $2,200 monthly less the $1,666.67 pension deduction = $533.33; 1 exemption ($395.83) -> $5.84
  assert.equal(withhold(PARAMS_2020, 533.33, 12, 1).withholdingCents, 584);
  // Example 2: $4,500 monthly less $3,333.33 = $1,166.67; 2 exemptions -> $15.94
  assert.equal(withhold(PARAMS_2020, 1166.67, 12, 2).withholdingCents, 1594);
});

test("MI method check: 2021 guide worked example 2 (Form 446 Rev. 12-20, exemption $4,900, $408.33 a month: $14.88)", () => {
  // $4,500 monthly less the $3,333.33 pension deduction = $1,166.67; 2 exemptions -> $14.88
  assert.equal(withhold(PARAMS_2021, 1166.67, 12, 2).withholdingCents, 1488);
});

test("MI method check: Form 446-T tables effective January 1, 2021 (weekly, bi-weekly, semi-monthly, monthly, per diem)", () => {
  // Each table amount is the zero-exemption tax at the bracket midpoint, rounded to the cent, less a
  // per-exemption credit that was itself rounded to the cent (weekly $4.00, bi-weekly $8.01,
  // semi-monthly $8.68, monthly $17.35, per diem $0.57). The exact formula can therefore differ from
  // the table by up to half a cent per exemption plus one cent of rounding: the zero-exemption column
  // must match exactly, column n within ceil(n / 2) + 1 cents.
  const tables = [
    // [payPeriodsPerYear, wage at which the row is evaluated, [amounts for 0, 1, 2 ... exemptions]]
    [52, 286, [12.16, 8.16, 4.16, 0.16]], // weekly 284-288
    [52, 322, [13.69, 9.69, 5.69, 1.69]], // weekly 320-324
    [52, 402, [17.09, 13.09, 9.09, 5.09]], // weekly 400-404
    [52, 502, [21.34, 17.34, 13.34, 9.34, 5.34, 1.34]], // weekly 500-504
    [52, 600, [25.5, 21.5, 17.5, 13.5, 9.5, 5.5, 1.5]], // weekly "4.25% of excess over 600.00 plus"
    [26, 802, [34.09, 26.08, 18.07, 10.06, 2.05]], // bi-weekly 798-806
    [26, 1206, [51.26, 43.25, 35.24, 27.23, 19.22, 11.21, 3.2]], // bi-weekly "excess over 1206.00 plus"
    [24, 1264, [53.72, 45.04, 36.36, 27.68, 19.0, 10.32, 1.64]], // semi-monthly "excess over 1264.00 plus"
    [12, 1448, [61.54, 44.19, 26.84, 9.49]], // monthly 1440-1456
    [12, 1608, [68.34, 50.99, 33.64, 16.29]], // monthly 1600-1616
    [12, 2512, [106.76, 89.41, 72.06]], // monthly "excess over 2512.00 plus"
    [260, 40.5, [1.72, 1.15, 0.58, 0.01]], // per diem 40-41
    [260, 60.5, [2.57, 2.0, 1.43, 0.86]], // per diem 60-61
    [260, 80, [3.4, 2.83, 2.26]], // per diem "4.25% of excess over 80.00 plus"
  ];
  for (const [periods, wages, amounts] of tables) {
    amounts.forEach((expected, exemptions) => {
      const actual = withhold(PARAMS_2021, wages, periods, exemptions).withholdingCents;
      const tolerance = exemptions === 0 ? 0 : Math.ceil(exemptions / 2) + 1;
      assert.ok(
        Math.abs(actual - cents(expected)) <= tolerance,
        `${periods} periods, wages ${wages}, ${exemptions} exemptions: ${actual} vs table ${cents(expected)}`
      );
    });
  }
});

test("MI method check: the 2021 per diem table ('This table is based on 365 days per year') is matched to the cent", () => {
  // Per-exemption credit $0.57 a day = $4,900 / 365 x 4.25%. A 260-day basis would give $0.80.
  for (const [wages, amounts] of [[40.5, [1.72, 1.15, 0.58, 0.01]], [60.5, [2.57, 2.0, 1.43, 0.86]], [80, [3.4, 2.83, 2.26]]]) {
    amounts.forEach((expected, exemptions) => {
      assert.equal(withhold(PARAMS_2021, wages, 260, exemptions).withholdingCents, cents(expected));
    });
  }
});

test("MI 2026: Form MI-W4 line 7 additional amount is added; line 8 exemption withholds nothing", () => {
  assert.equal(mi2026(2000, 26, 1, { additionalWithholdingCents: 1500 }), 9036);
  assert.equal(mi2026(0, 26, 1, { additionalWithholdingCents: 1500 }), 0);
  const exempt = withhold(pack.params, 2000, 26, 1, { exempt: true });
  assert.equal(exempt.withholdingCents, 0);
  assert.ok(exempt.assumptions.some((line) => line.includes("line 8")));
  assert.deepEqual(exempt.localComponents, []);
});

test("MI 2026 wizard facts: single, no dependents, bi-weekly $2,000 -> 1 exemption", () => {
  const input = { periodWagesCents: 200000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.deepEqual(defaultCertificate(pack.params, input), { exemptions: 1, additionalWithholdingCents: 0, exempt: false });
  const out = compute(pack.params, input);
  assert.equal(out.withholdingCents, 7536);
  assert.equal(out.assumptions.length, 1);
  assert.match(out.assumptions[0], /line 6 = 1 exemption/);
  assert.deepEqual(out.localComponents, []);
});

test("MI 2026 wizard facts: married filing jointly, 2 dependents, monthly $6,000 -> 4 exemptions", () => {
  const out = compute(pack.params, {
    periodWagesCents: 600000, payPeriodsPerYear: 12, filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 0,
  });
  assert.equal(out.detail.exemptions, "4");
  // (6,000 - 23,600/12) x .0425 = 4,033.333333 x .0425 = 171.4167
  assert.equal(out.withholdingCents, 17142);
});

test("MI 2026 wizard facts: head of household, 1 dependent, weekly $1,000 -> 2 exemptions; age-65/blind count adds none", () => {
  const out = compute(pack.params, {
    periodWagesCents: 100000, payPeriodsPerYear: 52, filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 1,
  });
  assert.equal(out.detail.exemptions, "2");
  // (1,000 - 226.923077) x .0425 = 32.8558
  assert.equal(out.withholdingCents, 3286);
  assert.ok(out.assumptions.some((line) => line.includes("special exemptions")));
});

test("MI 2026 wizard facts: married filing separately maps like single (1 exemption)", () => {
  const base = { periodWagesCents: 300000, payPeriodsPerYear: 24, dependents: 0, age65OrBlindCount: 0 };
  const separate = compute(pack.params, { ...base, filingStatus: "marriedSeparate" });
  // (3,000 - 245.833333) x .0425 = 117.0521
  assert.equal(separate.withholdingCents, 11705);
  assert.equal(separate.withholdingCents, compute(pack.params, { ...base, filingStatus: "single" }).withholdingCents);
});

test("MI 2026: invalid certificate values are rejected", () => {
  assert.throws(() => withhold(pack.params, 800, 52, -1), TypeError);
  assert.throws(() => withhold(pack.params, 800, 52, 1.5), TypeError);
});
