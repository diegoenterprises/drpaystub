"use strict";

const assert = require("node:assert/strict");
const test = require("node:test");

const {
  ERROR_CODES,
  PayrollTaxError,
  createAuthoritativeFederalPayrollService,
  createAuthoritativeW2Service,
} = require("../services/tax-engine");
const {
  FICA_SCOPE,
  SUPPLEMENTAL_SCOPE,
} = require("../services/tax-engine/authoritative-federal-payroll-2026");

const digest = (character) => `sha256:${character.repeat(64)}`;
const fixedClock = () => new Date("2026-02-06T18:00:00.000Z");

const request = Object.freeze({
  tenantId: "tenant-1",
  employerId: "employer-1",
  employeeId: "employee-1",
  payRunId: "pay-run-1",
  wagePaymentId: "wage-payment-1",
  actorId: "actor-1",
});

function payrollSnapshot() {
  return {
    ...request,
    actorId: undefined,
    taxYear: 2026,
    payRun: {
      id: request.payRunId,
      tenantId: request.tenantId,
      employerId: request.employerId,
      status: "locked",
      approvalStatus: "approved",
      paymentDate: "2026-02-06",
      recordDigest: digest("4"),
    },
    authorization: {
      status: "allowed",
      actorId: request.actorId,
      tenantId: request.tenantId,
      permission: "payroll.tax.calculate",
      decisionDigest: digest("5"),
    },
    wagePayment: {
      id: request.wagePaymentId,
      employeeId: request.employeeId,
      payRunId: request.payRunId,
      status: "locked",
      paymentDate: "2026-02-06",
      ledgerSequence: 2,
      payFrequency: "biweekly",
      grossWagesCents: 200_000,
      regularFederalIncomeTaxWagesCents: 200_000,
      supplementalFederalIncomeTaxWagesCents: 0,
      socialSecurityWagesCents: 200_000,
      medicareWagesCents: 200_000,
      classificationStatus: "approved",
      classificationFamily: "regularAndSupplementalCashWagesOnly",
      recordDigest: digest("6"),
      classificationRuleDigest: digest("c"),
      supplementalTreatment: { kind: "none" },
    },
    w4: {
      id: "w4-1",
      employeeId: request.employeeId,
      status: "signed",
      version: 2026,
      signedAt: "2026-01-02T00:00:00.000Z",
      effectiveFrom: "2026-01-03",
      effectiveThrough: null,
      recordDigest: digest("a"),
      filingStatus: "singleOrMarriedFilingSeparately",
      step2Checked: false,
      step3CreditsCents: 0,
      step4OtherIncomeCents: 0,
      step4DeductionsCents: 0,
      step4AdditionalWithholdingCents: 0,
      exempt: false,
      exemptCertificationValidForPaymentDate: false,
    },
    w4Selection: {
      status: "exactlyOneEffectiveSignedRecord",
      recordCount: 1,
      paymentDate: "2026-02-06",
      selectionDigest: digest("7"),
    },
    workerTaxProfile: {
      employeeId: request.employeeId,
      status: "verified",
      nonresidentAlienTreatment: "notNonresidentAlien",
      evidenceDigest: digest("b"),
    },
    priorYtdLedger: {
      tenantId: request.tenantId,
      employeeId: request.employeeId,
      taxYear: 2026,
      status: "posted",
      throughDate: "2026-01-31",
      throughLedgerSequence: 1,
      ficaAggregationScope: FICA_SCOPE,
      supplementalAggregationScope: SUPPLEMENTAL_SCOPE,
      revisionDigest: digest("d"),
      employerFicaEntries: [
        {
          id: "wage-payment-0",
          status: "posted",
          tenantId: request.tenantId,
          employerId: request.employerId,
          employeeId: request.employeeId,
          paymentDate: "2026-01-23",
          ledgerSequence: 1,
          recordDigest: digest("8"),
          socialSecurityWagesCents: 100_000,
          medicareWagesCents: 100_000,
        },
      ],
      commonControlSupplementalEntries: [],
    },
  };
}

