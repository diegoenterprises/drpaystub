"use strict";

// New Jersey withholding tests.
//
// Official sources (read 2026-11-29):
//   [T]  "Tables for Percentage Method of Withholding" (Rates A-E, all payroll periods),
//        https://nj.gov/treasury/taxation/pdf/withholdingtables.pdf
//   [WT] Form NJ-WT (September 2025), p. 24: allowance values, calculation steps,
//        which rate table to use.
//   [SP] Supplemental NJ-WT (January 1, 2018), pp. 1-2 and 9-11: Rate A and Rate B weekly
//        wage-bracket tables.
//   [W4] Form NJ-W4 (1-21): filing status boxes and rate tables.
//
// The worked examples on NJ-WT p. 25 are printed as an image and could not be read as
// text, so the assertions below come from the official tables themselves: a wage placed
// a round amount above a printed row start must give that row's printed base amount plus
// the printed percentage of the excess, and the wage-bracket table values must be
// reproduced at each bracket's midpoint.

const test = require("node:test");
const assert = require("node:assert/strict");
const { compute, defaultCertificate } = require("../../services/tax-engine/states/NJ/formula");
const pack = require("../../services/tax-engine/states/NJ/2026");

const dollars = (amount) => Math.round(amount * 100);

function withhold(wages, payPeriodsPerYear, certificate, facts = {}) {
  return compute(pack.params, {
    periodWagesCents: dollars(wages),
    payPeriodsPerYear,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    ...facts,
    ...(certificate ? { certificate } : {}),
  });
}

test("NJ 2026: rule pack carries Rates A-E for all eight payroll periods with the NJ-WT allowance values", () => {
  assert.equal(pack.stateCode, "NJ");
  assert.equal(pack.stateName, "NEW JERSEY");
  assert.equal(pack.taxYear, 2026);
  // [WT] p. 24 Withholding Allowance Value Table.
  const allowanceValues = { 52: 19.2, 26: 38.4, 24: 41.6, 12: 83.3, 4: 250, 2: 500, 1: 1000, 260: 2.7 };
  for (const [periods, value] of Object.entries(allowanceValues)) {
    const period = pack.params.payrollPeriods[periods];
    assert.ok(period, `payroll period ${periods}`);
    assert.equal(period.allowanceValue, value);
    for (const letter of ["A", "B", "C", "D", "E"]) {
      const rows = period.rateTables[letter];
      assert.equal(rows.length, letter === "A" ? 7 : letter === "E" ? 6 : 8, `${periods} ${letter}`);
      assert.equal(rows[0].rate, 0.015);
      assert.equal(rows[rows.length - 1].rate, 0.118);
      for (let i = 1; i < rows.length; i += 1) assert.ok(rows[i].over > rows[i - 1].over);
    }
  }
});

test("NJ 2026: [T] weekly Rate A rows (0 allowances): printed base + percentage of the excess", () => {
  // Over $0 not over $385: 1.5%.
  assert.equal(withhold(300, 52, { rateTable: "A", allowances: 0 }).withholdingCents, 450);
  // Over $385: $5.77 + 2.0% of excess over $385.
  assert.equal(withhold(485, 52, { rateTable: "A", allowances: 0 }).withholdingCents, 777);
  // Over $673: $11.54 + 3.9% of excess over $673.
  assert.equal(withhold(723, 52, { rateTable: "A", allowances: 0 }).withholdingCents, 1349);
  // Over $769: $15.29 + 6.1% of excess over $769.
  assert.equal(withhold(869, 52, { rateTable: "A", allowances: 0 }).withholdingCents, 2139);
  // Over $1,442: $56.35 + 7.0% of excess over $1,442.
  assert.equal(withhold(1542, 52, { rateTable: "A", allowances: 0 }).withholdingCents, 6335);
  // Over $9,615: $628.46 + 9.9% of excess over $9,615.
  assert.equal(withhold(9715, 52, { rateTable: "A", allowances: 0 }).withholdingCents, 63836);
  // Over $19,231: $1,580.38 + 11.8% of excess over $19,231.
  assert.equal(withhold(19331, 52, { rateTable: "A", allowances: 0 }).withholdingCents, 159218);
});

