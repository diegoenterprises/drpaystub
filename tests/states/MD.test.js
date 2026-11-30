"use strict";

// Maryland withholding tests (State + county / Baltimore City, one combined amount).
//
// Official anchors (all read 2026-11-29, Comptroller of Maryland):
//   * 2026 Maryland Employer Withholding Guide (Revised December 2025): percentage method,
//     and its percentage tables for 3.20% (pp. 37-39, pm320.pdf), 2.25% (pp. 13-15,
//     pm225.pdf) and 2.40% (annual table, p. 18) local income tax.
//   * Withholding Tax Facts January 2026 - December 2026 (COM/RAD 098 Rev. 12/25): local rates.
//   * Central Payroll Bureau memo of February 4, 2026: local withholding rates, unknown
//     county (3.30%), nonresident rate (7.0%).
//   * Form MW507 (COM/RAD-036 07/25): Personal Exemptions Worksheet.
//   * USDA NFC bulletin NFC-26-1783003892: Anne Arundel and Frederick graduated tables.

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  compute,
  defaultCertificate,
  percentageTable,
  resolveCounty,
  mw507Worksheet,
} = require("../../services/tax-engine/states/MD/formula");
const pack = require("../../services/tax-engine/states/MD/2026");

const params = pack.params;

function cents(dec) {
  return Math.round(Number(dec.toString()) * 100);
}

/** Withholding in cents for explicit MW507 values. */
function withholding(wageDollars, payPeriodsPerYear, filingStatus, exemptions, county, extra = {}) {
  return compute(params, {
    periodWagesCents: Math.round(wageDollars * 100),
    payPeriodsPerYear,
    filingStatus,
    dependents: 0,
    age65OrBlindCount: 0,
    certificate: { exemptions, county, ...extra },
  }).withholdingCents;
}

// ---------------------------------------------------------------------------
// Printed percentage tables: [over, amount] for the six bracket rows of each table
// ---------------------------------------------------------------------------

const PRINTED_320 = {
  // (a) Married Filing Joint or Head of Household
  joint: {
    260: [[412, 32.76], [481, 38.39], [618, 50.0], [824, 67.93], [1648, 141.66], [3297, 297.49]],
    52: [[2885, 229.33], [3365, 268.75], [4327, 350.0], [5769, 475.48], [11538, 991.79], [23077, 2082.22]],
    26: [[5769, 458.65], [6731, 537.5], [8654, 700.0], [11538, 950.96], [23077, 1983.66], [46154, 4164.44]],
    24: [[6250, 496.88], [7292, 582.29], [9375, 758.33], [12500, 1030.21], [25000, 2148.96], [50000, 4511.46]],
    12: [[12500, 993.75], [14583, 1164.58], [18750, 1516.67], [25000, 2060.42], [50000, 4297.92], [100000, 9022.92]],
    4: [[37500, 2981.25], [43750, 3493.75], [56250, 4550.0], [75000, 6181.25], [150000, 12893.75], [300000, 27068.75]],
    1: [[150000, 11925.0], [175000, 13975.0], [225000, 18200.0], [300000, 24725.0], [600000, 51575.0], [1200000, 108275.0]],
  },
  // (b) Single, including Married Filing Separately or Dependent
  single: {
    260: [[275, 21.84], [343, 27.47], [412, 33.28], [687, 57.18], [1374, 118.68], [2747, 248.43]],
    52: [[1923, 152.88], [2404, 192.31], [2885, 232.93], [4808, 400.24], [9615, 830.49], [19231, 1739.21]],
    26: [[3846, 305.77], [4808, 384.62], [5769, 465.87], [9615, 800.48], [19231, 1661.11], [38462, 3478.44]],
    24: [[4167, 331.25], [5208, 416.67], [6250, 504.69], [10417, 867.19], [20833, 1799.48], [41667, 3768.26]],
    12: [[8333, 662.5], [10417, 833.33], [12500, 1009.38], [20833, 1734.38], [41667, 3598.99], [83333, 7536.43]],
    4: [[25000, 1987.5], [31250, 2500.0], [37500, 3028.13], [62500, 5203.13], [125000, 10796.88], [250000, 22609.38]],
    1: [[100000, 7950.0], [125000, 10000.0], [150000, 12112.5], [250000, 20812.5], [500000, 43187.5], [1000000, 90437.5]],
  },
  rates: [0.0795, 0.082, 0.0845, 0.087, 0.0895, 0.0945, 0.097],
};