function payrollRepository(snapshot = payrollSnapshot()) {
  const state = { snapshot, receipts: [], saved: [] };
  return {
    state,
    async loadFederalPayrollSnapshot() {
      return state.snapshot;
    },
    async findCalculationReceipt({ idempotencyKey }) {
      return state.receipts.find((entry) => entry.idempotencyKey === idempotencyKey) || null;
    },
    async saveCalculationReceipt(receipt) {
      state.saved.push(receipt);
      state.receipts.push(receipt);
    },
  };
}

function assertCode(code) {
  return (error) => error instanceof PayrollTaxError && error.code === code;
}

test("authoritative payroll accepts identifiers only and persists a deterministic receipt", async () => {
  const repository = payrollRepository();
  const service = createAuthoritativeFederalPayrollService({ repository, clock: fixedClock });
  const receipt = await service.calculate(request);

  assert.equal(receipt.result.employeeFederalIncomeTaxWithheldCents, 15_615);
  assert.equal(receipt.result.employeeSocialSecurityTaxCents, 12_400);
  assert.equal(receipt.result.employeeMedicareTaxCents, 2_900);
  assert.equal(receipt.recordedAt, "2026-02-06T18:00:00.000Z");
  assert.match(receipt.idempotencyKey, /^sha256:[a-f0-9]{64}$/);
  assert.match(receipt.receiptDigest, /^sha256:[a-f0-9]{64}$/);
  assert.equal(repository.state.saved.length, 1);

  const replay = await service.calculate(request);
  assert.deepEqual(replay, receipt);
  assert.equal(repository.state.saved.length, 1);
  assert.doesNotMatch(JSON.stringify(receipt), /ssn|socialSecurityNumber|employeeName/i);

  await assert.rejects(
    service.calculate({ ...request, taxableWagesCents: 1 }),
    assertCode(ERROR_CODES.INVALID_REQUEST)
  );
});

test("authoritative payroll derives YTD thresholds only from posted server ledger entries", async () => {
  const snapshot = payrollSnapshot();
  snapshot.wagePayment.grossWagesCents = 100_000;
  snapshot.wagePayment.regularFederalIncomeTaxWagesCents = 0;
  snapshot.wagePayment.supplementalFederalIncomeTaxWagesCents = 100_000;
  snapshot.wagePayment.socialSecurityWagesCents = 100_000;
  snapshot.wagePayment.medicareWagesCents = 100_000;
  snapshot.wagePayment.supplementalTreatment = {
    kind: "optionalFlatRate",
    approvalStatus: "approved",
    flatRateEligible: true,
    determinationDigest: digest("e"),
  };
  snapshot.w4.step4AdditionalWithholdingCents = 50_000;
  snapshot.priorYtdLedger.employerFicaEntries = [];
  snapshot.priorYtdLedger.commonControlSupplementalEntries = [
    {
      id: "group-payment-1",
      status: "posted",
      tenantId: request.tenantId,
      employerId: "common-control-employer-2",
      employeeId: request.employeeId,
      paymentDate: "2026-01-23",
      ledgerSequence: 1,
      recordDigest: digest("9"),
      supplementalFederalIncomeTaxWagesCents: 99_950_000,
    },
  ];
  const service = createAuthoritativeFederalPayrollService({
    repository: payrollRepository(snapshot),
    clock: fixedClock,
  });
  const receipt = await service.calculate(request);
  assert.equal(receipt.result.regularFederalIncomeTaxWithheldCents, 0);
  assert.equal(receipt.result.supplementalFederalIncomeTaxWithheldCents, 29_500);
  assert.equal(receipt.result.employeeFederalIncomeTaxWithheldCents, 29_500);
});

