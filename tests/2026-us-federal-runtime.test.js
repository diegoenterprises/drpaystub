"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const runtime = require("../services/tax-engine");
const oracle = require("./reference/2026FederalOracle");

const fixture = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "fixtures", "2026-us-federal-golden-vectors.json"),
    "utf8"
  )
);

const METHOD_NAMES = Object.freeze({
  federalIncomeTaxWithholding: "calculateFederalIncomeTaxWithholding",
  supplementalFederalWithholding: "calculateSupplementalFederalWithholding",
  fica: "calculateFica",
  w2Aggregation: "aggregateW2",
});

function assertCode(code) {
  return (error) => error instanceof runtime.PayrollTaxError && error.code === code;
}

test("runtime matches every bounded non-EFW2 independent vector exactly", () => {
  for (const vector of fixture.vectors.filter((entry) => entry.capability !== "efw2Serialization")) {
    const method = runtime[METHOD_NAMES[vector.capability]];
    assert.equal(typeof method, "function", vector.id);
    assert.deepEqual(method(vector.input), vector.expected, vector.id);
  }
});

test("runtime rules agree with the independent oracle across deterministic adversarial wages", () => {
  const frequencies = [
    "annual",
    "semiannual",
    "quarterly",
    "monthly",
    "semimonthly",
    "biweekly",
    "weekly",
    "daily",
  ];
  const statuses = [
    "singleOrMarriedFilingSeparately",
    "marriedFilingJointly",
    "headOfHousehold",
  ];
  let seed = 0x5a17c0de;
  const next = () => {
    seed = (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;
    return seed;
  };

  for (let index = 0; index < 2_400; index += 1) {
    const payFrequency = frequencies[index % frequencies.length];
    const filingStatus = statuses[index % statuses.length];
    const nonresidentAlienAdjustment = index % 13 === 0;
    const effectiveStatus = nonresidentAlienAdjustment
      ? "singleOrMarriedFilingSeparately"
      : filingStatus;
    const input = {
      taxableWagesCents: next() % 5_000_001,
      payFrequency,
      nonresidentAlienAdjustment,
      w4: {
        version: 2026,
        filingStatus: effectiveStatus,
        step2Checked: next() % 2 === 0,
        step3CreditsCents: nonresidentAlienAdjustment ? 0 : next() % 500_001,
        step4OtherIncomeCents: next() % 2_000_001,
        step4DeductionsCents: next() % 2_000_001,
        step4AdditionalWithholdingCents: next() % 10_001,
        exempt: false,
      },
      ...(payFrequency === "daily" ? { dailyPayrollPeriodDays: 1 } : {}),
    };
    const oracleInput = { ...input };
    delete oracleInput.dailyPayrollPeriodDays;
    assert.deepEqual(
      runtime.calculateFederalIncomeTaxWithholding(input),
      oracle.calculateFederalIncomeTaxWithholding(oracleInput),
      `FIT randomized case ${index}`
    );
  }
});

test("runtime rules agree with the independent oracle across FICA cap and threshold neighborhoods", () => {
  const ssBase = runtime.RULE_PACK.fica.socialSecurityWageBaseCents;
  const medicareThreshold =
    runtime.RULE_PACK.fica.additionalMedicareEmployerThresholdCents;
  const priors = [
    0,
    ssBase - 1,
    ssBase,
    ssBase + 1,
    medicareThreshold - 1,
    medicareThreshold,
    medicareThreshold + 1,
  ];
  const currents = [0, 1, 2, 99, 100, 101, 99_999, 100_000, 100_001];
  for (const prior of priors) {
    for (const current of currents) {
      const input = {
        currentSocialSecurityWagesCents: current,
        priorYtdSocialSecurityWagesCents: prior,
        currentMedicareWagesCents: current,
        priorYtdMedicareWagesCents: prior,
      };
      assert.deepEqual(runtime.calculateFica(input), oracle.calculateFica(input));
    }
  }
});

test("all runtime monetary contracts reject omitted, floating, negative, and unknown values", () => {
  const validFit = {
    taxableWagesCents: 200_000,
    payFrequency: "biweekly",
    nonresidentAlienAdjustment: false,
    w4: {
      version: 2026,
      filingStatus: "singleOrMarriedFilingSeparately",
      step2Checked: false,
      step3CreditsCents: 0,
      step4OtherIncomeCents: 0,
      step4DeductionsCents: 0,
      step4AdditionalWithholdingCents: 0,
      exempt: false,
    },
  };
  assert.throws(
    () => runtime.calculateFederalIncomeTaxWithholding({ ...validFit, taxableWagesCents: 1.5 }),
    assertCode(runtime.ERROR_CODES.MONEY_INVALID)
  );
  const missing = structuredClone(validFit);
  delete missing.w4.step4DeductionsCents;
  assert.throws(
    () => runtime.calculateFederalIncomeTaxWithholding(missing),
    assertCode(runtime.ERROR_CODES.INVALID_REQUEST)
  );
  assert.throws(
    () => runtime.calculateFederalIncomeTaxWithholding({ ...validFit, clientTaxOverrideCents: 1 }),
    assertCode(runtime.ERROR_CODES.INVALID_REQUEST)
  );
  assert.throws(
    () => runtime.calculateFica({
      currentSocialSecurityWagesCents: -1,
      priorYtdSocialSecurityWagesCents: 0,
      currentMedicareWagesCents: 0,
      priorYtdMedicareWagesCents: 0,
    }),
    assertCode(runtime.ERROR_CODES.MONEY_INVALID)
  );
  assert.throws(
    () => runtime.calculateFica({
      currentSocialSecurityWagesCents: -0,
      priorYtdSocialSecurityWagesCents: 0,
      currentMedicareWagesCents: 0,
      priorYtdMedicareWagesCents: 0,
    }),
    assertCode(runtime.ERROR_CODES.MONEY_INVALID)
  );
});

test("NRA and exempt W-4 cases enforce their exact supported boundaries", () => {
  const base = {
    taxableWagesCents: 200_000,
    payFrequency: "biweekly",
    paymentDate: "2026-02-06",
    nonresidentAlienAdjustment: true,
    w4: {
      version: 2026,
      filingStatus: "singleOrMarriedFilingSeparately",
      step2Checked: false,
      step3CreditsCents: 0,
      step4OtherIncomeCents: 0,
      step4DeductionsCents: 0,
      step4AdditionalWithholdingCents: 0,
      exempt: false,
    },
  };
  assert.throws(
    () => runtime.calculateFederalIncomeTaxWithholding({
      ...base,
      w4: { ...base.w4, filingStatus: "marriedFilingJointly" },
    }),
    assertCode(runtime.ERROR_CODES.NRA_CLASSIFICATION_INVALID)
  );
  assert.throws(
    () => runtime.calculateFederalIncomeTaxWithholding({
      ...base,
      w4: { ...base.w4, step3CreditsCents: 100 },
    }),
    assertCode(runtime.ERROR_CODES.NRA_EXCEPTION_UNSUPPORTED)
  );
  assert.throws(
    () => runtime.calculateFederalIncomeTaxWithholding({
      ...base,
      nonresidentAlienAdjustment: false,
      w4: { ...base.w4, exempt: true },
    }),
    assertCode(runtime.ERROR_CODES.W4_EXEMPT_CERTIFICATION_INVALID)
  );
  assert.throws(
    () => runtime.calculateFederalIncomeTaxWithholding({
      ...base,
      payFrequency: "daily",
    }),
    assertCode(runtime.ERROR_CODES.DAILY_PERIOD_UNSUPPORTED)
  );
});

test("supplemental withholding requires explicit eligibility and applies 22/37 percent portions", () => {
  assert.deepEqual(
    runtime.calculateSupplementalFederalWithholding({
      currentSupplementalWagesCents: 200,
      priorYtdSupplementalWagesCents: 99_999_900,
      method: "optionalFlatRate",
      flatRateEligible: true,
    }),
    { employeeFederalIncomeTaxWithheldCents: 59 }
  );
  assert.throws(
    () => runtime.calculateSupplementalFederalWithholding({
      currentSupplementalWagesCents: 100_000,
      priorYtdSupplementalWagesCents: 0,
      method: "optionalFlatRate",
      flatRateEligible: false,
    }),
    assertCode(runtime.ERROR_CODES.SUPPLEMENTAL_FLAT_RATE_INELIGIBLE)
  );
  assert.throws(
    () => runtime.calculateSupplementalFederalWithholding({
      currentSupplementalWagesCents: 100_000,
      priorYtdSupplementalWagesCents: 0,
      method: "aggregateMethod",
      flatRateEligible: true,
    }),
    assertCode(runtime.ERROR_CODES.SUPPLEMENTAL_METHOD_UNSUPPORTED)
  );
  assert.deepEqual(
    runtime.calculateSupplementalFederalWithholding({
      currentSupplementalWagesCents: 100_000,
      priorYtdSupplementalWagesCents: 100_000_000,
      method: "mandatoryExcessRate",
      flatRateEligible: false,
    }),
    { employeeFederalIncomeTaxWithheldCents: 37_000 }
  );
  assert.throws(
    () => runtime.calculateSupplementalFederalWithholding({
      currentSupplementalWagesCents: 100_000,
      priorYtdSupplementalWagesCents: 99_999_999,
      method: "mandatoryExcessRate",
      flatRateEligible: false,
    }),
    assertCode(runtime.ERROR_CODES.SUPPLEMENTAL_METHOD_UNSUPPORTED)
  );
});

test("W-2 returns posted ledger cents exactly and never recalculates annual liability", () => {
  const entries = [
    {
      federalIncomeTaxWagesCents: 10_000_000,
      federalIncomeTaxWithheldCents: 777_777,
      socialSecurityWagesCents: 9_000_000,
      socialSecurityTipsCents: 100_000,
      socialSecurityTaxWithheldCents: 500_001,
      medicareWagesTipsCents: 10_100_000,
      medicareTaxWithheldCents: 200_003,
    },
    {
      federalIncomeTaxWagesCents: 1,
      federalIncomeTaxWithheldCents: 2,
      socialSecurityWagesCents: 3,
      socialSecurityTipsCents: 4,
      socialSecurityTaxWithheldCents: 5,
      medicareWagesTipsCents: 7,
      medicareTaxWithheldCents: 6,
    },
  ];
  assert.deepEqual(runtime.aggregateW2({ ledgerEntries: entries }), {
    box1WagesTipsCompensationCents: 10_000_001,
    box2FederalIncomeTaxWithheldCents: 777_779,
    box3SocialSecurityWagesCents: 9_000_003,
    box4SocialSecurityTaxWithheldCents: 500_006,
    box5MedicareWagesTipsCents: 10_100_007,
    box6MedicareTaxWithheldCents: 200_009,
    box7SocialSecurityTipsCents: 100_004,
  });
  assert.throws(
    () => runtime.aggregateW2({ ledgerEntries: [{ ...entries[0], socialSecurityWagesCents: 18_450_000 }] }),
    assertCode(runtime.ERROR_CODES.W2_LEDGER_RECONCILIATION_INVALID)
  );
  const missing = { ...entries[0] };
  delete missing.federalIncomeTaxWithheldCents;
  assert.throws(
    () => runtime.aggregateW2({ ledgerEntries: [missing] }),
    assertCode(runtime.ERROR_CODES.LEDGER_ENTRY_INVALID)
  );
});

test("official 2026 IRS W-2 rejection conditions fail closed with stable domain codes", () => {
  // IRS General Instructions for Forms W-2 and W-3 (2026), page 2:
  // https://www.irs.gov/pub/irs-pdf/iw2w3.pdf
  const base = {
    federalIncomeTaxWagesCents: 0,
    federalIncomeTaxWithheldCents: 0,
    socialSecurityWagesCents: 0,
    socialSecurityTipsCents: 0,
    socialSecurityTaxWithheldCents: 0,
    medicareWagesTipsCents: 0,
    medicareTaxWithheldCents: 0,
  };
  const authority = runtime.RULE_PACK.sourceArtifacts.find(
    (entry) => entry.id === "IRS-IW2W3-2026"
  );
  assert.equal(authority.url, "https://www.irs.gov/pub/irs-pdf/iw2w3.pdf");
  assert.equal(
    authority.sha256,
    "d16b9f506f039f5af24f01fad699b0b60d392ac7920fcff528c7d97740c792b6"
  );
  assert.ok(authority.relevantPages.includes(2));

  assert.throws(
    () => runtime.aggregateW2({ ledgerEntries: [{
      ...base,
      socialSecurityWagesCents: 6_000,
      socialSecurityTipsCents: 4_000,
      medicareWagesTipsCents: 9_999,
    }] }),
    assertCode(runtime.ERROR_CODES.W2_BOX5_BELOW_SOCIAL_SECURITY_WAGES_AND_TIPS)
  );
  assert.throws(
    () => runtime.aggregateW2({ ledgerEntries: [{
      ...base,
      socialSecurityTaxWithheldCents: 1,
    }] }),
    assertCode(runtime.ERROR_CODES.W2_BOX4_WITHOUT_SOCIAL_SECURITY_WAGES)
  );
  assert.throws(
    () => runtime.aggregateW2({ ledgerEntries: [{
      ...base,
      medicareTaxWithheldCents: 1,
    }] }),
    assertCode(runtime.ERROR_CODES.W2_BOX6_WITHOUT_MEDICARE_WAGES)
  );
});

test("rule pack exposes real source digests and reports its verified status", () => {
  const descriptor = runtime.getRulePackDescriptor();
  assert.equal(descriptor.taxYear, 2026);
  assert.equal(descriptor.certificationStatus, "verified");
  assert.equal(descriptor.productionEnabled, true);
  assert.match(descriptor.digest, /^sha256:[a-f0-9]{64}$/);
  const fixtureHashes = new Set(
    fixture.authorities.filter((entry) => entry.sha256).map((entry) => entry.sha256)
  );
  for (const source of runtime.RULE_PACK.sourceArtifacts.filter((entry) => entry.sha256)) {
    assert.ok(fixtureHashes.has(source.sha256), source.id);
  }
});

test("Tax Year 2026 EFW2 remains a stable, explicit unavailable capability", () => {
  assert.throws(
    () => runtime.buildEfw2({}),
    (error) =>
      error instanceof runtime.PayrollTaxError &&
      error.code === runtime.ERROR_CODES.EFW2_NOT_CERTIFIED &&
      error.status === 503
  );
});