const PRINTED_225 = {
  joint: {
    260: [[412, 28.85], [481, 33.83], [618, 44.13], [824, 60.1], [1648, 126.0], [3297, 266.17]],
    52: [[2885, 201.92], [3365, 236.78], [4327, 308.89], [5769, 420.67], [11538, 882.17], [23077, 1862.99]],
    26: [[5769, 403.85], [6731, 473.56], [8654, 617.79], [11538, 841.35], [23077, 1764.43], [46154, 3725.97]],
    24: [[6250, 437.5], [7292, 513.02], [9375, 669.27], [12500, 911.46], [25000, 1911.46], [50000, 4036.46]],
    12: [[12500, 875.0], [14583, 1026.04], [18750, 1338.54], [25000, 1822.92], [50000, 3822.92], [100000, 8072.92]],
    4: [[37500, 2625.0], [43750, 3078.13], [56250, 4015.63], [75000, 5468.75], [150000, 11468.75], [300000, 24218.75]],
    1: [[150000, 10500.0], [175000, 12312.5], [225000, 16062.5], [300000, 21875.0], [600000, 45875.0], [1200000, 96875.0]],
  },
  single: {
    260: [[275, 19.23], [343, 24.21], [412, 29.36], [687, 50.65], [1374, 105.63], [2747, 222.33]],
    52: [[1923, 134.62], [2404, 169.47], [2885, 205.53], [4808, 354.57], [9615, 739.15], [19231, 1556.51]],
    26: [[3846, 269.23], [4808, 338.94], [5769, 411.06], [9615, 709.13], [19231, 1478.38], [38462, 3113.02]],
    24: [[4167, 291.67], [5208, 367.19], [6250, 445.31], [10417, 768.23], [20833, 1601.56], [41667, 3372.42]],
    12: [[8333, 583.33], [10417, 734.38], [12500, 890.63], [20833, 1536.46], [41667, 3203.15], [83333, 6744.76]],
    4: [[25000, 1750.0], [31250, 2203.13], [37500, 2671.88], [62500, 4609.38], [125000, 9609.38], [250000, 20234.38]],
    1: [[100000, 7000.0], [125000, 8812.5], [150000, 10687.5], [250000, 18437.5], [500000, 38437.5], [1000000, 80937.5]],
  },
  rates: [0.07, 0.0725, 0.075, 0.0775, 0.08, 0.085, 0.0875],
};

const PRINTED_330 = {
  joint: {
    260: [[412, 33.17], [481, 38.87], [618, 50.62], [824, 68.75], [1648, 143.31], [3297, 300.79]],
    52: [[2885, 232.21], [3365, 272.12], [4327, 354.33], [5769, 481.25], [11538, 1003.32], [23077, 2105.3]],
    26: [[5769, 464.42], [6731, 544.23], [8654, 708.65], [11538, 962.5], [23077, 2006.74], [46154, 4210.59]],
    24: [[6250, 503.13], [7292, 589.58], [9375, 767.71], [12500, 1042.71], [25000, 2173.96], [50000, 4561.46]],
    12: [[12500, 1006.25], [14583, 1179.17], [18750, 1535.42], [25000, 2085.42], [50000, 4347.92], [100000, 9122.92]],
    4: [[37500, 3018.75], [43750, 3537.5], [56250, 4606.25], [75000, 6256.25], [150000, 13043.75], [300000, 27368.75]],
    1: [[150000, 12075.0], [175000, 14150.0], [225000, 18425.0], [300000, 25025.0], [600000, 52175.0], [1200000, 109475.0]],
  },
  single: {
    260: [[275, 22.12], [343, 27.82], [412, 33.69], [687, 57.86], [1374, 120.05], [2747, 251.18]],
    52: [[1923, 154.81], [2404, 194.71], [2885, 235.82], [4808, 405.05], [9615, 840.11], [19231, 1758.44]],
    26: [[3846, 309.62], [4808, 389.42], [5769, 471.63], [9615, 810.1], [19231, 1680.31], [38462, 3516.87]],
    24: [[4167, 335.42], [5208, 421.88], [6250, 510.94], [10417, 877.6], [20833, 1820.31], [41667, 3809.93]],
    12: [[8333, 670.83], [10417, 843.75], [12500, 1021.88], [20833, 1755.21], [41667, 3640.66], [83333, 7619.76]],
    4: [[25000, 2012.5], [31250, 2531.25], [37500, 3065.63], [62500, 5265.63], [125000, 10921.88], [250000, 22859.38]],
    1: [[100000, 8050.0], [125000, 10125.0], [150000, 12262.5], [250000, 21062.5], [500000, 43687.5], [1000000, 91437.5]],
  },
  rates: [0.0805, 0.083, 0.0855, 0.088, 0.0905, 0.0955, 0.098],
};

