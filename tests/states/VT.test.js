"use strict";

// Vermont withholding tests. PROVISIONAL MODULE: Vermont is reported BLOCKED.
//
// The 2026 edition of Vermont publication GB-1210 could not be opened, so:
//   * the formula mechanics are tested against the official worked example of
//     the 2021 edition of GB-1210 (the only edition that loaded), with that
//     edition's own annual tables and allowance value;
//   * the 2026 spot values are hand-computed from the annual tables in USDA
//     National Finance Center bulletin NFC-26-1780320782, the only source of
//     the 2026 numbers. They pin the arithmetic, not Vermont's own figures.
// Replace the 2026 spot values with the GB-1210-2026 worked example and wage
// bracket chart cells once that booklet has been read (see
// docs/certification/states/VT.md).

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/VT/formula");
const pack = require("../../services/tax-engine/states/VT/2026");

// GB-1210, 2021 edition (effective 01/01/2021 to 12/31/2021), Vermont Percentage
// Method Withholding Tables, annual payroll period; one allowance = $4,400.00.
const GB1210_2021 = {
  allowanceValue: 4400,
  rateSchedules: {
    S: [
      { over: 0, base: 0, rate: 0 },
      { over: 3175, base: 0, rate: 0.0335 },
      { over: 44125, base: 1371.83, rate: 0.066 },
      { over: 102375, base: 5216.33, rate: 0.076 },
      { over: 210125, base: 13405.33, rate: 0.0875 },
    ],
    M: [
      { over: 0, base: 0, rate: 0 },
      { over: 9525, base: 0, rate: 0.0335 },
      { over: 77925, base: 2291.4, rate: 0.066 },
      { over: 174875, base: 8690.1, rate: 0.076 },
      { over: 261475, base: 15271.7, rate: 0.0875 },
    ],
  },
  certificateDefaults: pack.params.certificateDefaults,
};

function withhold(params, periodWagesCents, payPeriodsPerYear, stateFilingStatus, allowances, extra = {}) {
  return compute(params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { stateFilingStatus, allowances, ...extra },
  });
}

test("VT formula: official worked example of GB-1210 (2021 edition): $1,800 weekly, married, 2 allowances -> $52.79", () => {
  // Booklet: 2 x $84.62 = $169.24; $1,800 - $169.24 = $1,630.76; married weekly table
  // $44.09 + 6.60% of the excess over $1,499 = $52.79.
  // Annualized: 93,600 - 8,800 = 84,800; $2,291.40 + 6.60% x 6,875 = 2,745.15; / 52 = $52.79.
  const out = withhold(GB1210_2021, 180000, 52, "M", 2);
  assert.equal(out.detail.annualTaxableWages, "84800.00");
  assert.equal(out.detail.annualTax, "2745.15");
  assert.equal(out.withholdingCents, 5279);
});

test("VT 2026 (provisional): pack is flagged as unverified and every result says so", () => {
  assert.equal(pack.stateCode, "VT");
  assert.equal(pack.stateName, "VERMONT");
  assert.equal(pack.taxYear, 2026);
  assert.ok(Object.keys(pack.unverifiedParams).length >= 5);
  assert.match(pack.params.verificationNotice, /NFC-26-1780320782/);
  const out = withhold(pack.params, 100000, 52, "S", 1);
  assert.ok(out.assumptions.includes(pack.params.verificationNotice));
});

test("VT 2026 (provisional): NFC-26-1780320782 annual tables are internally consistent", () => {
  // Each base amount equals the tax accumulated through the lower rows, to the cent.
  for (const rows of Object.values(pack.params.rateSchedules)) {
    for (let i = 1; i < rows.length; i += 1) {
      const lower = rows[i - 1];
      const accumulatedCents = Math.round(lower.base * 100 + (rows[i].over - lower.over) * lower.rate * 100);
      assert.ok(Math.abs(accumulatedCents - Math.round(rows[i].base * 100)) <= 1, `row over ${rows[i].over}`);
    }
  }
  assert.equal(pack.params.allowanceValue, 5400);
});

