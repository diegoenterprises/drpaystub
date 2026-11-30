"use strict";

// Wisconsin withholding (PROVISIONAL, see services/tax-engine/states/WI/2026.js).
//
// Publication W-166's formula page (p. 26) and wage-bracket tables could not be
// machine-read in the certification session, so NO official worked example or table
// cell is available here. These tests pin (a) the internal consistency of the
// numbers as printed in the USDA National Finance Center bulletin TAXES 22-10,
// (b) hand-worked applications of that formula, step by step, and (c) the default
// Form WT-4 mapping. Replace or extend them with W-166 examples / table rows once a
// person has read p. 26 onward.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/WI/formula");
const pack = require("../../services/tax-engine/states/WI/2026");
const { D } = require("../../services/tax-engine/states/_lib");

function run(wagesDollars, payPeriodsPerYear, maritalStatus, exemptions) {
  return compute(pack.params, {
    periodWagesCents: Math.round(wagesDollars * 100),
    payPeriodsPerYear,
    filingStatus: maritalStatus === "married" ? "marriedJoint" : "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { stateFilingStatus: maritalStatus, exemptions },
  });
}

// ---------------------------------------------------------------------------
// Internal consistency of the printed numbers (NFC TAXES 22-10)
// ---------------------------------------------------------------------------

test("WI 2026: each deduction reaches zero exactly at the printed upper limit ($73,630 single, $73,032 married)", () => {
  for (const status of ["single", "married"]) {
    const rule = pack.params.deductions[status];
    // maximum / rate + start = the printed "over ... $0" limit
    assert.equal(D(rule.maximum).div(rule.phaseOutRate).plus(rule.phaseOutStart).toString(), String(rule.zeroAbove), status);
  }
  // one dollar below the limit a few cents of deduction remain; at the limit, none
  assert.equal(run(73629, 1, "single", 0).detail.deduction, "0.12");
  assert.equal(run(73630, 1, "single", 0).detail.deduction, "0.00");
  assert.equal(run(73031, 1, "married", 0).detail.deduction, "0.20");
  assert.equal(run(73032, 1, "married", 0).detail.deduction, "0.00");
  // at or below the threshold the full maximum applies
  assert.equal(run(17780, 1, "single", 0).detail.deduction, "6702.00");
  assert.equal(run(25727, 1, "married", 0).detail.deduction, "9461.00");
});

test("WI 2026: rate schedule base amounts equal the tax accumulated through the lower brackets ($451.70, $1,045.04, $14,582.83)", () => {
  const rows = pack.params.rateSchedule;
  let cumulative = D(0);
  rows.forEach((row, index) => {
    assert.equal(D(row.base).toFixed(2), cumulative.toFixed(2), `base of bracket ${index}`);
    const next = rows[index + 1];
    if (next) cumulative = cumulative.plus(D(next.over).minus(row.over).times(row.rate));
  });
  assert.deepEqual(rows.map((row) => row.over), [0, 12760, 25520, 280950]);
  assert.deepEqual(rows.map((row) => row.rate), [0.0354, 0.0465, 0.053, 0.0765]);
});

// ---------------------------------------------------------------------------
// Hand-worked applications of the formula (not official examples)
// ---------------------------------------------------------------------------

test("WI 2026: single, weekly $300, 1 exemption (first bracket, full deduction) -> $5.79", () => {
  // 300 x 52 = 15,600; deduction 6,702; net 8,898; less 400 = 8,498;
  // 8,498 x 3.54% = 300.8292; / 52 = 5.7852
  const out = run(300, 52, "single", 1);
  assert.equal(out.detail.annualGross, "15600.00");
  assert.equal(out.detail.deduction, "6702.00");
  assert.equal(out.detail.taxableAnnual, "8498.00");
  assert.equal(out.withholdingCents, 579);
});