function assertTableMatchesPrinted(localRate, printed, label) {
  for (const scheduleKey of ["joint", "single"]) {
    for (const [periods, rows] of Object.entries(printed[scheduleKey])) {
      const built = percentageTable(params, { payPeriodsPerYear: Number(periods), scheduleKey, localRate });
      assert.equal(built.length, 7, `${label} ${scheduleKey} P=${periods}: seven rows`);
      built.forEach((row, index) => {
        assert.equal(row.rate.toString(), String(printed.rates[index]), `${label} ${scheduleKey} P=${periods} rate ${index}`);
      });
      assert.equal(built[0].over.toString(), "0");
      assert.equal(built[0].base.toString(), "0");
      rows.forEach(([over, base], index) => {
        const row = built[index + 1];
        const where = `${label} ${scheduleKey} P=${periods} row over ${over}`;
        // Every printed bracket threshold is reproduced exactly.
        assert.equal(row.over.toString(), String(over), where);
        if (index < 4) {
          // Rows up to $500,000 single / $600,000 joint (annual): printed amount reproduced exactly.
          assert.equal(cents(row.base), Math.round(base * 100), where);
        } else {
          // The two top rows (the 6.25% and 6.50% State brackets added in 2025) are printed
          // with amounts that differ by a few cents from annual amount / pay periods in some
          // payroll periods (the annual, quarterly and most semi-monthly/monthly rows agree
          // exactly). The module keeps annual amount / pay periods; tolerance 10 cents.
          assert.ok(Math.abs(cents(row.base) - Math.round(base * 100)) <= 10, `${where}: ${row.base.toString()} vs ${base}`);
        }
      });
    }
  }
}

test("MD 2026: percentage tables for 3.20% local income tax (guide pp. 37-39) are reproduced for every payroll period and both filing statuses", () => {
  assertTableMatchesPrinted(0.032, PRINTED_320, "3.20%");
});

test("MD 2026: percentage tables for 2.25% local income tax (guide pp. 13-15) are reproduced for every payroll period and both filing statuses", () => {
  assertTableMatchesPrinted(0.0225, PRINTED_225, "2.25%");
});

test("MD 2026: percentage tables for 3.30% local income tax (guide pp. 40-42; the unknown-county rate) are reproduced for every payroll period and both filing statuses", () => {
  assertTableMatchesPrinted(0.033, PRINTED_330, "3.30%");
});

test("MD 2026: annual percentage table for 2.40% local income tax (guide p. 18), both filing statuses, all rows exact", () => {
  const joint = percentageTable(params, { payPeriodsPerYear: 1, scheduleKey: "joint", localRate: 0.024 });
  assert.deepEqual(
    joint.map((row) => [Number(row.over.toString()), Number(row.base.toString()), Number(row.rate.toString())]),
    [
      [0, 0, 0.0715],
      [150000, 10725, 0.074],
      [175000, 12575, 0.0765],
      [225000, 16400, 0.079],
      [300000, 22325, 0.0815],
      [600000, 46775, 0.0865],
      [1200000, 98675, 0.089],
    ]
  );
  const single = percentageTable(params, { payPeriodsPerYear: 1, scheduleKey: "single", localRate: 0.024 });
  assert.deepEqual(
    single.map((row) => [Number(row.over.toString()), Number(row.base.toString()), Number(row.rate.toString())]),
    [
      [0, 0, 0.0715],
      [100000, 7150, 0.074],
      [125000, 9000, 0.0765],
      [150000, 10912.5, 0.079],
      [250000, 18812.5, 0.0815],
      [500000, 39187.5, 0.0865],
      [1000000, 82437.5, 0.089],
    ]
  );
});

test("MD 2026: per-period standard deduction, exemption and do-not-withhold amounts are the printed ones", () => {
  const printed = {
    260: [8.77, 9.31, 13.7],
    52: [61.54, 65.38, 96],
    26: [123.08, 130.76, 192],
    24: [133.33, 141.66, 208],
    12: [266.67, 283.33, 417],
    4: [800, 850, 1250],
    1: [3200, 3400, 5000],
  };
  for (const [periods, [exemption, standardDeduction, minimumWages]] of Object.entries(printed)) {
    const row = params.payrollPeriods[periods];
    assert.equal(row.exemption, exemption);
    assert.equal(row.standardDeduction, standardDeduction);
    assert.equal(row.minimumWages, minimumWages);
    assert.equal(row.official, true);
  }
  assert.equal(params.standardDeductionAnnual, 3400);
  assert.equal(params.exemptionAnnual, 3200);
});

// ---------------------------------------------------------------------------
// Percentage method, steps 1-4, with explicit MW507 exemptions
// ---------------------------------------------------------------------------

test("MD 2026: weekly table (b) single, 3.20% (Montgomery County): $1,000, 1 exemption", () => {
  // 1,000 - 65.38 - 61.54 = 873.08; first row 7.95% = 69.40986
  assert.equal(withholding(1000, 52, "single", 1, "Montgomery County"), 6941);
});

test("MD 2026: bi-weekly table (a) joint, 3.20% (Baltimore City): $3,000, 3 exemptions", () => {
  // 3,000 - 130.76 - 3 x 123.08 = 2,500.00; 7.95% = 198.75
  assert.equal(withholding(3000, 26, "marriedJoint", 3, "Baltimore City"), 19875);
});

test("MD 2026: monthly table (b) single, 2.25% (Worcester County): $12,000, 0 exemptions, row over $10,417", () => {
  // 12,000 - 283.33 = 11,716.67; 734.38 + 7.50% x (11,716.67 - 10,417) = 831.85525
  assert.equal(withholding(12000, 12, "single", 0, "Worcester County"), 83186);
});

