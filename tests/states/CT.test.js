"use strict";

// Connecticut withholding tests.
//
// Official anchors:
//  * IP 2026(1) Circular CT (issued 12/12/2025), pp. 11-12, Examples 8, 9 and 10, which
//    "refer to the Withholding Tables, Effective January 1, 2026".
//  * DRS wage-bracket withholding tables. The 2026 PDF has no text layer, so table rows
//    were read from the 2024 edition. TPG-211 (Rev. 12/25) states the 2026 rules and
//    tables are unchanged from 2025, and 2026 Examples 8 and 9 equal the 2024 edition's
//    printed amounts for the same rows and codes.
//
// The wage-bracket tables print, for each row ("Greater Than" x, "Less Than Or Equal To"
// y), the TPG-211 result at the midpoint of the printed bounds, to the cent. Each table
// assertion therefore runs the formula at the row midpoint and expects the printed cents.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/CT/formula");
const pack = require("../../services/tax-engine/states/CT/2026");

function withCode(periodWagesCents, payPeriodsPerYear, withholdingCode, extraCertificate = {}) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { withholdingCode, ...extraCertificate },
  });
}

function wizard(periodWagesCents, payPeriodsPerYear, filingStatus, extra = {}) {
  return compute(pack.params, {
    periodWagesCents,
    payPeriodsPerYear,
    filingStatus,
    dependents: 0,
    age65OrBlindCount: 0,
    ...extra,
  });
}

// ---------------------------------------------------------------- official examples

test("CT 2026: IP 2026(1) Example 8 - code F, $700 weekly -> $17.65 (weekly table row $692-$701)", () => {
  // Row midpoint $696.50.
  assert.equal(withCode(69650, 52, "F").withholdingCents, 1765);
});

test("CT 2026: IP 2026(1) Example 9 - code A, $1,000 weekly -> $39.97 (weekly table row $990-$1,000)", () => {
  // Row midpoint $995.00.
  assert.equal(withCode(99500, 52, "A").withholdingCents, 3997);
});

test("CT 2026: IP 2026(1) Example 10 - code B, $2,300 biweekly -> $78.82 (bi-weekly table row $2,269-$2,307)", () => {
  // Row midpoint $2,288.00.
  assert.equal(withCode(228800, 26, "B").withholdingCents, 7882);
});

// ---------------------------------------------------------------- wage-bracket table rows

const WEEKLY_ROWS = [
  // [greater than, less than or equal to, { code: printed amount in cents }]
  [0, 19, { A: 0, B: 0, C: 0, D: 19, F: 0 }],
  [19, 38, { A: 0, B: 0, C: 0, D: 57, F: 0 }],
  [57, 76, { A: 0, B: 0, C: 0, D: 133, F: 0 }],
  [288, 298, { A: 37, B: 0, C: 0, D: 838, F: 2 }],
  [298, 307, { A: 50, B: 0, C: 0, D: 880, F: 7 }],
  [384, 394, { A: 222, B: 12, C: 0, D: 1270, F: 80 }],
  [596, 605, { A: 1688, B: 306, C: 111, D: 2221, F: 932 }],
  [692, 701, { A: 2388, B: 613, C: 305, D: 2653, F: 1765 }],
  [990, 1000, { A: 3997, B: 2948, C: 1589, D: 4078, F: 3627 }],
  [1000, 1009, { A: 4089, B: 3064, C: 1723, D: 4131, F: 3674 }],
  [1480, 1500, { A: 7233, B: 5758, C: 5169, D: 7233, F: 6993 }],
  [1500, 1519, { A: 7341, B: 5963, C: 5248, D: 7341, F: 7100 }],
];