test("VT 2026 (provisional): spot values hand-computed from the NFC annual tables, four pay frequencies", () => {
  // Weekly $1,000, single, 1 allowance: 52,000 - 5,400 = 46,600; 3.35% x (46,600 - 3,925) = 1,429.6125; / 52 = $27.49
  assert.equal(withhold(pack.params, 100000, 52, "S", 1).withholdingCents, 2749);
  // Weekly $2,500, single, 2 allowances: 130,000 - 10,800 = 119,200; $1,700.13 + 6.60% x 64,525 = 5,958.78; / 52 = $114.59
  assert.equal(withhold(pack.params, 250000, 52, "S", 2).withholdingCents, 11459);
  // Biweekly $4,000, married, 2 allowances: 104,000 - 10,800 = 93,200; 3.35% x (93,200 - 11,775) = 2,727.7375; / 26 = $104.91
  assert.equal(withhold(pack.params, 400000, 26, "M", 2).withholdingCents, 10491);
  // Monthly $12,000, single, 0 allowances: 144,000; $6,458.73 + 7.60% x 17,225 = 7,767.83; / 12 = $647.32
  assert.equal(withhold(pack.params, 1200000, 12, "S", 0).withholdingCents, 64732);
  // Semimonthly $15,000, married, 3 allowances: 360,000 - 16,200 = 343,800;
  // $18,915.55 + 8.75% x 19,975 = 20,663.3625; / 24 = $860.97
  assert.equal(withhold(pack.params, 1500000, 24, "M", 3).withholdingCents, 86097);
});

test("VT 2026 (provisional): zero bracket, zero wages, additional withholding and exemption", () => {
  // Weekly $150, single, 1 allowance: 7,800 - 5,400 = 2,400, not over $3,925 -> $0.
  assert.equal(withhold(pack.params, 15000, 52, "S", 1).withholdingCents, 0);
  assert.equal(withhold(pack.params, 0, 26, "M", 0).withholdingCents, 0);
  assert.equal(withhold(pack.params, 100000, 52, "S", 1, { additionalWithholdingCents: 1000 }).withholdingCents, 3749);
  assert.equal(withhold(pack.params, 100000, 52, "S", 1, { exempt: true }).withholdingCents, 0);
});

test("VT 2026 wizard defaults: single, no dependents -> Single table, 1 allowance", () => {
  const facts = { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.deepEqual(defaultCertificate(pack.params, facts), {
    stateFilingStatus: "S",
    allowances: 1,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  const out = compute(pack.params, { periodWagesCents: 100000, payPeriodsPerYear: 52, ...facts });
  assert.equal(out.withholdingCents, 2749);
  assert.deepEqual(out.localComponents, []);
});

test("VT 2026 wizard defaults: married filing jointly with 2 dependents -> Married table, 4 allowances", () => {
  const facts = { filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 0 };
  const cert = defaultCertificate(pack.params, facts);
  assert.equal(cert.stateFilingStatus, "M");
  assert.equal(cert.allowances, 4);
  const out = compute(pack.params, { periodWagesCents: 400000, payPeriodsPerYear: 26, ...facts });
  // 104,000 - 21,600 = 82,400; 3.35% x (82,400 - 11,775) = 2,365.9375; / 26 = $91.00
  assert.equal(out.withholdingCents, 9100);
});

test("VT 2026 wizard defaults: head of household with 1 dependent and married filing separately use the Single table", () => {
  const hoh = { filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 0 };
  const cert = defaultCertificate(pack.params, hoh);
  assert.equal(cert.stateFilingStatus, "S");
  assert.equal(cert.allowances, 2);
  const out = compute(pack.params, { periodWagesCents: 500000, payPeriodsPerYear: 12, ...hoh });
  // 60,000 - 10,800 = 49,200; 3.35% x (49,200 - 3,925) = 1,516.7125; / 12 = $126.39
  assert.equal(out.withholdingCents, 12639);
  const wages = { periodWagesCents: 300000, payPeriodsPerYear: 24 };
  const single = compute(pack.params, { ...wages, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 });
  const separate = compute(pack.params, { ...wages, filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 2 });
  assert.equal(separate.withholdingCents, single.withholdingCents);
});