test("MD 2026: semi-monthly table (a) joint, 3.20%: $8,000, 2 exemptions, row over $7,292", () => {
  // 8,000 - 141.66 - 2 x 133.33 = 7,591.68; 582.29 + 8.45% x (7,591.68 - 7,292) = 607.61296
  assert.equal(withholding(8000, 24, "marriedJoint", 2, "Howard County"), 60761);
});

test("MD 2026: annual table (b) single, 3.20%: $300,000, 0 exemptions, row over $250,000", () => {
  // 300,000 - 3,400 = 296,600; 20,812.50 + 8.95% x 46,600 = 24,983.20
  assert.equal(withholding(300000, 1, "single", 0, "Prince George's County"), 2498320);
});

test("MD 2026: quarterly table (a) joint, 2.25%: $50,000, 2 exemptions, row over $43,750", () => {
  // 50,000 - 850 - 2 x 800 = 47,550; 3,078.13 + 7.50% x 3,800 = 3,363.13
  assert.equal(withholding(50000, 4, "marriedJoint", 2, "Worcester County"), 336313);
});

test("MD 2026: weekly table (b) single, 2.25%: $3,000, 1 exemption, row over $2,404", () => {
  // 3,000 - 65.38 - 61.54 = 2,873.08; 169.47 + 7.50% x (2,873.08 - 2,404) = 204.651
  assert.equal(withholding(3000, 52, "single", 1, "Worcester County"), 20465);
});

test("MD 2026: Daily table as printed ($9.31 standard deduction, $8.77 per exemption)", () => {
  // (b) single 3.20%: 200 - 9.31 - 8.77 = 181.92; 7.95% = 14.46264
  assert.equal(withholding(200, 260, "single", 1, "Montgomery County"), 1446);
  // (a) joint 2.25%: 500 - 9.31 = 490.69; row over $481: 33.83 + 7.50% x 9.69 = 34.55675
  assert.equal(withholding(500, 260, "marriedJoint", 0, "Worcester County"), 3456);
});

test("MD 2026: head of household uses table (a); married filing separately uses table (b)", () => {
  // Annual $200,000, 0 exemptions, 3.20%: taxable 196,600.
  // (a): 13,975 + 8.45% x 21,600 = 15,800.20   (b): 12,112.50 + 8.70% x 46,600 = 16,166.70
  assert.equal(withholding(200000, 1, "headOfHousehold", 0, "Montgomery County"), 1580020);
  assert.equal(withholding(200000, 1, "marriedJoint", 0, "Montgomery County"), 1580020);
  assert.equal(withholding(200000, 1, "marriedSeparate", 0, "Montgomery County"), 1616670);
  assert.equal(withholding(200000, 1, "single", 0, "Montgomery County"), 1616670);
});

test("MD 2026: do not withhold on gross wages below the printed minimum ($96.00 weekly, $5,000.00 annual)", () => {
  assert.equal(withholding(95.99, 52, "single", 0, "Montgomery County"), 0);
  // 96.00 - 65.38 = 30.62; 7.95% = 2.43429
  assert.equal(withholding(96, 52, "single", 0, "Montgomery County"), 243);
  assert.equal(withholding(4999.99, 1, "single", 0, "Montgomery County"), 0);
  // 5,000 - 3,400 = 1,600; 7.95% = 127.20
  assert.equal(withholding(5000, 1, "single", 0, "Montgomery County"), 12720);
  assert.equal(withholding(0, 26, "single", 1, "Montgomery County"), 0);
});

test("MD 2026: semiannual pay (no printed table) uses the annual amounts divided by 2", () => {
  // 30,000 - 1,700 - 1,600 = 26,700; 7.95% = 2,122.65
  assert.equal(withholding(30000, 2, "single", 1, "Montgomery County"), 212265);
});

// ---------------------------------------------------------------------------
// 2026 local rates
// ---------------------------------------------------------------------------

test("MD 2026: local rate of every county and Baltimore City (Withholding Tax Facts 2026; Central Payroll Bureau memo 2/4/2026)", () => {
  const flat = {
    allegany: 0.032,
    "baltimore-county": 0.032,
    "baltimore-city": 0.032,
    calvert: 0.032,
    caroline: 0.032,
    carroll: 0.0303,
    cecil: 0.0274,
    charles: 0.0303,
    dorchester: 0.033,
    garrett: 0.0265,
    harford: 0.0306,
    howard: 0.032,
    kent: 0.033,
    montgomery: 0.032,
    "prince-georges": 0.032,
    "queen-annes": 0.032,
    "st-marys": 0.032,
    somerset: 0.032,
    talbot: 0.024,
    washington: 0.0295,
    wicomico: 0.032,
    worcester: 0.0225,
  };
  assert.equal(Object.keys(params.counties).length, 24);
  for (const [id, rate] of Object.entries(flat)) {
    assert.deepEqual(params.counties[id].local, { kind: "flat", rate }, id);
  }
  assert.equal(params.counties["anne-arundel"].local.kind, "marginal");
  assert.equal(params.counties.frederick.local.kind, "tier");
  assert.equal(params.unknownCountyRate, 0.033);
  assert.equal(params.nonResidentRate, 0.0225);
});