for (const [greaterThan, lessOrEqual, expected] of WEEKLY_ROWS) {
  test(`CT 2026: DRS weekly withholding table row $${greaterThan}-$${lessOrEqual}, codes A/B/C/D/F`, () => {
    const midpointCents = ((greaterThan + lessOrEqual) * 100) / 2;
    for (const [code, cents] of Object.entries(expected)) {
      assert.equal(withCode(midpointCents, 52, code).withholdingCents, cents, `code ${code}`);
    }
  });
}

test("CT 2026: DRS bi-weekly withholding table row $2,269-$2,307, printed amounts $100.84 and $88.16", () => {
  // The bi-weekly table text extracts out of order: the two amounts were read on this row,
  // and their code columns (A and D $100.84, F $88.16) follow from the TPG-211 steps.
  const midpointCents = 228800;
  assert.equal(withCode(midpointCents, 26, "A").withholdingCents, 10084);
  assert.equal(withCode(midpointCents, 26, "D").withholdingCents, 10084);
  assert.equal(withCode(midpointCents, 26, "F").withholdingCents, 8816);
});

// ---------------------------------------------------------------- TPG-211 steps at high wages
// The DRS wage-bracket tables stop near $100,500 a year, so the recapture table (Table D)
// has no printed spot values. These figures are worked by hand from TPG-211 Tables A-E.

test("CT 2026: TPG-211 steps by hand - code F, $250,000 a year (Tables B, C, D)", () => {
  // Table B: 10,750 + 6.5% x 50,000 = 14,000; Table C (F) 250; Table D (A/D/F) 1,150; Table E .00
  const out = withCode(25000000, 1, "F");
  assert.equal(out.withholdingCents, 1540000);
  assert.equal(out.detail.taxRecapture, "1150.00");
  assert.equal(out.detail.phaseOutAddBack, "250.00");
});

test("CT 2026: TPG-211 steps by hand - code C, $1,200,000 a year", () => {
  // Table B: 62,500 + 6.99% x 200,000 = 76,480; Table C (C) 500; Table D (C) 6,800
  assert.equal(withCode(120000000, 1, "C").withholdingCents, 8378000);
});

test("CT 2026: TPG-211 steps by hand - code B, $600,000 a year", () => {
  // Table B: 22,400 + 6.9% x 200,000 = 36,200; Table C (B) 400; Table D (B) 4,600
  assert.equal(withCode(60000000, 1, "B").withholdingCents, 4120000);
});

test("CT 2026: TPG-211 steps by hand - code A, $10,000 monthly ($120,000 a year)", () => {
  // Table B: 4,750 + 6% x 20,000 = 5,950; Table C (A) 250; Table D: $115,000-$120,000 -> 75
  // 6,275 / 12 = 522.9166 -> 522.92
  assert.equal(withCode(1000000, 12, "A").withholdingCents, 52292);
});

test("CT 2026: TPG-211 steps by hand - code D, $5,000 monthly ($60,000 a year), no exemption or credit", () => {
  // Table B: 2,000 + 5.5% x 10,000 = 2,550; Table C (A/D): $57,750-$60,250 -> 100; 2,650 / 12 = 220.83
  const out = withCode(500000, 12, "D");
  assert.equal(out.withholdingCents, 22083);
  assert.equal(out.detail.personalExemption, "0.00");
  assert.equal(out.detail.personalTaxCreditDecimal, "0.00");
});

test("CT 2026: table bounds are 'more than / less than or equal to'", () => {
  // Code F at exactly $30,000: Table A row $0-$30,000 -> exemption $15,000;
  // Table E row $26,500-$31,300 -> .15. Tax: 200 + 4.5% x 5,000 = 425; x .85 = 361.25.
  const atBound = withCode(3000000, 1, "F");
  assert.equal(atBound.detail.personalExemption, "15000.00");
  assert.equal(atBound.withholdingCents, 36125);
  // One cent a year more falls in the $30,000-$31,000 row -> exemption $14,000.
  const above = withCode(3000001, 1, "F");
  assert.equal(above.detail.personalExemption, "14000.00");
});