test("NJ 2026: [T] weekly Rate B rows (0 allowances)", () => {
  // Over $385: $5.77 + 2.0%.
  assert.equal(withhold(485, 52, { rateTable: "B", allowances: 0 }).withholdingCents, 777);
  // Over $962: $17.31 + 2.7%.
  assert.equal(withhold(1062, 52, { rateTable: "B", allowances: 0 }).withholdingCents, 2001);
  // Over $1,346: $27.69 + 3.9%.
  assert.equal(withhold(1446, 52, { rateTable: "B", allowances: 0 }).withholdingCents, 3159);
  // Over $1,538: $35.19 + 6.1%.
  assert.equal(withhold(1638, 52, { rateTable: "B", allowances: 0 }).withholdingCents, 4129);
  // Over $2,885: $117.31 + 7.0%.
  assert.equal(withhold(2985, 52, { rateTable: "B", allowances: 0 }).withholdingCents, 12431);
  // Over $9,615: $588.46 + 9.9%; over $19,231: $1,540.38 + 11.8%.
  assert.equal(withhold(9715, 52, { rateTable: "B", allowances: 0 }).withholdingCents, 59836);
  assert.equal(withhold(19331, 52, { rateTable: "B", allowances: 0 }).withholdingCents, 155218);
});

test("NJ 2026: [T] weekly Rates C, D and E (wage chart letters), 0 allowances", () => {
  // Rate C over $1,154: $26.73 + 5.6%.
  assert.equal(withhold(1254, 52, { rateTable: "C", allowances: 0 }).withholdingCents, 3233);
  // Rate D over $962: $22.69 + 4.3%.
  assert.equal(withhold(1062, 52, { rateTable: "D", allowances: 0 }).withholdingCents, 2699);
  // Rate E over $673: $11.54 + 5.8%; over $1,923: $84.04 + 6.5%.
  assert.equal(withhold(773, 52, { rateTable: "E", allowances: 0 }).withholdingCents, 1734);
  assert.equal(withhold(2023, 52, { rateTable: "E", allowances: 0 }).withholdingCents, 9054);
});

test("NJ 2026: [T] biweekly tables print whole-dollar bases for Rates A, B, E and cents for C, D", () => {
  // Rate A over $769: $12.00 + 2.0%; over $2,885: $113.00 + 7.0%.
  assert.equal(withhold(869, 26, { rateTable: "A", allowances: 0 }).withholdingCents, 1400);
  assert.equal(withhold(2985, 26, { rateTable: "A", allowances: 0 }).withholdingCents, 12000);
  // Rate B over $1,923: $35.00 + 2.7%; over $5,769: $235.00 + 7.0%.
  assert.equal(withhold(2023, 26, { rateTable: "B", allowances: 0 }).withholdingCents, 3770);
  assert.equal(withhold(5869, 26, { rateTable: "B", allowances: 0 }).withholdingCents, 24200);
  // Rate C over $769: $11.54 + 2.3%; Rate D over $2,308: $61.92 + 5.6%.
  assert.equal(withhold(869, 26, { rateTable: "C", allowances: 0 }).withholdingCents, 1384);
  assert.equal(withhold(2408, 26, { rateTable: "D", allowances: 0 }).withholdingCents, 6752);
  // Rate E over $3,846: $168.00 + 6.5%.
  assert.equal(withhold(3946, 26, { rateTable: "E", allowances: 0 }).withholdingCents, 17450);
});

test("NJ 2026: [T] semimonthly tables, including the printed Rate B bases $59.99 and $254.19", () => {
  // Rate A over $833: $13.00 + 2.0%; over $3,125: $122.00 + 7.0%.
  assert.equal(withhold(933, 24, { rateTable: "A", allowances: 0 }).withholdingCents, 1500);
  assert.equal(withhold(3225, 24, { rateTable: "A", allowances: 0 }).withholdingCents, 12900);
  // Rate B over $833: $12.50 + 2.0%; over $2,083: $37.50 + 2.7%.
  assert.equal(withhold(933, 24, { rateTable: "B", allowances: 0 }).withholdingCents, 1450);
  assert.equal(withhold(2183, 24, { rateTable: "B", allowances: 0 }).withholdingCents, 4020);
  // Rate B over $2,917: $59.99 + 3.9%; over $3,333: $76.25 + 6.1%; over $6,250: $254.19 + 7.0%.
  assert.equal(withhold(3017, 24, { rateTable: "B", allowances: 0 }).withholdingCents, 6389);
  assert.equal(withhold(3433, 24, { rateTable: "B", allowances: 0 }).withholdingCents, 8235);
  assert.equal(withhold(6350, 24, { rateTable: "B", allowances: 0 }).withholdingCents, 26119);
  // Rate B over $20,833: $1,275.00 + 9.9%; over $41,667: $3,338.00 + 11.8%.
  assert.equal(withhold(20933, 24, { rateTable: "B", allowances: 0 }).withholdingCents, 128490);
  assert.equal(withhold(41767, 24, { rateTable: "B", allowances: 0 }).withholdingCents, 334980);
});