test("MD 2026: State rate + each county's 2026 local rate on bi-weekly $2,000, single, 1 exemption (taxable $1,746.16)", () => {
  const expected = {
    "Montgomery County": 13882, // 7.95%
    "Kent County": 14057, // 8.05%
    "Dorchester County": 14057,
    "Carroll County": 13585, // 7.78%
    "Charles County": 13585,
    "Cecil County": 13079, // 7.49%
    "Harford County": 13638, // 7.81%
    "Washington County": 13445, // 7.70%
    "Garrett County": 12922, // 7.40%
    "Talbot County": 12485, // 7.15%
    "Worcester County": 12223, // 7.00%
    "Allegany County": 13882,
  };
  for (const [county, amount] of Object.entries(expected)) {
    assert.equal(withholding(2000, 26, "single", 1, county), amount, county);
  }
  // NFC-26-1783003892 cross-check for Montgomery (annualized): (52,000 - 3,400 - 3,200) x
  // 4.75% / 26 + 45,400 x 3.20% / 26 = 82.94 + 55.88 = 138.82
  assert.equal(withholding(2000, 26, "single", 1, "Montgomery County"), 8294 + 5588);
});

test("MD 2026: unknown county uses the highest local rate, 3.30% (Central Payroll Bureau), and says so", () => {
  const out = compute(params, {
    periodWagesCents: 200000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    residentLocality: "Springfield",
    certificate: { exemptions: 1 },
  });
  // 1,746.16 x 8.05% = 140.56588
  assert.equal(out.withholdingCents, 14057);
  assert.equal(out.detail.countyOfResidence, "Unknown Maryland county");
  assert.ok(out.assumptions.some((line) => line.includes("3.3%") && line.includes("could not be matched")));
  assert.deepEqual(out.localComponents, []);
});

test("MD 2026: nonresident rate 7.0% (State 4.75% + special nonresident rate 2.25%, no local tax)", () => {
  // 1,746.16 x 7.00% = 122.2312
  assert.equal(withholding(2000, 26, "single", 1, null, { nonResident: true }), 12223);
});

// ---------------------------------------------------------------------------
// Graduated local rates: Anne Arundel County and Frederick County
// ---------------------------------------------------------------------------

test("MD 2026: Anne Arundel County graduated local rates (2.70% / 2.94% / 3.20%), single and joint", () => {
  // Single, annual $70,000, 1 exemption: taxable 63,400.
  // State 4.75% x 63,400 = 3,011.50; local 1,350 + 2.94% x 13,400 = 1,743.96; total 4,755.46
  assert.equal(withholding(70000, 1, "single", 1, "Anne Arundel County"), 475546);
  // Single, annual $40,000, 1 exemption: taxable 33,400 x (4.75% + 2.70%) = 2,488.30
  assert.equal(withholding(40000, 1, "single", 1, "Anne Arundel County"), 248830);
  // Joint, annual $600,000, 0 exemptions: taxable 596,600.
  // State 15,125 + 5.75% x 296,600 = 32,179.50; local 13,932 + 3.20% x 116,600 = 17,663.20
  assert.equal(withholding(600000, 1, "marriedJoint", 0, "Anne Arundel County"), 4984270);
  // Bi-weekly $2,500, single, 1 exemption: taxable 2,246.16 (58,400.16 a year):
  // (4.75% x 58,400.16 + 1,350 + 2.94% x 8,400.16) / 26 = 168.1143
  assert.equal(withholding(2500, 26, "single", 1, "Annapolis"), 16811);
});

test("MD 2026: Frederick County graduated local rates (one rate by income level on all taxable income), single and joint", () => {
  // Single, annual, 1 exemption (taxable = wages - 6,600):
  assert.equal(withholding(30000, 1, "single", 1, "Frederick County"), 163800); // 23,400 x 7.00%
  assert.equal(withholding(40000, 1, "single", 1, "Frederick County"), 250500); // 33,400 x 7.50%
  assert.equal(withholding(60000, 1, "single", 1, "Frederick County"), 411714); // 53,400 x 7.71%
  // Single, annual $200,000, 0 exemptions: taxable 196,600; State 9,875.50 + local 3.20% x 196,600 = 6,291.20
  assert.equal(withholding(200000, 1, "single", 0, "Frederick County"), 1616670);
  // Joint, annual $120,000, 2 exemptions: taxable 110,200 x (4.75% + 2.96%) = 8,496.42
  assert.equal(withholding(120000, 1, "marriedJoint", 2, "Frederick County"), 849642);
  // Boundary: taxable exactly $25,000 stays at 2.25%; one cent more moves all income to 2.75%.
  assert.equal(withholding(31600, 1, "single", 1, "Frederick County"), 175000);
  assert.equal(withholding(31600.01, 1, "single", 1, "Frederick County"), 187500);
  // Bi-weekly $2,000, single, 1 exemption: 1,746.16 (45,400.16 a year) x 7.50% = 130.962
  assert.equal(withholding(2000, 26, "single", 1, "Frederick"), 13096);
});