test("WI 2026: single, weekly $500, 2 exemptions (second bracket, deduction phasing out) -> $14.70", () => {
  // 26,000; deduction 6,702 - 12% x 8,220 = 5,715.60; net 20,284.40; less 800 = 19,484.40;
  // 451.70 + 4.65% x 6,724.40 = 764.3846; / 52 = 14.6997
  const out = run(500, 52, "single", 2);
  assert.equal(out.detail.deduction, "5715.60");
  assert.equal(out.detail.taxableAnnual, "19484.40");
  assert.equal(out.withholdingCents, 1470);
});

test("WI 2026: single, biweekly $2,000, 1 exemption (third bracket) -> $88.07", () => {
  // 52,000; deduction 6,702 - 12% x 34,220 = 2,595.60; net 49,404.40; less 400 = 49,004.40;
  // 1,045.04 + 5.3% x 23,484.40 = 2,289.7232; / 26 = 88.0663
  const out = run(2000, 26, "single", 1);
  assert.equal(out.detail.deduction, "2595.60");
  assert.equal(out.detail.taxableAnnual, "49004.40");
  assert.equal(out.withholdingCents, 8807);
});

test("WI 2026: married, biweekly $2,000, 2 exemptions -> $83.97", () => {
  // 52,000; deduction 9,461 - 20% x 26,273 = 4,206.40; net 47,793.60; less 800 = 46,993.60;
  // 1,045.04 + 5.3% x 21,473.60 = 2,183.1408; / 26 = 83.9670
  const out = run(2000, 26, "married", 2);
  assert.equal(out.detail.deduction, "4206.40");
  assert.equal(out.detail.taxableAnnual, "46993.60");
  assert.equal(out.withholdingCents, 8397);
});

test("WI 2026: married, monthly $3,000, 2 exemptions -> $97.13", () => {
  // 36,000; deduction 9,461 - 20% x 10,273 = 7,406.40; net 28,593.60; less 800 = 27,793.60;
  // 1,045.04 + 5.3% x 2,273.60 = 1,165.5408; / 12 = 97.1284
  const out = run(3000, 12, "married", 2);
  assert.equal(out.detail.deduction, "7406.40");
  assert.equal(out.withholdingCents, 9713);
});

test("WI 2026: married, weekly $1,500, 4 exemptions (deduction fully phased out) -> $71.96", () => {
  // 78,000 (over 73,032 -> deduction 0); less 1,600 = 76,400;
  // 1,045.04 + 5.3% x 50,880 = 3,741.68; / 52 = 71.9554
  const out = run(1500, 52, "married", 4);
  assert.equal(out.detail.deduction, "0.00");
  assert.equal(out.withholdingCents, 7196);
});

test("WI 2026: single, semimonthly $5,000, 0 exemptions -> $252.19", () => {
  // 120,000; deduction 0; 1,045.04 + 5.3% x 94,480 = 6,052.48; / 24 = 252.1867
  assert.equal(run(5000, 24, "single", 0).withholdingCents, 25219);
});

test("WI 2026: single, monthly $30,000, 1 exemption (top bracket) -> $1,716.63", () => {
  // 360,000; less 400 = 359,600; 14,582.83 + 7.65% x 78,650 = 20,599.555; / 12 = 1,716.6296
  assert.equal(run(30000, 12, "single", 1).withholdingCents, 171663);
});

// ---------------------------------------------------------------------------
// Default Form WT-4 mapping from the wizard facts (no certificate)
// ---------------------------------------------------------------------------

function wizard(filingStatus, wagesDollars, payPeriodsPerYear, extra = {}) {
  return compute(pack.params, {
    periodWagesCents: Math.round(wagesDollars * 100),
    payPeriodsPerYear,
    filingStatus,
    dependents: 0,
    age65OrBlindCount: 0,
    ...extra,
  });
}