test("NJ 2026: [T] monthly tables, including the printed Rate C base $535.85 and the Rate E $2,916/$2,917 rows", () => {
  // Rate A over $3,333: $66.00 + 6.1%; Rate B over $6,667: $153.00 + 6.1%.
  assert.equal(withhold(3433, 12, { rateTable: "A", allowances: 0 }).withholdingCents, 7210);
  assert.equal(withhold(6767, 12, { rateTable: "B", allowances: 0 }).withholdingCents, 15910);
  // Rate C over $12,500: $535.85 + 6.6%.
  assert.equal(withhold(12600, 12, { rateTable: "C", allowances: 0 }).withholdingCents, 54245);
  // Rate D over $5,000: $134.17 + 5.6%.
  assert.equal(withhold(5100, 12, { rateTable: "D", allowances: 0 }).withholdingCents, 13977);
  // Rate E: "over $1,667 but not over $2,916": $25.00 + 2.0%; "over $2,917": $50.00 + 5.8%.
  assert.equal(withhold(2916, 12, { rateTable: "E", allowances: 0 }).withholdingCents, 4998);
  assert.equal(withhold(2916.5, 12, { rateTable: "E", allowances: 0 }).withholdingCents, 4999);
  assert.equal(withhold(3017, 12, { rateTable: "E", allowances: 0 }).withholdingCents, 5580);
});

test("NJ 2026: [T] quarterly, semiannual, annual and daily tables", () => {
  // Quarterly Rate D over $15,000: $402.50 + 5.6%.
  assert.equal(withhold(15100, 4, { rateTable: "D", allowances: 0 }).withholdingCents, 40810);
  // Semiannual Rate E over $50,000: $2,185.00 + 6.5%.
  assert.equal(withhold(50100, 2, { rateTable: "E", allowances: 0 }).withholdingCents, 219150);
  // Annual Rate A over $40,000: $795.00 + 6.1%; over $1,000,000: $82,180.00 + 11.8%.
  assert.equal(withhold(50000, 1, { rateTable: "A", allowances: 0 }).withholdingCents, 140500);
  assert.equal(withhold(1100000, 1, { rateTable: "A", allowances: 0 }).withholdingCents, 9398000);
  // Annual Rate B over $80,000: $1,830.00 + 6.1%; over $150,000: $6,100.00 + 7.0%.
  assert.equal(withhold(100000, 1, { rateTable: "B", allowances: 0 }).withholdingCents, 305000);
  assert.equal(withhold(200000, 1, { rateTable: "B", allowances: 0 }).withholdingCents, 960000);
  // Daily or Miscellaneous Rate A over $205: $8.03 + 7.0%; Rate B over $219: $5.01 + 6.1%.
  assert.equal(withhold(305, 260, { rateTable: "A", allowances: 0 }).withholdingCents, 1503);
  assert.equal(withhold(319, 260, { rateTable: "B", allowances: 0 }).withholdingCents, 1111);
});

test("NJ 2026: [WT] p. 24 steps: allowance value x allowances is subtracted before the table", () => {
  // Weekly, Rate B, 3 allowances, $1,000: 1,000 - 3 x 19.20 = 942.40;
  // over $385: 5.77 + 2.0% x 557.40 = 16.918.
  const weekly = withhold(1000, 52, { rateTable: "B", allowances: 3 });
  assert.equal(weekly.detail.wagesSubjectToWithholding, "942.40");
  assert.equal(weekly.withholdingCents, 1692);
  // Annual, Rate A, 2 allowances, $42,000: 42,000 - 2,000 = 40,000, which is "not over
  // $40,000": 600 + 3.9% x 5,000 = 795.00.
  assert.equal(withhold(42000, 1, { rateTable: "A", allowances: 2 }).withholdingCents, 79500);
  // Monthly, Rate A, 1 allowance, $5,000: 5,000 - 83.30 = 4,916.70;
  // over $3,333: 66.00 + 6.1% x 1,583.70 = 162.6057.
  assert.equal(withhold(5000, 12, { rateTable: "A", allowances: 1 }).withholdingCents, 16261);
  // Allowances larger than the wages leave nothing to withhold.
  assert.equal(withhold(50, 52, { rateTable: "A", allowances: 4 }).withholdingCents, 0);
});