// ---------------------------------------------------------------------------
// County matching from residentLocality
// ---------------------------------------------------------------------------

test("MD: residentLocality is matched as 'X County', the county name alone, Baltimore City / County, or a known place", () => {
  const cases = {
    "Montgomery County": "montgomery",
    montgomery: "montgomery",
    "MONTGOMERY COUNTY, MD": "montgomery",
    "Prince George's County": "prince-georges",
    "Prince Georges": "prince-georges",
    "St. Mary's County": "st-marys",
    "Saint Marys": "st-marys",
    "Queen Anne's": "queen-annes",
    "Anne Arundel": "anne-arundel",
    Baltimore: "baltimore-city",
    "Baltimore City": "baltimore-city",
    "Baltimore, MD 21201": "baltimore-city",
    "Baltimore County": "baltimore-county",
    "Baltimore Co.": "baltimore-county",
    Washington: "washington",
    Kent: "kent",
    "Kent Island": "queen-annes",
    "Garrett Park": "montgomery",
    "Silver Spring": "montgomery",
    "Rockville, MD 20850": "montgomery",
    Columbia: "howard",
    "Ellicott City": "howard",
    Annapolis: "anne-arundel",
    "Glen Burnie": "anne-arundel",
    Towson: "baltimore-county",
    Frederick: "frederick",
    Hagerstown: "washington",
    Salisbury: "wicomico",
    "Ocean City": "worcester",
    Waldorf: "charles",
    "Bel Air": "harford",
    Westminster: "carroll",
    Elkton: "cecil",
    Cumberland: "allegany",
    Easton: "talbot",
    Cambridge: "dorchester",
    Chestertown: "kent",
    Oakland: "garrett",
    "Prince Frederick": "calvert",
    Denton: "caroline",
    "Princess Anne": "somerset",
    "Lexington Park": "st-marys",
    Bowie: "prince-georges",
    "Mt. Rainier": "prince-georges",
    "Rockville, Montgomery County": "montgomery",
    "Hyattsville, Prince George's County, MD": "prince-georges",
    "Easton, Talbot Co.": "talbot",
    "123 Main St, Rockville, MD 20850": "montgomery",
    "Cumberland, Maryland 21502": "allegany",
    "Towson, Baltimore County": "baltimore-county",
  };
  for (const [text, id] of Object.entries(cases)) {
    assert.equal(resolveCounty(params, text)?.id, id, text);
  }
  assert.equal(resolveCounty(params, ""), null);
  assert.equal(resolveCounty(params, "Springfield"), null);
  // Addresses in another state are never matched to a Maryland county.
  for (const text of ["Washington, DC", "Washington, D.C. 20001", "Washington DC", "Kent County, DE", "Montgomery County, PA", "Martinsburg, WV", "Columbia, SC"]) {
    assert.equal(resolveCounty(params, text), null, text);
  }
});

// ---------------------------------------------------------------------------
// Form MW507 and the default mapping from wizard facts only (no certificate)
// ---------------------------------------------------------------------------

test("MD: Form MW507 Personal Exemptions Worksheet (exemption value by federal AGI; $1,000 age/blind; divide by $3,200, drop fraction)", () => {
  const sheet = (scheduleKey, personal, ageBlind, agi) =>
    mw507Worksheet(params, {
      scheduleKey,
      personalExemptions: personal,
      age65OrBlindExemptions: ageBlind,
      expectedFederalAgi: agi,
    });
  assert.equal(sheet("single", 1, 0, 60000).lineF, 1);
  assert.equal(sheet("single", 1, 1, 60000).lineF, 1); // 4,200 / 3,200 = 1.31 -> 1
  assert.equal(sheet("joint", 2, 2, 90000).lineF, 2); // 8,400 / 3,200 = 2.62 -> 2
  assert.equal(sheet("joint", 2, 4, 90000).lineF, 3); // 10,400 / 3,200 = 3.25 -> 3
  assert.equal(sheet("single", 1, 0, 100000).exemptionValue, 3200);
  assert.equal(sheet("single", 1, 0, 100001).exemptionValue, 1600);
  assert.equal(sheet("single", 1, 0, 125001).exemptionValue, 800);
  assert.equal(sheet("single", 1, 0, 150001).exemptionValue, 0);
  assert.equal(sheet("joint", 2, 0, 150000).exemptionValue, 3200);
  assert.equal(sheet("joint", 2, 0, 150001).exemptionValue, 1600);
  assert.equal(sheet("joint", 2, 0, 175001).exemptionValue, 800);
  assert.equal(sheet("joint", 2, 0, 200001).exemptionValue, 0);
  assert.equal(sheet("single", 2, 0, 110000).lineF, 1); // 2 x 1,600 = 3,200 -> 1
  assert.equal(sheet("single", 1, 0, 110000).lineF, 0); // 1,600 -> 0
});

