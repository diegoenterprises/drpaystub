"use strict";

// Vermont withholding tests against Vermont Department of Taxes publication
// GB-1210-2026 (read in full on 2026-11-30) and Form W-4VT (Rev. 12/18).
//   * the booklet's 2026 worked example ($1,800 weekly, married, 2 allowances = $45.77)
//   * wage bracket chart cells (charts print whole dollars: the percentage method
//     at the bracket midpoint, rounded to the dollar)
//   * the 2021 edition's worked example, which still pins the annualized fallback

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

test("VT 2026: GB-1210-2026 worked example: $1,800 weekly, married, 2 allowances -> $45.77", () => {
  // Booklet: 2 x $103.85 = $207.70; $1,800 - $207.70 = $1,592.30; WEEKLY Married over $226:
  // $0.00 + 3.35% x $1,366.30 = $45.77.
  const out = withhold(pack.params, 180000, 52, "M", 2);
  assert.equal(out.detail.allowanceAmount, "207.70");
  assert.equal(out.detail.taxableWages, "1592.30");
  assert.equal(out.withholdingCents, 4577);
  assert.match(out.detail.method, /printed table for 52/);
});

test("VT 2026: pack is official, sourced to GB-1210-2026, no provisional notice", () => {
  assert.equal(pack.stateCode, "VT");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.status, "official");
  assert.equal(pack.unverifiedParams, undefined);
  assert.equal(pack.params.verificationNotice, undefined);
  assert.match(pack.sources[0].url, /GB-1210-2026\.pdf$/);
  const out = withhold(pack.params, 100000, 52, "S", 1);
  assert.ok(!out.assumptions.some((a) => /NFC|provisional|not from Vermont/i.test(a)));
});

test("VT 2026: printed tables chain (each base = tax through the lower rows) and allowance values", () => {
  const expected = { 52: 103.85, 26: 207.69, 24: 225, 12: 450, 4: 1350, 1: 5400 };
  for (const [periods, table] of Object.entries(pack.params.periodTables)) {
    assert.equal(table.allowanceValue, expected[periods], `allowance ${periods}`);
    for (const rows of [table.S, table.M]) {
      for (let i = 2; i < rows.length; i += 1) {
        const lower = rows[i - 1];
        const accumulated = Math.round((lower.base + (rows[i].over - lower.over) * lower.rate) * 100);
        assert.ok(Math.abs(accumulated - Math.round(rows[i].base * 100)) <= 1, `${periods} over ${rows[i].over}`);
      }
    }
  }
  assert.equal(pack.params.dailyTable.allowanceValue, 20.77);
  assert.deepEqual(pack.params.rateSchedules, { S: pack.params.periodTables[1].S, M: pack.params.periodTables[1].M });
});

test("VT 2026: wage bracket chart cells (Single and Married weekly) equal the method at the bracket midpoint", () => {
  // [at least, but less than, table, allowances, chart amount] from GB-1210-2026 "Single Weekly" / "Married Weekly".
  const cells = [
    [175, 190, "S", 0, 4],
    [1000, 1015, "S", 0, 31],
    [1150, 1165, "S", 0, 40],
    [1150, 1165, "S", 1, 33],
    [1165, 1180, "S", 4, 23],
    [1305, 1320, "M", 1, 33],
    [1320, 1335, "M", 0, 37],
    [1170, 1185, "M", 9, 1],
  ];
  for (const [low, high, status, allowances, chart] of cells) {
    const midCents = Math.round(((low + high) / 2) * 100);
    const cents = withhold(pack.params, midCents, 52, status, allowances).withholdingCents;
    assert.equal(Math.round(cents / 100), chart, `${status} ${low}-${high} x${allowances}`);
  }
});