test("NJ 2026: a wage exactly on a row boundary stays in the lower row (\"over ... but not over\")", () => {
  // Weekly Rate A, exactly $385: 1.5% x 385 = 5.775 -> $5.78 (not the $5.77 base of the next row).
  assert.equal(withhold(385, 52, { rateTable: "A", allowances: 0 }).withholdingCents, 578);
  // One cent over: 5.77 + 2.0% x 0.01.
  assert.equal(withhold(385.01, 52, { rateTable: "A", allowances: 0 }).withholdingCents, 577);
});

test("NJ 2026: [SP] Rate A weekly wage-bracket table (Supplemental NJ-WT pp. 1-2), bracket midpoints", () => {
  // The wage-bracket table prints one amount per bracket to the nearest 10 cents, so the
  // percentage method evaluated at the middle of the bracket must agree within $0.10.
  // Row: [at least, but less than, tax for 0, 1, 2, 3, 4 exemptions claimed].
  const rows = [
    [300, 310, [4.6, 4.3, 4.0, 3.7, 3.4]],
    [400, 410, [6.2, 5.8, 5.5, 5.2, 4.9]],
    [500, 510, [8.2, 7.8, 7.4, 7.0, 6.6]],
    [700, 725, [13.1, 12.3, 11.6, 11.2, 10.8]],
    [800, 825, [17.9, 16.7, 15.6, 14.7, 14.0]],
    [1000, 1025, [30.1, 28.9, 27.8, 26.6, 25.4]],
    [1200, 1250, [43.1, 41.9, 40.7, 39.6, 38.4]],
    [1500, 1550, [62.1, 60.8, 59.4, 58.1, 56.8]],
  ];
  for (const [atLeast, lessThan, amounts] of rows) {
    const midpoint = (atLeast + lessThan) / 2;
    amounts.forEach((printed, exemptions) => {
      const out = withhold(midpoint, 52, { rateTable: "A", allowances: exemptions });
      const difference = Math.abs(out.withholdingCents - dollars(printed));
      assert.ok(
        difference <= 10,
        `wages ${atLeast}-${lessThan}, ${exemptions} exemption(s): computed ${out.withholdingCents} vs printed ${printed}`
      );
    });
  }
});

test("NJ 2026: [SP] Rate B weekly wage-bracket table (Supplemental NJ-WT pp. 9-11), bracket midpoints", () => {
  // Same tolerance as the Rate A table: one printed amount per bracket, to the nearest 10 cents.
  const rows = [
    [300, 310, [4.6, 4.3, 4.0, 3.7, 3.4]],
    [500, 510, [8.2, 7.8, 7.4, 7.0, 6.6]],
    [700, 710, [12.2, 11.8, 11.4, 11.0, 10.6]],
    [1000, 1010, [18.5, 18.0, 17.4, 17.0, 16.6]],
    [1200, 1210, [23.9, 23.4, 22.8, 22.3, 21.8]],
    [1400, 1410, [30.0, 29.2, 28.5, 27.7, 27.2]],
  ];
  for (const [atLeast, lessThan, amounts] of rows) {
    const midpoint = (atLeast + lessThan) / 2;
    amounts.forEach((printed, exemptions) => {
      const out = withhold(midpoint, 52, { rateTable: "B", allowances: exemptions });
      const difference = Math.abs(out.withholdingCents - dollars(printed));
      assert.ok(
        difference <= 10,
        `wages ${atLeast}-${lessThan}, ${exemptions} exemption(s): computed ${out.withholdingCents} vs printed ${printed}`
      );
    });
  }
});

test("NJ 2026: wizard facts only - single uses Rate A with one allowance", () => {
  const out = withhold(1500, 26, null, { filingStatus: "single" });
  // 1,500 - 38.40 = 1,461.60; biweekly Rate A over $1,346: 23.00 + 3.9% x 115.60 = 27.5084.
  assert.equal(out.detail.rateTable, "A");
  assert.equal(out.detail.allowances, "1");
  assert.equal(out.withholdingCents, 2751);
  assert.ok(out.assumptions.some((line) => line.includes("Rate Table A")));
});