test("authoritative payroll sequences same-day off-cycle payments and applies mandatory 37 percent", async () => {
  const snapshot = payrollSnapshot();
  snapshot.wagePayment.grossWagesCents = 100_000;
  snapshot.wagePayment.regularFederalIncomeTaxWagesCents = 0;
  snapshot.wagePayment.supplementalFederalIncomeTaxWagesCents = 100_000;
  snapshot.wagePayment.socialSecurityWagesCents = 100_000;
  snapshot.wagePayment.medicareWagesCents = 100_000;
  snapshot.wagePayment.supplementalTreatment = {
    kind: "mandatoryExcessRate",
    approvalStatus: "approved",
    flatRateEligible: false,
    determinationDigest: digest("e"),
  };
  snapshot.priorYtdLedger.throughDate = "2026-02-06";
  snapshot.priorYtdLedger.employerFicaEntries = [];
  snapshot.priorYtdLedger.commonControlSupplementalEntries = [
    {
      id: "same-day-off-cycle-1",
      status: "posted",
      tenantId: request.tenantId,
      employerId: request.employerId,
      employeeId: request.employeeId,
      paymentDate: "2026-02-06",
      ledgerSequence: 1,
      recordDigest: digest("9"),
      supplementalFederalIncomeTaxWagesCents: 100_000_000,
    },
  ];
  const service = createAuthoritativeFederalPayrollService({
    repository: payrollRepository(snapshot),
    clock: fixedClock,
  });
  const receipt = await service.calculate(request);
  assert.equal(receipt.result.regularFederalIncomeTaxWithheldCents, 0);
  assert.equal(receipt.result.supplementalFederalIncomeTaxWithheldCents, 37_000);
});

test("authoritative payroll rejects cross-tenant, unlocked, unsigned, unapproved, and incomplete snapshots", async (t) => {
  const cases = [
    ["cross tenant", (snapshot) => { snapshot.tenantId = "tenant-2"; }, ERROR_CODES.INVALID_SERVER_SNAPSHOT],
    ["unauthorized actor", (snapshot) => { snapshot.authorization.status = "denied"; }, ERROR_CODES.ACCESS_DENIED],
    ["unlocked pay run", (snapshot) => { snapshot.payRun.status = "draft"; }, ERROR_CODES.PAY_RUN_NOT_LOCKED],
    ["unlocked payment", (snapshot) => { snapshot.wagePayment.status = "draft"; }, ERROR_CODES.WAGE_PAYMENT_NOT_LOCKED],
    ["unsigned W-4", (snapshot) => { snapshot.w4.status = "draft"; }, ERROR_CODES.W4_STATUS_INVALID],
    ["ambiguous W-4", (snapshot) => { snapshot.w4Selection.recordCount = 2; }, ERROR_CODES.W4_REQUIRED],
    ["future W-4", (snapshot) => { snapshot.w4.effectiveFrom = "2026-03-01"; }, ERROR_CODES.W4_INEFFECTIVE],
    ["unapproved classification", (snapshot) => { snapshot.wagePayment.classificationStatus = "pending"; }, ERROR_CODES.WAGE_CLASSIFICATION_UNAPPROVED],
    ["unsupported classification", (snapshot) => { snapshot.wagePayment.classificationFamily = "imputedBenefits"; }, ERROR_CODES.WAGE_CLASSIFICATION_UNSUPPORTED],
    ["unposted ledger", (snapshot) => { snapshot.priorYtdLedger.status = "draft"; }, ERROR_CODES.LEDGER_NOT_AUTHORITATIVE],
    ["incomplete FICA scope", (snapshot) => { snapshot.priorYtdLedger.ficaAggregationScope = "partial"; }, ERROR_CODES.LEDGER_NOT_AUTHORITATIVE],
    ["NRA treaty exception", (snapshot) => { snapshot.workerTaxProfile.nonresidentAlienTreatment = "treatyExempt"; }, ERROR_CODES.NRA_EXCEPTION_UNSUPPORTED],
  ];
  for (const [name, mutate, code] of cases) {
    await t.test(name, async () => {
      const snapshot = payrollSnapshot();
      mutate(snapshot);
      const service = createAuthoritativeFederalPayrollService({
        repository: payrollRepository(snapshot),
        clock: fixedClock,
      });
      await assert.rejects(service.calculate(request), assertCode(code));
    });
  }
});

test("authoritative payroll detects conflicting persisted receipt evidence", async () => {
  const repository = payrollRepository();
  const service = createAuthoritativeFederalPayrollService({ repository, clock: fixedClock });
  const receipt = await service.calculate(request);
  repository.state.receipts[0] = { ...receipt, resultDigest: digest("f") };
  await assert.rejects(
    service.calculate(request),
    assertCode(ERROR_CODES.IDEMPOTENCY_CONFLICT)
  );
});

const w2Request = Object.freeze({
  tenantId: "tenant-1",
  employerId: "employer-1",
  employeeId: "employee-1",
  actorId: "actor-1",
  taxYear: 2026,
});