test("VT 2026: printed tables, five pay frequencies (hand computed from the booklet)", () => {
  // Weekly $1,000, S, 1: 1,000 - 103.85 = 896.15; 3.35% x (896.15 - 75) = 27.508 -> $27.51
  assert.equal(withhold(pack.params, 100000, 52, "S", 1).withholdingCents, 2751);
  // Weekly $2,500, S, 2: 2,500 - 207.70 = 2,292.30; 32.70 + 6.60% x 1,241.30 = 114.626 -> $114.63
  assert.equal(withhold(pack.params, 250000, 52, "S", 2).withholdingCents, 11463);
  // Biweekly $4,000, M, 2: 4,000 - 415.38 = 3,584.62; 3.35% x 3,131.62 = 104.909 -> $104.91
  assert.equal(withhold(pack.params, 400000, 26, "M", 2).withholdingCents, 10491);
  // Monthly $12,000, S, 0: 538.27 + 7.60% x 1,435 = $647.33
  assert.equal(withhold(pack.params, 1200000, 12, "S", 0).withholdingCents, 64733);
  // Semimonthly $15,000, M, 3: 15,000 - 675 = 14,325; 788.15 + 8.75% x 832 = $860.95
  assert.equal(withhold(pack.params, 1500000, 24, "M", 3).withholdingCents, 86095);
  // Quarterly $20,000, S, 1: 20,000 - 1,350 = 18,650; 425.05 + 6.60% x 4,981 = 753.796 -> $753.80
  assert.equal(withhold(pack.params, 2000000, 4, "S", 1).withholdingCents, 75380);
});

test("VT 2026: daily table and the annualized fallback for semiannual pay", () => {
  // Daily $200, S, 1: 200 - 20.77 = 179.23; 3.35% x (179.23 - 15.10) = 5.498 -> $5.50
  const daily = withhold(pack.params, 20000, 260, "S", 1);
  assert.equal(daily.withholdingCents, 550);
  assert.match(daily.detail.method, /daily/);
  // Semiannual $30,000, S, 1: 60,000 - 5,400 = 54,600; 3.35% x 50,675 = 1,697.6125; / 2 = $848.81
  const semi = withhold(pack.params, 3000000, 2, "S", 1);
  assert.equal(semi.withholdingCents, 84881);
  assert.match(semi.detail.method, /annualized/);
});

test("VT 2026: zero bracket, zero wages, additional withholding and exemption", () => {
  // Weekly $150, S, 1: 150 - 103.85 = 46.15, not over $75 -> $0.
  assert.equal(withhold(pack.params, 15000, 52, "S", 1).withholdingCents, 0);
  assert.equal(withhold(pack.params, 0, 26, "M", 0).withholdingCents, 0);
  assert.equal(withhold(pack.params, 100000, 52, "S", 1, { additionalWithholdingCents: 1000 }).withholdingCents, 3751);
  assert.equal(withhold(pack.params, 100000, 52, "S", 1, { exempt: true }).withholdingCents, 0);
});

test("VT 2026 W-4VT defaults: single, no dependents -> Single table, 1 allowance (line 1)", () => {
  const facts = { filingStatus: "single", dependents: 0, age65OrBlindCount: 0 };
  assert.deepEqual(defaultCertificate(pack.params, facts), {
    stateFilingStatus: "S",
    allowances: 1,
    additionalWithholdingCents: 0,
    exempt: false,
  });
  const out = compute(pack.params, { periodWagesCents: 100000, payPeriodsPerYear: 52, ...facts });
  assert.equal(out.withholdingCents, 2751);
  assert.deepEqual(out.localComponents, []);
});

test("VT 2026 W-4VT defaults: married filing jointly with 2 dependents -> Married table, 4 allowances (lines 1-3)", () => {
  const facts = { filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 0 };
  const cert = defaultCertificate(pack.params, facts);
  assert.equal(cert.stateFilingStatus, "M");
  assert.equal(cert.allowances, 4);
  const out = compute(pack.params, { periodWagesCents: 400000, payPeriodsPerYear: 26, ...facts });
  // 4,000 - 4 x 207.69 = 3,169.24; 3.35% x (3,169.24 - 453) = 90.994 -> $90.99
  assert.equal(out.withholdingCents, 9099);
});

test("VT 2026 W-4VT defaults: head of household gets line 4's extra allowance, married filing separately uses Single", () => {
  const hoh = { filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 0 };
  const cert = defaultCertificate(pack.params, hoh);
  assert.equal(cert.stateFilingStatus, "S");
  assert.equal(cert.allowances, 3);
  const out = compute(pack.params, { periodWagesCents: 500000, payPeriodsPerYear: 12, ...hoh });
  // 5,000 - 3 x 450 = 3,650; 3.35% x (3,650 - 327) = 111.3205 -> $111.32
  assert.equal(out.withholdingCents, 11132);
  assert.ok(out.assumptions.some((a) => /head of household \(W-4VT line 4\)/.test(a)));
  const wages = { periodWagesCents: 300000, payPeriodsPerYear: 24 };
  const single = compute(pack.params, { ...wages, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 });
  const separate = compute(pack.params, { ...wages, filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 2 });
  assert.equal(separate.withholdingCents, single.withholdingCents);
});