test("MD default mapping: single, no dependents, residentLocality 'Rockville' (bi-weekly $2,000) -> 1 exemption, table (b), Montgomery 3.20%", () => {
  const out = compute(params, {
    periodWagesCents: 200000,
    payPeriodsPerYear: 26,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    residentLocality: "Rockville",
  });
  // 2,000 - 130.76 - 123.08 = 1,746.16; 7.95% = 138.81972
  assert.equal(out.detail.exemptions, "1");
  assert.equal(out.detail.taxableIncome, "1746.16");
  assert.equal(out.detail.countyOfResidence, "Montgomery County");
  assert.equal(out.withholdingCents, 13882);
  assert.deepEqual(out.localComponents, []);
  assert.ok(out.assumptions.some((line) => line.includes("merges State and county")));
});

test("MD default mapping: married filing jointly, 2 dependents, 'Baltimore City' (semi-monthly $4,000) -> 4 exemptions, table (a)", () => {
  const out = compute(params, {
    periodWagesCents: 400000,
    payPeriodsPerYear: 24,
    filingStatus: "marriedJoint",
    dependents: 2,
    age65OrBlindCount: 0,
    residentLocality: "Baltimore City",
  });
  // 4,000 - 141.66 - 4 x 133.33 = 3,325.02; 7.95% = 264.33909
  assert.equal(out.detail.exemptions, "4");
  assert.equal(out.detail.rateTable, "(a) Married Filing Joint or Head of Household");
  assert.equal(out.withholdingCents, 26434);
});

test("MD default mapping: head of household, 1 dependent, no locality (weekly $1,200) -> 2 exemptions, table (a), unknown county 3.30%", () => {
  const out = compute(params, {
    periodWagesCents: 120000,
    payPeriodsPerYear: 52,
    filingStatus: "headOfHousehold",
    dependents: 1,
    age65OrBlindCount: 0,
  });
  // 1,200 - 65.38 - 2 x 61.54 = 1,011.54; 8.05% = 81.42897
  assert.equal(out.detail.exemptions, "2");
  assert.equal(out.withholdingCents, 8143);
});

test("MD default mapping: married filing separately, 'Hagerstown' (monthly $5,000) -> 1 exemption, table (b), Washington County 2.95%", () => {
  const out = compute(params, {
    periodWagesCents: 500000,
    payPeriodsPerYear: 12,
    filingStatus: "marriedSeparate",
    dependents: 0,
    age65OrBlindCount: 0,
    residentLocality: "Hagerstown",
  });
  // 5,000 - 283.33 - 266.67 = 4,450.00; 7.70% = 342.65
  assert.equal(out.withholdingCents, 34265);
});

test("MD default mapping: age-65/blind count adds $1,000 each on the MW507 worksheet before dividing by $3,200", () => {
  const base = { periodWagesCents: 300000, payPeriodsPerYear: 26, residentLocality: "Columbia" };
  const single0 = compute(params, { ...base, filingStatus: "single", dependents: 0, age65OrBlindCount: 0 });
  const single1 = compute(params, { ...base, filingStatus: "single", dependents: 0, age65OrBlindCount: 1 });
  assert.equal(single1.detail.exemptions, "1"); // 4,200 / 3,200 -> 1
  assert.equal(single1.withholdingCents, single0.withholdingCents);
  const joint4 = compute(params, { ...base, filingStatus: "marriedJoint", dependents: 0, age65OrBlindCount: 4 });
  assert.equal(joint4.detail.exemptions, "3"); // (6,400 + 4,000) / 3,200 -> 3
  // 3,000 - 130.76 - 3 x 123.08 = 2,500.00; 7.95% = 198.75
  assert.equal(joint4.withholdingCents, 19875);
});