test("CT 2026: every printed step table is contiguous and ends with an 'and up' row", () => {
  const { tableA, tableC, tableD, tableE } = pack.params;
  for (const table of [tableA, tableC, tableD, tableE]) {
    for (const rows of Object.values(table)) {
      for (let i = 1; i < rows.length; i += 1) assert.equal(rows[i].over, rows[i - 1].upTo);
      assert.equal(rows[rows.length - 1].upTo, null);
    }
  }
  // Row counts as printed in TPG-211 (Rev. 12/25).
  assert.deepEqual(
    Object.fromEntries(Object.entries(tableA).map(([code, rows]) => [code, rows.length])),
    { A: 13, B: 20, C: 25, D: 1, F: 16 }
  );
  for (const rows of Object.values(tableD)) assert.equal(rows.length, 50);
  for (const code of ["A", "B", "C", "F"]) assert.equal(tableE[code].length, 28);
});

// ---------------------------------------------------------------- certificate lines

test("CT 2026: code E withholds nothing; no CT-W4 on file withholds a flat 6.99%", () => {
  assert.equal(withCode(250000, 26, "E").withholdingCents, 0);
  // IP 2026(1): 6.99% without allowance for exemption -> $1,000 x 6.99% = $69.90
  assert.equal(withCode(100000, 52, "F", { noCertificateOnFile: true }).withholdingCents, 6990);
});

test("CT 2026: CT-W4 Line 2 is added and Line 3 subtracted, never below zero (Steps 14-16)", () => {
  assert.equal(withCode(69650, 52, "F", { additionalWithholdingCents: 1000 }).withholdingCents, 2765);
  assert.equal(withCode(69650, 52, "F", { reducedWithholdingCents: 500 }).withholdingCents, 1265);
  assert.equal(withCode(69650, 52, "F", { reducedWithholdingCents: 5000 }).withholdingCents, 0);
});

// ---------------------------------------------------------------- wizard defaults

test("CT 2026 wizard: single uses CT-W4 code F", () => {
  assert.equal(defaultCertificate(pack.params, { filingStatus: "single" }).withholdingCode, "F");
  assert.equal(wizard(69650, 52, "single").withholdingCents, 1765);
});

test("CT 2026 wizard: married filing jointly (one earner) uses CT-W4 code C", () => {
  assert.equal(defaultCertificate(pack.params, { filingStatus: "marriedJoint" }).withholdingCode, "C");
  assert.equal(wizard(69650, 52, "marriedJoint").withholdingCents, 305);
});

test("CT 2026 wizard: married filing separately uses CT-W4 code A", () => {
  assert.equal(defaultCertificate(pack.params, { filingStatus: "marriedSeparate" }).withholdingCode, "A");
  assert.equal(wizard(69650, 52, "marriedSeparate").withholdingCents, 2388);
});

test("CT 2026 wizard: head of household uses CT-W4 code B", () => {
  assert.equal(defaultCertificate(pack.params, { filingStatus: "headOfHousehold" }).withholdingCode, "B");
  assert.equal(wizard(69650, 52, "headOfHousehold").withholdingCents, 613);
});

test("CT 2026 wizard: dependents and age 65 / blind do not change withholding (not on Form CT-W4)", () => {
  const base = wizard(228800, 26, "headOfHousehold");
  const more = wizard(228800, 26, "headOfHousehold", { dependents: 3, age65OrBlindCount: 2 });
  assert.equal(base.withholdingCents, 7882);
  assert.equal(more.withholdingCents, 7882);
  assert.ok(more.assumptions.some((line) => line.includes("no allowance for dependents")));
});

test("CT 2026 wizard: zero wages withhold zero for every status and frequency", () => {
  for (const filingStatus of ["single", "marriedJoint", "marriedSeparate", "headOfHousehold"]) {
    for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
      assert.equal(wizard(0, periods, filingStatus).withholdingCents, 0);
    }
  }
});