function w2Snapshot() {
  const base = {
    tenantId: w2Request.tenantId,
    employerId: w2Request.employerId,
    employeeId: w2Request.employeeId,
    taxYear: 2026,
    ledgerStatus: "closed",
    reconciliationStatus: "approved",
    identityStatus: "verified",
    ledgerRevisionDigest: digest("1"),
    reconciliationDigest: digest("2"),
    identityDigest: digest("3"),
    authorization: {
      status: "allowed",
      actorId: w2Request.actorId,
      tenantId: w2Request.tenantId,
      permission: "payroll.w2.aggregate",
      decisionDigest: digest("4"),
    },
  };
  const entry = (id, wages, withheld) => ({
    id,
    status: "posted",
    tenantId: w2Request.tenantId,
    employerId: w2Request.employerId,
    employeeId: w2Request.employeeId,
    taxYear: 2026,
    paymentDate: id === "ledger-1" ? "2026-01-15" : "2026-01-31",
    recordDigest: id === "ledger-1" ? digest("5") : digest("6"),
    federalIncomeTaxWagesCents: wages,
    federalIncomeTaxWithheldCents: withheld,
    socialSecurityWagesCents: wages,
    socialSecurityTipsCents: 0,
    socialSecurityTaxWithheldCents: Math.round(wages * 0.062),
    medicareWagesTipsCents: wages,
    medicareTaxWithheldCents: Math.round(wages * 0.0145),
  });
  return { ...base, entries: [entry("ledger-1", 200_000, 15_615), entry("ledger-2", 300_000, 19_231)] };
}

function w2Repository(snapshot = w2Snapshot()) {
  const state = { snapshot, receipts: [], saved: [] };
  return {
    state,
    async loadClosedW2LedgerSnapshot() { return state.snapshot; },
    async findW2AggregationReceipt({ idempotencyKey }) {
      return state.receipts.find((entry) => entry.idempotencyKey === idempotencyKey) || null;
    },
    async saveW2AggregationReceipt(receipt) {
      state.saved.push(receipt);
      state.receipts.push(receipt);
    },
  };
}

test("authoritative W-2 sums only closed, reconciled, posted ledger cents", async () => {
  const repository = w2Repository();
  const service = createAuthoritativeW2Service({ repository, clock: fixedClock });
  const receipt = await service.aggregate(w2Request);
  assert.deepEqual(receipt.boxes, {
    box1WagesTipsCompensationCents: 500_000,
    box2FederalIncomeTaxWithheldCents: 34_846,
    box3SocialSecurityWagesCents: 500_000,
    box4SocialSecurityTaxWithheldCents: 31_000,
    box5MedicareWagesTipsCents: 500_000,
    box6MedicareTaxWithheldCents: 7_250,
    box7SocialSecurityTipsCents: 0,
  });
  assert.equal(repository.state.saved.length, 1);
  assert.deepEqual(await service.aggregate(w2Request), receipt);
  assert.equal(repository.state.saved.length, 1);
});

test("authoritative W-2 rejects open years, unreconciled data, duplicates, and client boxes", async () => {
  for (const [mutate, code] of [
    [(snapshot) => { snapshot.ledgerStatus = "open"; }, ERROR_CODES.W2_YEAR_NOT_CLOSED],
    [(snapshot) => { snapshot.reconciliationStatus = "pending"; }, ERROR_CODES.W2_RECONCILIATION_INCOMPLETE],
    [(snapshot) => { snapshot.entries[1].id = snapshot.entries[0].id; }, ERROR_CODES.LEDGER_ENTRY_INVALID],
  ]) {
    const snapshot = w2Snapshot();
    mutate(snapshot);
    const service = createAuthoritativeW2Service({
      repository: w2Repository(snapshot),
      clock: fixedClock,
    });
    await assert.rejects(service.aggregate(w2Request), assertCode(code));
  }

  const service = createAuthoritativeW2Service({
    repository: w2Repository(),
    clock: fixedClock,
  });
  await assert.rejects(
    service.aggregate({ ...w2Request, box1Cents: 1 }),
    assertCode(ERROR_CODES.INVALID_REQUEST)
  );
});
