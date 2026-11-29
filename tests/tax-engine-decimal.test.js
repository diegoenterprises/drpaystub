"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { D, Dec } = require("../services/tax-engine/decimal");
const lib = require("../services/tax-engine/states/_lib");

test("Dec represents short decimals exactly and rounds half up", () => {
  assert.equal(D(0.1).plus(0.2).toString(), "0.3");
  assert.equal(D("1.005").toCents(), 101);
  assert.equal(D(1.005).toCents(), 101);
  assert.equal(D(2.675).round(2).toString(), "2.68");
  assert.equal(D(-2.675).round(2).toString(), "-2.68");
  assert.equal(D(2.5).round(0, "half-even").toString(), "2");
  assert.equal(D(3.5).round(0, "half-even").toString(), "4");
  assert.equal(D(2.999).round(2, "down").toString(), "2.99");
  assert.equal(D(2.991).round(2, "up").toString(), "3");
  assert.equal(D(1234.5).toFixed(2), "1234.50");
  assert.equal(Dec.fromCents(123456).toString(), "1234.56");
});

test("Dec multiplication of money by published rates is exact", () => {
  assert.equal(D(1234.56).times(0.0495).toString(), "61.11072");
  assert.equal(D(100000).times(0.062).toCents(), 620000);
  assert.equal(D(184500).times("0.062").toString(), "11439");
  assert.equal(D(1).div(3).times(3).round(10).toString(), "1");
  assert.equal(D(650).div(26).toString(), "25");
  // exact tie after division: 0.13 / 26 = 0.005
  assert.equal(D(0.13).div(26).toCents(), 1);
});

test("Dec comparisons and helpers", () => {
  assert.ok(D(5).gt(4.99));
  assert.ok(D(5).gte(5));
  assert.ok(D(-1).floorZero().isZero());
  assert.equal(Dec.max(1, 2.5, 2).toString(), "2.5");
  assert.equal(Dec.min(1, 2.5, 2).toString(), "1");
  assert.throws(() => D("abc"));
  assert.throws(() => D(1).div(0));
});

test("state helper tables", () => {
  const excess = [
    { over: 0, base: 0, rate: 0.02 },
    { over: 10000, base: 200, rate: 0.04 },
    { over: 50000, base: 1800, rate: 0.06 },
  ];
  assert.equal(lib.taxFromExcessTable(60000, excess).toString(), "2400");
  assert.equal(lib.taxFromExcessTable(10000, excess).toString(), "200");
  const marginal = [
    { upTo: 10000, rate: 0.02 },
    { upTo: 50000, rate: 0.04 },
    { upTo: null, rate: 0.06 },
  ];
  assert.equal(lib.taxFromMarginalBrackets(60000, marginal).toString(), "2400");
  assert.equal(lib.taxFromMarginalBrackets(0, marginal).toString(), "0");
  assert.equal(lib.annualize(250000, 26).toString(), "65000");
  assert.equal(lib.deannualize(D(2400), 24).toString(), "100");
  assert.equal(lib.localityKey("St. Louis City"), "st louis");
  assert.equal(lib.localityKey("Saint Louis"), "st louis");
  assert.equal(lib.localityKey("Marion County"), "marion");
  assert.equal(lib.result(D(12.345)).withholdingCents, 1235);
  assert.equal(lib.result(D(-3)).withholdingCents, 0);
});