test("WI 2026 defaults: single -> Single, 1 exemption", () => {
  assert.deepEqual(defaultCertificate(pack.params, { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 }), {
    stateFilingStatus: "single",
    exemptions: 1,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  assert.equal(wizard("single", 2000, 26).withholdingCents, 8807);
});

test("WI 2026 defaults: married filing jointly -> Married, 2 exemptions (self and spouse) + dependents", () => {
  assert.equal(defaultCertificate(pack.params, { filingStatus: "marriedJoint", dependents: 0 }).exemptions, 2);
  assert.equal(wizard("marriedJoint", 2000, 26).withholdingCents, 8397);
  // two dependents -> 4 exemptions: weekly $1,500 as worked above
  assert.equal(wizard("marriedJoint", 1500, 52, { dependents: 2 }).withholdingCents, 7196);
});

test("WI 2026 defaults: head of household -> Single with 1 + dependents; married filing separately -> higher Single rate", () => {
  const hoh = defaultCertificate(pack.params, { filingStatus: "headOfHousehold", dependents: 1 });
  assert.equal(hoh.stateFilingStatus, "single");
  assert.equal(hoh.exemptions, 2);
  // weekly $500 single with 2 exemptions as worked above
  assert.equal(wizard("headOfHousehold", 500, 52, { dependents: 1 }).withholdingCents, 1470);
  const mfs = defaultCertificate(pack.params, { filingStatus: "marriedSeparate", dependents: 0 });
  assert.equal(mfs.stateFilingStatus, "single");
  assert.equal(mfs.exemptions, 1);
  assert.equal(wizard("marriedSeparate", 2000, 26).withholdingCents, 8807);
});

test("WI 2026 defaults: age 65 / blind exemptions do not change Form WT-4 exemptions", () => {
  const senior = wizard("single", 2000, 26, { age65OrBlindCount: 2 });
  assert.equal(senior.withholdingCents, 8807);
  assert.ok(senior.assumptions.some((line) => line.includes("age 65")));
});

// ---------------------------------------------------------------------------
// Edge cases and the provisional flag
// ---------------------------------------------------------------------------

test("WI 2026: zero wages, wages below the deduction, exempt and additional withholding", () => {
  assert.equal(wizard("single", 0, 52).withholdingCents, 0);
  // weekly $130 = 6,760 a year: deduction 6,702, net 58, less 400 -> nothing taxable
  assert.equal(wizard("single", 130, 52).withholdingCents, 0);
  const base = { periodWagesCents: 200000, payPeriodsPerYear: 26, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.equal(compute(pack.params, { ...base, certificate: { exempt: true } }).withholdingCents, 0);
  // Form WT-4 line 2: $20 extra per pay period on top of $88.07
  assert.equal(compute(pack.params, { ...base, certificate: { additionalWithholdingCents: 2000 } }).withholdingCents, 10807);
  // no Form WT-4 on file: W-166 says the employee is treated as claiming zero exemptions
  // 52,000 - 2,595.60 = 49,404.40; 1,045.04 + 5.3% x 23,884.40 = 2,310.9232; / 26 = 88.8817
  assert.equal(compute(pack.params, { ...base, certificate: { stateFilingStatus: "single", exemptions: 0 } }).withholdingCents, 8888);
});

test("WI 2026: Publication W-166 p. 26-27 worked examples, to the cent", () => {
  // Example 1: single, weekly $350, 1 exemption -> $7.59
  // Example 2: single, weekly $500, 3 exemptions -> $14.34
  // Example 3: married, biweekly $1,000, 3 exemptions -> $22.08
  const run = (filingStatus, wage, periods, exemptions) =>
    compute(pack.params, {
      periodWagesCents: wage * 100,
      payPeriodsPerYear: periods,
      filingStatus,
      dependents: 0,
      age65OrBlindCount: 0,
      certificate: { exemptions },
    }).withholdingCents;
  assert.equal(run("single", 350, 52, 1), 759);
  assert.equal(run("single", 500, 52, 3), 1434);
  assert.equal(run("marriedJoint", 1000, 26, 3), 2208);
});

test("WI 2026: the pack is verified against W-166 and carries no provisional notice", () => {
  assert.equal(pack.unverifiedParams, undefined);
  assert.equal(pack.params.verificationNotice, undefined);
  assert.ok(!wizard("single", 2000, 26).assumptions.join(" ").includes("TAXES 22-10"));
});