test("NJ 2026: wizard facts only - married filing jointly uses Rate B with self and spouse allowances", () => {
  const out = withhold(3000, 26, null, { filingStatus: "marriedJoint", dependents: 2 });
  // 4 allowances: 3,000 - 153.60 = 2,846.40; biweekly Rate B over $2,692: 55.00 + 3.9% x 154.40 = 61.0216.
  assert.equal(out.detail.rateTable, "B");
  assert.equal(out.detail.allowances, "4");
  assert.equal(out.withholdingCents, 6102);
});

test("NJ 2026: wizard facts only - married filing separately uses Rate A, head of household Rate B", () => {
  const separate = withhold(2000, 52, null, { filingStatus: "marriedSeparate" });
  // 2,000 - 19.20 = 1,980.80; weekly Rate A over $1,442: 56.35 + 7.0% x 538.80 = 94.066.
  assert.equal(separate.detail.rateTable, "A");
  assert.equal(separate.withholdingCents, 9407);

  const head = withhold(2000, 52, null, { filingStatus: "headOfHousehold", dependents: 1, age65OrBlindCount: 1 });
  // 3 allowances: 2,000 - 57.60 = 1,942.40; weekly Rate B over $1,538: 35.19 + 6.1% x 404.40 = 59.8584.
  assert.equal(head.detail.rateTable, "B");
  assert.equal(head.detail.allowances, "3");
  assert.equal(head.withholdingCents, 5986);
});

test("NJ 2026: defaultCertificate maps the wizard statuses to NJ-W4 Line 2 boxes and rate tables", () => {
  const facts = { dependents: 0, age65OrBlindCount: 0 };
  assert.deepEqual(defaultCertificate(pack.params, { ...facts, filingStatus: "single" }), {
    filingStatusBox: 1, rateTable: "A", allowances: 1, additionalWithholdingCents: 0, exempt: false,
  });
  assert.deepEqual(defaultCertificate(pack.params, { ...facts, filingStatus: "marriedJoint" }), {
    filingStatusBox: 2, rateTable: "B", allowances: 2, additionalWithholdingCents: 0, exempt: false,
  });
  assert.equal(defaultCertificate(pack.params, { ...facts, filingStatus: "marriedSeparate" }).rateTable, "A");
  assert.equal(defaultCertificate(pack.params, { ...facts, filingStatus: "headOfHousehold" }).rateTable, "B");
});

test("NJ 2026: wage chart letter, exemption and additional withholding from Form NJ-W4", () => {
  // Line 3 letter E for a married employee (wage chart): weekly $2,000, 2 allowances:
  // 2,000 - 38.40 = 1,961.60; Rate E over $1,923: 84.04 + 6.5% x 38.60 = 86.549.
  const chart = withhold(2000, 52, { rateTable: "e", allowances: 2 }, { filingStatus: "marriedJoint" });
  assert.equal(chart.detail.rateTable, "E");
  assert.equal(chart.withholdingCents, 8655);
  // Line 6 EXEMPT.
  assert.equal(withhold(2000, 52, { exempt: true }).withholdingCents, 0);
  // Line 5 additional amount is added to the table amount.
  const base = withhold(2000, 52, { rateTable: "A", allowances: 1 }).withholdingCents;
  assert.equal(withhold(2000, 52, { rateTable: "A", allowances: 1, additionalWithholdingCents: 2500 }).withholdingCents, base + 2500);
  // Zero wages withhold nothing, even with an additional amount on file.
  assert.equal(withhold(0, 52, { additionalWithholdingCents: 2500 }).withholdingCents, 0);
  assert.throws(() => withhold(2000, 52, { rateTable: "Z" }), TypeError);
});

test("NJ 2026: [W4] a Line 2 box given without a Line 3 letter selects Rate A (boxes 1, 3) or Rate B (boxes 2, 4, 5)", () => {
  const tableFor = (box) => withhold(2000, 52, { filingStatusBox: box, allowances: 0 }).detail.rateTable;
  assert.deepEqual([1, 2, 3, 4, 5].map(tableFor), ["A", "B", "A", "B", "B"]);
  // Box 5 Qualifying Widow(er)/Surviving Civil Union Partner, weekly $2,000, 0 allowances:
  // Rate B over $1,538: 35.19 + 6.1% x 462 = 63.372.
  assert.equal(withhold(2000, 52, { filingStatusBox: 5, allowances: 0 }).withholdingCents, 6337);
  // A Line 3 letter overrides the box.
  assert.equal(withhold(2000, 52, { filingStatusBox: 5, rateTable: "D", allowances: 0 }).detail.rateTable, "D");
  assert.throws(() => withhold(2000, 52, { filingStatusBox: 6 }), TypeError);
});
