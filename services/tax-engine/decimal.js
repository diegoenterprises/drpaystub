"use strict";

// Exact fixed-point decimal used by every withholding formula.
//
// Money and rates are held as BigInt scaled by 10^12, so dollars-and-cents
// values and published rates (which have far fewer than 12 decimals) are
// represented exactly. Multiplying a 2-decimal amount by a 6-decimal rate is
// exact; division rounds half away from zero at the 12th decimal, far below
// one cent. Binary floating point never touches a tax amount.

const SCALE_DIGITS = 12;
const SCALE = 10n ** BigInt(SCALE_DIGITS);

function parseDecimalString(text) {
  const match = /^\s*([+-])?(\d+)(?:\.(\d+))?\s*$/.exec(text);
  if (!match) throw new TypeError(`Invalid decimal: ${JSON.stringify(text)}`);
  const [, sign, whole, fraction = ""] = match;
  if (fraction.length > SCALE_DIGITS) {
    throw new RangeError(`Decimal has more than ${SCALE_DIGITS} fraction digits: ${text}`);
  }
  const scaled = BigInt(whole) * SCALE + BigInt(fraction.padEnd(SCALE_DIGITS, "0"));
  return sign === "-" ? -scaled : scaled;
}

function numberToScaled(value) {
  if (!Number.isFinite(value)) throw new TypeError(`Invalid decimal number: ${value}`);
  if (Number.isSafeInteger(value)) return BigInt(value) * SCALE;
  // Shortest round-trip representation, so the literal 0.0495 becomes exactly
  // 0.0495 rather than its binary neighbour.
  const text = String(value);
  if (/e/i.test(text)) return parseDecimalString(value.toFixed(SCALE_DIGITS));
  return parseDecimalString(text);
}

function divRoundHalfAwayFromZero(numerator, denominator) {
  if (denominator === 0n) throw new RangeError("Division by zero");
  const negative = numerator < 0n !== denominator < 0n;
  const n = numerator < 0n ? -numerator : numerator;
  const d = denominator < 0n ? -denominator : denominator;
  const quotient = (2n * n + d) / (2n * d);
  return negative ? -quotient : quotient;
}

class Dec {
  constructor(scaled) {
    if (typeof scaled !== "bigint") throw new TypeError("Use Dec.from()");
    this.s = scaled;
    Object.freeze(this);
  }

  static from(value) {
    if (value instanceof Dec) return value;
    if (typeof value === "bigint") return new Dec(value * SCALE);
    if (typeof value === "number") return new Dec(numberToScaled(value));
    if (typeof value === "string") return new Dec(parseDecimalString(value));
    throw new TypeError(`Cannot convert ${typeof value} to Dec`);
  }

  /** Integer cents (number or bigint) -> Dec dollars. */
  static fromCents(cents) {
    if (typeof cents === "bigint") return new Dec((cents * SCALE) / 100n);
    if (!Number.isSafeInteger(cents)) {
      throw new TypeError(`Cents must be a safe integer, got ${cents}`);
    }
    return new Dec((BigInt(cents) * SCALE) / 100n);
  }

  static zero() {
    return ZERO;
  }

  static max(...values) {
    return values.map(Dec.from).reduce((a, b) => (a.s >= b.s ? a : b));
  }

  static min(...values) {
    return values.map(Dec.from).reduce((a, b) => (a.s <= b.s ? a : b));
  }

  plus(other) {
    return new Dec(this.s + Dec.from(other).s);
  }

  minus(other) {
    return new Dec(this.s - Dec.from(other).s);
  }

  times(other) {
    return new Dec(divRoundHalfAwayFromZero(this.s * Dec.from(other).s, SCALE));
  }

  div(other) {
    return new Dec(divRoundHalfAwayFromZero(this.s * SCALE, Dec.from(other).s));
  }

  neg() {
    return new Dec(-this.s);
  }

  abs() {
    return this.s < 0n ? this.neg() : this;
  }

  cmp(other) {
    const o = Dec.from(other).s;
    return this.s < o ? -1 : this.s > o ? 1 : 0;
  }

  eq(other) {
    return this.cmp(other) === 0;
  }

  gt(other) {
    return this.cmp(other) > 0;
  }

  gte(other) {
    return this.cmp(other) >= 0;
  }

  lt(other) {
    return this.cmp(other) < 0;
  }

  lte(other) {
    return this.cmp(other) <= 0;
  }

  isZero() {
    return this.s === 0n;
  }

  isNegative() {
    return this.s < 0n;
  }

  /** max(this, 0) */
  floorZero() {
    return this.s < 0n ? ZERO : this;
  }

  /**
   * Round to `places` decimals.
   * mode: "half-up" (half away from zero; the default), "down" (truncate
   * toward zero), "up" (away from zero), "half-even".
   */
  round(places = 2, mode = "half-up") {
    if (!Number.isInteger(places) || places < 0 || places > SCALE_DIGITS) {
      throw new RangeError(`Unsupported decimal places: ${places}`);
    }
    const unit = 10n ** BigInt(SCALE_DIGITS - places);
    const negative = this.s < 0n;
    const magnitude = negative ? -this.s : this.s;
    const quotient = magnitude / unit;
    const remainder = magnitude % unit;
    let rounded = quotient;
    if (mode === "half-up") {
      if (2n * remainder >= unit) rounded += 1n;
    } else if (mode === "up") {
      if (remainder > 0n) rounded += 1n;
    } else if (mode === "half-even") {
      if (2n * remainder > unit || (2n * remainder === unit && quotient % 2n === 1n)) {
        rounded += 1n;
      }
    } else if (mode !== "down") {
      throw new RangeError(`Unsupported rounding mode: ${mode}`);
    }
    const scaled = rounded * unit;
    return new Dec(negative ? -scaled : scaled);
  }

  /** Whole-dollar rounding helpers used by several state formulas. */
  roundToDollar(mode = "half-up") {
    return this.round(0, mode);
  }

  /** Integer cents as a JS number, rounding half away from zero. */
  toCents(mode = "half-up") {
    const cents = this.round(2, mode).s / (SCALE / 100n);
    if (cents > BigInt(Number.MAX_SAFE_INTEGER) || cents < -BigInt(Number.MAX_SAFE_INTEGER)) {
      throw new RangeError("Cents exceed the safe integer range");
    }
    return Number(cents);
  }

  toNumber() {
    return Number(this.toString());
  }

  toString() {
    const negative = this.s < 0n;
    const magnitude = negative ? -this.s : this.s;
    const whole = magnitude / SCALE;
    const fraction = (magnitude % SCALE).toString().padStart(SCALE_DIGITS, "0").replace(/0+$/, "");
    return `${negative ? "-" : ""}${whole}${fraction ? `.${fraction}` : ""}`;
  }

  toFixed(places = 2) {
    const rounded = this.round(places);
    const negative = rounded.s < 0n;
    const magnitude = negative ? -rounded.s : rounded.s;
    const whole = magnitude / SCALE;
    if (places === 0) return `${negative ? "-" : ""}${whole}`;
    const fraction = (magnitude % SCALE).toString().padStart(SCALE_DIGITS, "0").slice(0, places);
    return `${negative ? "-" : ""}${whole}.${fraction}`;
  }

  toJSON() {
    return this.toString();
  }
}

const ZERO = new Dec(0n);

/** Shorthand: D(1234.56), D("0.0495"), D(someDec). */
function D(value) {
  return Dec.from(value);
}

module.exports = { D, Dec };