test("MD default mapping: MW507 exemption value is reduced when annualized wages exceed $100,000 (single) / $150,000 (joint)", () => {
  // Single, annual $110,000, no dependents: value $1,600 -> 0 exemptions.
  // Taxable 106,600; table (b) 3.20%: 7,950 + 8.20% x 6,600 = 8,491.20
  const single = compute(params, {
    periodWagesCents: 11000000,
    payPeriodsPerYear: 1,
    filingStatus: "single",
    dependents: 0,
    age65OrBlindCount: 0,
    residentLocality: "Montgomery County",
  });
  assert.equal(single.detail.exemptions, "0");
  assert.equal(single.withholdingCents, 849120);
  // Single with 1 dependent: 2 x 1,600 = 3,200 -> 1 exemption; taxable 103,400: 7,950 + 8.20% x 3,400 = 8,228.80
  const singleDependent = compute(params, {
    periodWagesCents: 11000000,
    payPeriodsPerYear: 1,
    filingStatus: "single",
    dependents: 1,
    age65OrBlindCount: 0,
    residentLocality: "Montgomery County",
  });
  assert.equal(singleDependent.detail.exemptions, "1");
  assert.equal(singleDependent.withholdingCents, 822880);
  // Joint, annual $160,000, 2 dependents: 4 x 1,600 = 6,400 -> 2 exemptions.
  // Taxable 150,200; table (a) 3.20%: 11,925 + 8.20% x 200 = 11,941.40
  const joint = compute(params, {
    periodWagesCents: 16000000,
    payPeriodsPerYear: 1,
    filingStatus: "marriedJoint",
    dependents: 2,
    age65OrBlindCount: 0,
    residentLocality: "Montgomery County",
  });
  assert.equal(joint.detail.exemptions, "2");
  assert.equal(joint.withholdingCents, 1194140);
  assert.ok(joint.assumptions.some((line) => line.includes("exemption value is $1600")));
});

test("MD: defaultCertificate from the three wizard facts", () => {
  assert.deepEqual(
    defaultCertificate(params, { filingStatus: "marriedJoint", dependents: 2, age65OrBlindCount: 1 }),
    {
      exemptions: null,
      personalExemptions: 4,
      age65OrBlindExemptions: 1,
      expectedFederalAgi: null,
      rateSchedule: "joint",
      county: null,
      localRate: null,
      nonResident: false,
      additionalWithholdingCents: 0,
      exempt: false,
    }
  );
  assert.equal(defaultCertificate(params, { filingStatus: "headOfHousehold", dependents: 0, age65OrBlindCount: 0 }).rateSchedule, "joint");
  assert.equal(defaultCertificate(params, { filingStatus: "marriedSeparate", dependents: 0, age65OrBlindCount: 0 }).rateSchedule, "single");
  assert.equal(defaultCertificate(params, { filingStatus: "single", dependents: 3, age65OrBlindCount: 0 }).personalExemptions, 4);
});

// ---------------------------------------------------------------------------
// Certificate options
// ---------------------------------------------------------------------------

test("MD certificate options: 'Married, but withhold at Single rate', additional withholding, exempt, explicit local rate", () => {
  // Annual $200,000, 0 exemptions, 3.20%: table (b) even though married filing jointly.
  assert.equal(
    withholding(200000, 1, "marriedJoint", 0, "Montgomery County", { rateSchedule: "single" }),
    1616670
  );
  assert.equal(
    withholding(2000, 26, "single", 1, "Montgomery County", { additionalWithholdingCents: 1500 }),
    13882 + 1500
  );
  assert.equal(withholding(2000, 26, "single", 1, "Montgomery County", { exempt: true }), 0);
  // Explicit local rate 3.05% (the printed table an employer would pick for Carroll County's 3.03%):
  // 1,746.16 x 7.80% = 136.20048
  assert.equal(withholding(2000, 26, "single", 1, null, { localRate: 0.0305 }), 13620);
});

test("MD: localRateBasis 'published-table' raises each local rate to the next printed table (guide p. 6)", () => {
  const tableParams = { ...params, localRateBasis: "published-table" };
  const run = (county) =>
    compute(tableParams, {
      periodWagesCents: 200000,
      payPeriodsPerYear: 26,
      filingStatus: "single",
      dependents: 0,
      age65OrBlindCount: 0,
      certificate: { exemptions: 1, county },
    }).withholdingCents;
  assert.equal(run("Carroll County"), 13620); // 3.03 -> 3.05: 1,746.16 x 7.80%
  assert.equal(run("Cecil County"), 13096); // 2.74 -> 2.75: x 7.50%
  assert.equal(run("Harford County"), 13707); // 3.06 -> 3.10: x 7.85%
  assert.equal(run("Washington County"), 13533); // 2.95 -> 3.00: x 7.75%
  assert.equal(run("Montgomery County"), 13882); // 3.20 unchanged
  assert.equal(run("Anne Arundel County"), 13096); // 2.70 -> 2.75 bracket: x 7.50%
});

test("MD 2026: all eight pay frequencies return a result; rule pack metadata", () => {
  for (const periods of [1, 2, 4, 12, 24, 26, 52, 260]) {
    const out = compute(params, {
      periodWagesCents: Math.round(6000000 / periods),
      payPeriodsPerYear: periods,
      filingStatus: "single",
      dependents: 0,
      age65OrBlindCount: 0,
      residentLocality: "Towson",
    });
    assert.ok(Number.isSafeInteger(out.withholdingCents) && out.withholdingCents > 0, `P=${periods}`);
  }
  assert.equal(pack.stateCode, "MD");
  assert.equal(pack.stateName, "MARYLAND");
  assert.equal(pack.taxYear, 2026);
  assert.equal(pack.effectiveFrom, "2026-01-01");
  assert.equal(pack.status, "official");
});
