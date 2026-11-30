"use strict";

const { deepFreeze, isPlainObject, sha256Canonical } = require("./canonical");
const { ERROR_CODES, PayrollTaxError, fail } = require("./errors");
const {
  calculateFederalIncomeTaxWithholding,
  calculateFica,
  calculateSupplementalFederalWithholding,
  getRulePackDescriptor,
} = require("./us-federal-2026");

const REQUEST_KEYS = Object.freeze([
  "actorId",
  "employeeId",
  "employerId",
  "payRunId",
  "tenantId",
  "wagePaymentId",
]);
const FICA_SCOPE = "currentEmployerCompleteNoPredecessorOrCommonPaymaster";
const SUPPLEMENTAL_SCOPE = "commonControlGroupComplete";

function requireObject(value, name) {
  if (!isPlainObject(value)) {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, `${name} must be an object`);
  }
  return value;
}

function requireOwn(value, key, name) {
  if (!Object.prototype.hasOwnProperty.call(value, key)) {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, `${name}.${key} is required`);
  }
  return value[key];
}

function rejectUnknownKeys(value, allowedKeys, name) {
  const allowed = new Set(allowedKeys);
  const unknown = Object.keys(value).filter((key) => !allowed.has(key));
  if (unknown.length > 0) {
    fail(
      ERROR_CODES.INVALID_SERVER_SNAPSHOT,
      `${name} contains unsupported field${unknown.length === 1 ? "" : "s"}: ${unknown.sort().join(", ")}`
    );
  }
}

function requireIdentifier(value, name, code = ERROR_CODES.INVALID_REQUEST) {
  if (
    typeof value !== "string" ||
    value.length < 1 ||
    value.length > 128 ||
    value.trim() !== value ||
    /[\u0000-\u001f\u007f]/.test(value)
  ) {
    fail(code, `${name} must be a nonempty server identifier`);
  }
  return value;
}

function requireCents(value, name) {
  if (!Number.isSafeInteger(value) || value < 0 || Object.is(value, -0)) {
    fail(
      ERROR_CODES.INVALID_SERVER_SNAPSHOT,
      `${name} must be a nonnegative safe integer number of cents`
    );
  }
  return value;
}

function requireSequence(value, name, { allowZero = false } = {}) {
  if (
    !Number.isSafeInteger(value) ||
    value < (allowZero ? 0 : 1) ||
    Object.is(value, -0)
  ) {
    fail(
      ERROR_CODES.INVALID_SERVER_SNAPSHOT,
      `${name} must be an exact ${allowZero ? "nonnegative" : "positive"} ledger sequence`
    );
  }
  return value;
}

function requireBoolean(value, name) {
  if (value !== true && value !== false) {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, `${name} must be an explicit boolean`);
  }
  return value;
}

function requireDigest(value, name) {
  if (typeof value !== "string" || !/^sha256:[a-f0-9]{64}$/.test(value)) {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, `${name} must be a SHA-256 digest`);
  }
  return value;
}

function parseDate(value, name) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    fail(ERROR_CODES.PAYMENT_DATE_INVALID, `${name} must use YYYY-MM-DD`);
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== value) {
    fail(ERROR_CODES.PAYMENT_DATE_INVALID, `${name} must be a real calendar date`);
  }
  if (parsed.getUTCFullYear() !== 2026) {
    fail(ERROR_CODES.TAX_YEAR_UNSUPPORTED, `${name} must fall in tax year 2026`);
  }
  return value;
}

function parseTimestamp(value, name) {
  if (typeof value !== "string") {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, `${name} must be an ISO-8601 timestamp`);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString() !== value) {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, `${name} must be an exact UTC ISO-8601 timestamp`);
  }
  return parsed;
}

function sumCents(entries, field) {
  let total = 0n;
  for (const entry of entries) total += BigInt(requireCents(entry[field], field));
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
    fail(ERROR_CODES.LEDGER_TOTAL_UNSAFE, `${field} ledger total exceeds the exact integer range`);
  }
  return Number(total);
}

function addCents(values, name) {
  const total = values.reduce(
    (sum, value) => sum + BigInt(requireCents(value, name)),
    0n
  );
  if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
    fail(
      ERROR_CODES.LEDGER_TOTAL_UNSAFE,
      `${name} exceeds the exact integer range`
    );
  }
  return Number(total);
}

function validateRequest(request) {
  if (!isPlainObject(request)) {
    fail(ERROR_CODES.INVALID_REQUEST, "Calculation request must be an object of identifiers");
  }
  const unknown = Object.keys(request).filter((key) => !REQUEST_KEYS.includes(key));
  if (unknown.length > 0) {
    fail(
      ERROR_CODES.INVALID_REQUEST,
      `Calculation request accepts identifiers only; unsupported field${unknown.length === 1 ? "" : "s"}: ${unknown.sort().join(", ")}`
    );
  }
  return Object.fromEntries(
    REQUEST_KEYS.map((key) => [key, requireIdentifier(request[key], key)])
  );
}

function validateIdentity(snapshot, request) {
  for (const field of ["tenantId", "employerId", "employeeId", "payRunId", "wagePaymentId"]) {
    const actual = requireIdentifier(
      requireOwn(snapshot, field, "snapshot"),
      `snapshot.${field}`,
      ERROR_CODES.INVALID_SERVER_SNAPSHOT
    );
    if (actual !== request[field]) {
      fail(
        ERROR_CODES.INVALID_SERVER_SNAPSHOT,
        `Server snapshot ${field} does not match the requested subject`
      );
    }
  }
  const authorization = requireObject(
    requireOwn(snapshot, "authorization", "snapshot"),
    "snapshot.authorization"
  );
  if (
    authorization.status !== "allowed" ||
    authorization.actorId !== request.actorId ||
    authorization.tenantId !== request.tenantId ||
    authorization.permission !== "payroll.tax.calculate"
  ) {
    fail(ERROR_CODES.ACCESS_DENIED, "Actor is not authorized for this tenant payroll calculation", {
      status: 403,
    });
  }
  requireDigest(authorization.decisionDigest, "snapshot.authorization.decisionDigest");
}

function validateW4(snapshot, paymentDate, employeeId) {
  const selection = requireObject(
    requireOwn(snapshot, "w4Selection", "snapshot"),
    "snapshot.w4Selection"
  );
  if (
    selection.status !== "exactlyOneEffectiveSignedRecord" ||
    selection.recordCount !== 1 ||
    selection.paymentDate !== paymentDate
  ) {
    fail(
      ERROR_CODES.W4_REQUIRED,
      "Calculation requires exactly one effective signed Form W-4 for the payment date"
    );
  }
  requireDigest(selection.selectionDigest, "snapshot.w4Selection.selectionDigest");
  const w4 = requireObject(requireOwn(snapshot, "w4", "snapshot"), "snapshot.w4");
  if (w4.status !== "signed") {
    fail(ERROR_CODES.W4_STATUS_INVALID, "The authoritative Form W-4 is not signed");
  }
  if (w4.employeeId !== employeeId) {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, "Form W-4 employee ownership mismatch");
  }
  if (w4.version !== 2026) {
    fail(ERROR_CODES.W4_VERSION_UNSUPPORTED, "Only an effective 2026 Form W-4 is supported");
  }
  const signedAt = parseTimestamp(w4.signedAt, "snapshot.w4.signedAt");
  if (signedAt.toISOString().slice(0, 10) > paymentDate) {
    fail(ERROR_CODES.W4_INEFFECTIVE, "Form W-4 was signed after the payment date");
  }
  const effectiveFrom = parseDate(w4.effectiveFrom, "snapshot.w4.effectiveFrom");
  if (effectiveFrom > paymentDate) {
    fail(ERROR_CODES.W4_INEFFECTIVE, "Form W-4 is not yet effective on the payment date");
  }
  if (w4.effectiveThrough !== null) {
    const effectiveThrough = parseDate(
      w4.effectiveThrough,
      "snapshot.w4.effectiveThrough"
    );
    if (effectiveThrough < paymentDate) {
      fail(ERROR_CODES.W4_INEFFECTIVE, "Form W-4 expired before the payment date");
    }
  }
  requireDigest(w4.recordDigest, "snapshot.w4.recordDigest");

  return {
    version: w4.version,
    filingStatus: requireOwn(w4, "filingStatus", "snapshot.w4"),
    step2Checked: requireBoolean(w4.step2Checked, "snapshot.w4.step2Checked"),
    step3CreditsCents: requireCents(
      w4.step3CreditsCents,
      "snapshot.w4.step3CreditsCents"
    ),
    step4OtherIncomeCents: requireCents(
      w4.step4OtherIncomeCents,
      "snapshot.w4.step4OtherIncomeCents"
    ),
    step4DeductionsCents: requireCents(
      w4.step4DeductionsCents,
      "snapshot.w4.step4DeductionsCents"
    ),
    step4AdditionalWithholdingCents: requireCents(
      w4.step4AdditionalWithholdingCents,
      "snapshot.w4.step4AdditionalWithholdingCents"
    ),
    exempt: requireBoolean(w4.exempt, "snapshot.w4.exempt"),
    exemptCertificationValidForPaymentDate: requireBoolean(
      w4.exemptCertificationValidForPaymentDate,
      "snapshot.w4.exemptCertificationValidForPaymentDate"
    ),
  };
}

function validateWorkerTaxProfile(snapshot, employeeId) {
  const profile = requireObject(
    requireOwn(snapshot, "workerTaxProfile", "snapshot"),
    "snapshot.workerTaxProfile"
  );
  if (profile.employeeId !== employeeId || profile.status !== "verified") {
    fail(
      ERROR_CODES.NRA_CLASSIFICATION_INVALID,
      "Worker tax profile is not verified for the requested employee"
    );
  }
  requireDigest(profile.evidenceDigest, "snapshot.workerTaxProfile.evidenceDigest");
  if (profile.nonresidentAlienTreatment === "notNonresidentAlien") return false;
  if (profile.nonresidentAlienTreatment === "adjustmentRequired") return true;
  if (
    profile.nonresidentAlienTreatment === "indiaStudentOrBusinessApprentice" ||
    profile.nonresidentAlienTreatment === "treatyExempt"
  ) {
    fail(
      ERROR_CODES.NRA_EXCEPTION_UNSUPPORTED,
      "This nonresident-alien exception requires its own certified rule family"
    );
  }
  fail(
    ERROR_CODES.NRA_CLASSIFICATION_INVALID,
    "Worker tax profile has an unsupported nonresident-alien treatment"
  );
}

function validatePriorLedger(snapshot, request, paymentDate, currentLedgerSequence) {
  const ledger = requireObject(
    requireOwn(snapshot, "priorYtdLedger", "snapshot"),
    "snapshot.priorYtdLedger"
  );
  if (ledger.status !== "posted") {
    fail(ERROR_CODES.LEDGER_NOT_AUTHORITATIVE, "Prior YTD ledger is not posted");
  }
  if (ledger.taxYear !== 2026) {
    fail(ERROR_CODES.TAX_YEAR_UNSUPPORTED, "Prior YTD ledger is not tax year 2026");
  }
  if (ledger.employeeId !== request.employeeId || ledger.tenantId !== request.tenantId) {
    fail(ERROR_CODES.LEDGER_NOT_AUTHORITATIVE, "Prior YTD ledger ownership mismatch");
  }
  if (ledger.ficaAggregationScope !== FICA_SCOPE) {
    fail(
      ERROR_CODES.LEDGER_NOT_AUTHORITATIVE,
      "FICA YTD requires a complete current-employer ledger with no unsupported predecessor or common-paymaster case"
    );
  }
  if (ledger.supplementalAggregationScope !== SUPPLEMENTAL_SCOPE) {
    fail(
      ERROR_CODES.LEDGER_NOT_AUTHORITATIVE,
      "Supplemental withholding requires complete common-control-group YTD wages"
    );
  }
  requireDigest(ledger.revisionDigest, "snapshot.priorYtdLedger.revisionDigest");
  const throughDate = parseDate(ledger.throughDate, "snapshot.priorYtdLedger.throughDate");
  const throughLedgerSequence = requireSequence(
    ledger.throughLedgerSequence,
    "snapshot.priorYtdLedger.throughLedgerSequence",
    { allowZero: true }
  );
  if (throughDate > paymentDate || throughLedgerSequence >= currentLedgerSequence) {
    fail(
      ERROR_CODES.LEDGER_NOT_AUTHORITATIVE,
      "Prior YTD ledger cutoff must precede the current payment sequence"
    );
  }

  const employerFicaEntries = ledger.employerFicaEntries;
  const supplementalEntries = ledger.commonControlSupplementalEntries;
  if (!Array.isArray(employerFicaEntries) || !Array.isArray(supplementalEntries)) {
    fail(
      ERROR_CODES.LEDGER_NOT_AUTHORITATIVE,
      "Prior YTD ledger must provide explicit FICA and supplemental entry arrays"
    );
  }

  const seenFica = new Set();
  const normalizedFicaEntries = [];
  for (const [index, entryValue] of employerFicaEntries.entries()) {
    const entry = requireObject(entryValue, `employerFicaEntries[${index}]`);
    const id = requireIdentifier(
      entry.id,
      `employerFicaEntries[${index}].id`,
      ERROR_CODES.LEDGER_ENTRY_INVALID
    );
    if (seenFica.has(id) || id === request.wagePaymentId) {
      fail(ERROR_CODES.LEDGER_ENTRY_INVALID, "FICA ledger contains a duplicate or current payment entry");
    }
    seenFica.add(id);
    const recordDigest = requireDigest(
      entry.recordDigest,
      `employerFicaEntries[${index}].recordDigest`
    );
    if (
      entry.status !== "posted" ||
      entry.tenantId !== request.tenantId ||
      entry.employerId !== request.employerId ||
      entry.employeeId !== request.employeeId
    ) {
      fail(ERROR_CODES.LEDGER_ENTRY_INVALID, "FICA ledger entry is not a posted owned record");
    }
    const entrySequence = requireSequence(
      entry.ledgerSequence,
      `employerFicaEntries[${index}].ledgerSequence`
    );
    const entryPaymentDate = parseDate(
      entry.paymentDate,
      `employerFicaEntries[${index}].paymentDate`
    );
    if (
      entryPaymentDate > paymentDate ||
      entryPaymentDate > throughDate ||
      entrySequence >= currentLedgerSequence ||
      entrySequence > throughLedgerSequence
    ) {
      fail(ERROR_CODES.LEDGER_ENTRY_INVALID, "FICA ledger entry is not prior to the current payment");
    }
    requireCents(entry.socialSecurityWagesCents, "socialSecurityWagesCents");
    requireCents(entry.medicareWagesCents, "medicareWagesCents");
    normalizedFicaEntries.push({
      id,
      recordDigest,
      paymentDate: entryPaymentDate,
      ledgerSequence: entrySequence,
      socialSecurityWagesCents: entry.socialSecurityWagesCents,
      medicareWagesCents: entry.medicareWagesCents,
    });
  }

  const seenSupplemental = new Set();
  const normalizedSupplementalEntries = [];
  for (const [index, entryValue] of supplementalEntries.entries()) {
    const entry = requireObject(entryValue, `commonControlSupplementalEntries[${index}]`);
    const id = requireIdentifier(
      entry.id,
      `commonControlSupplementalEntries[${index}].id`,
      ERROR_CODES.LEDGER_ENTRY_INVALID
    );
    if (seenSupplemental.has(id) || id === request.wagePaymentId) {
      fail(
        ERROR_CODES.LEDGER_ENTRY_INVALID,
        "Supplemental ledger contains a duplicate or current payment entry"
      );
    }
    seenSupplemental.add(id);
    const recordDigest = requireDigest(
      entry.recordDigest,
      `commonControlSupplementalEntries[${index}].recordDigest`
    );
    if (
      entry.status !== "posted" ||
      entry.tenantId !== request.tenantId ||
      entry.employeeId !== request.employeeId
    ) {
      fail(
        ERROR_CODES.LEDGER_ENTRY_INVALID,
        "Supplemental ledger entry is not a posted owned common-control record"
      );
    }
    requireIdentifier(
      entry.employerId,
      `commonControlSupplementalEntries[${index}].employerId`,
      ERROR_CODES.LEDGER_ENTRY_INVALID
    );
    const entrySequence = requireSequence(
      entry.ledgerSequence,
      `commonControlSupplementalEntries[${index}].ledgerSequence`
    );
    const entryPaymentDate = parseDate(
      entry.paymentDate,
      `commonControlSupplementalEntries[${index}].paymentDate`
    );
    if (
      entryPaymentDate > paymentDate ||
      entryPaymentDate > throughDate ||
      entrySequence >= currentLedgerSequence ||
      entrySequence > throughLedgerSequence
    ) {
      fail(
        ERROR_CODES.LEDGER_ENTRY_INVALID,
        "Supplemental ledger entry is not prior to the current payment"
      );
    }
    requireCents(
      entry.supplementalFederalIncomeTaxWagesCents,
      "supplementalFederalIncomeTaxWagesCents"
    );
    normalizedSupplementalEntries.push({
      id,
      recordDigest,
      employerId: entry.employerId,
      paymentDate: entryPaymentDate,
      ledgerSequence: entrySequence,
      supplementalFederalIncomeTaxWagesCents:
        entry.supplementalFederalIncomeTaxWagesCents,
    });
  }

  const totals = {
    priorYtdSocialSecurityWagesCents: sumCents(
      employerFicaEntries,
      "socialSecurityWagesCents"
    ),
    priorYtdMedicareWagesCents: sumCents(
      employerFicaEntries,
      "medicareWagesCents"
    ),
    priorYtdSupplementalWagesCents: sumCents(
      supplementalEntries,
      "supplementalFederalIncomeTaxWagesCents"
    ),
  };
  return {
    ...totals,
    normalizedLedgerSnapshotDigest: sha256Canonical({
      taxYear: ledger.taxYear,
      throughDate,
      throughLedgerSequence,
      ficaAggregationScope: ledger.ficaAggregationScope,
      supplementalAggregationScope: ledger.supplementalAggregationScope,
      revisionDigest: ledger.revisionDigest,
      employerFicaEntries: normalizedFicaEntries,
      commonControlSupplementalEntries: normalizedSupplementalEntries,
      totals,
    }),
  };
}

function validateWagePayment(snapshot, request, paymentDate) {
  const payment = requireObject(
    requireOwn(snapshot, "wagePayment", "snapshot"),
    "snapshot.wagePayment"
  );
  if (
    payment.id !== request.wagePaymentId ||
    payment.employeeId !== request.employeeId ||
    payment.payRunId !== request.payRunId
  ) {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, "Wage payment ownership mismatch");
  }
  if (payment.status !== "locked") {
    fail(ERROR_CODES.WAGE_PAYMENT_NOT_LOCKED, "Wage payment must be locked before calculation");
  }
  if (parseDate(payment.paymentDate, "snapshot.wagePayment.paymentDate") !== paymentDate) {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, "Wage payment date does not match the pay run");
  }
  if (payment.classificationStatus !== "approved") {
    fail(
      ERROR_CODES.WAGE_CLASSIFICATION_UNAPPROVED,
      "Wage taxability classification is not approved"
    );
  }
  if (payment.classificationFamily !== "regularAndSupplementalCashWagesOnly") {
    fail(
      ERROR_CODES.WAGE_CLASSIFICATION_UNSUPPORTED,
      "This candidate supports only approved regular and supplemental cash-wage classifications"
    );
  }
  requireDigest(payment.recordDigest, "snapshot.wagePayment.recordDigest");
  requireDigest(payment.classificationRuleDigest, "snapshot.wagePayment.classificationRuleDigest");
  const values = {
    grossWagesCents: requireCents(payment.grossWagesCents, "grossWagesCents"),
    regularFederalIncomeTaxWagesCents: requireCents(
      payment.regularFederalIncomeTaxWagesCents,
      "regularFederalIncomeTaxWagesCents"
    ),
    supplementalFederalIncomeTaxWagesCents: requireCents(
      payment.supplementalFederalIncomeTaxWagesCents,
      "supplementalFederalIncomeTaxWagesCents"
    ),
    socialSecurityWagesCents: requireCents(
      payment.socialSecurityWagesCents,
      "socialSecurityWagesCents"
    ),
    medicareWagesCents: requireCents(
      payment.medicareWagesCents,
      "medicareWagesCents"
    ),
    payFrequency: requireOwn(payment, "payFrequency", "snapshot.wagePayment"),
    ledgerSequence: requireSequence(
      payment.ledgerSequence,
      "snapshot.wagePayment.ledgerSequence"
    ),
    classificationFamily: payment.classificationFamily,
  };
  if (values.payFrequency === "daily") {
    if (payment.dailyPayrollPeriodDays !== 1) {
      fail(
        ERROR_CODES.DAILY_PERIOD_UNSUPPORTED,
        "The candidate server contract supports only an explicit one-day daily payroll period"
      );
    }
    values.dailyPayrollPeriodDays = 1;
  } else if (payment.dailyPayrollPeriodDays !== undefined) {
    fail(
      ERROR_CODES.INVALID_SERVER_SNAPSHOT,
      "dailyPayrollPeriodDays is valid only for daily payroll"
    );
  }
  if (
    BigInt(values.regularFederalIncomeTaxWagesCents) +
      BigInt(values.supplementalFederalIncomeTaxWagesCents) !==
      BigInt(values.grossWagesCents) ||
    values.socialSecurityWagesCents !== values.grossWagesCents ||
    values.medicareWagesCents !== values.grossWagesCents
  ) {
    fail(
      ERROR_CODES.WAGE_CLASSIFICATION_UNSUPPORTED,
      "The cash-wage candidate requires exact federal, Social Security, and Medicare taxable-base reconciliation"
    );
  }

  const treatment = requireObject(
    payment.supplementalTreatment,
    "snapshot.wagePayment.supplementalTreatment"
  );
  if (values.supplementalFederalIncomeTaxWagesCents === 0) {
    rejectUnknownKeys(treatment, ["kind"], "snapshot.wagePayment.supplementalTreatment");
    if (treatment.kind !== "none") {
      fail(
        ERROR_CODES.INVALID_SERVER_SNAPSHOT,
        "Zero supplemental wages require an explicit none treatment"
      );
    }
  } else {
    rejectUnknownKeys(
      treatment,
      ["approvalStatus", "determinationDigest", "flatRateEligible", "kind"],
      "snapshot.wagePayment.supplementalTreatment"
    );
    const determinationDigest = requireDigest(
      treatment.determinationDigest,
      "snapshot.wagePayment.supplementalTreatment.determinationDigest"
    );
    const optionalFlatApproved =
      treatment.kind === "optionalFlatRate" &&
      treatment.approvalStatus === "approved" &&
      treatment.flatRateEligible === true;
    const mandatoryExcessApproved =
      treatment.kind === "mandatoryExcessRate" &&
      treatment.approvalStatus === "approved" &&
      treatment.flatRateEligible === false;
    if (!optionalFlatApproved && !mandatoryExcessApproved) {
      fail(
        ERROR_CODES.SUPPLEMENTAL_FLAT_RATE_INELIGIBLE,
        "Supplemental wages require an approved server determination for the selected source-backed method"
      );
    }
    return {
      ...values,
      supplementalTreatment: {
        kind: treatment.kind,
        approvalStatus: treatment.approvalStatus,
        flatRateEligible: treatment.flatRateEligible,
        determinationDigest,
      },
    };
  }
  return { ...values, supplementalTreatment: { kind: "none" } };
}

function existingReceiptOrFail(existing, expected) {
  requireObject(existing, "existingReceipt");
  if (
    existing.idempotencyKey !== expected.idempotencyKey ||
    existing.snapshotDigest !== expected.snapshotDigest ||
    existing.calculationInputDigest !== expected.calculationInputDigest ||
    existing.resultDigest !== expected.resultDigest ||
    existing.rulePack?.digest !== expected.rulePackDigest ||
    sha256Canonical(existing.result) !== existing.resultDigest
  ) {
    fail(
      ERROR_CODES.IDEMPOTENCY_CONFLICT,
      "An existing receipt conflicts with this authoritative calculation",
      { status: 409 }
    );
  }
  const { receiptDigest, ...receiptBody } = existing;
  if (
    typeof receiptDigest !== "string" ||
    sha256Canonical(receiptBody) !== receiptDigest
  ) {
    fail(
      ERROR_CODES.IDEMPOTENCY_CONFLICT,
      "The persisted calculation receipt failed its integrity check",
      { status: 409 }
    );
  }
  return deepFreeze(existing);
}

function createAuthoritativeFederalPayrollService({ repository, clock }) {
  if (
    !repository ||
    typeof repository.loadFederalPayrollSnapshot !== "function" ||
    typeof repository.findCalculationReceipt !== "function" ||
    typeof repository.saveCalculationReceipt !== "function"
  ) {
    fail(
      ERROR_CODES.REPOSITORY_FAILURE,
      "A complete authoritative payroll repository is required",
      { status: 500 }
    );
  }
  if (typeof clock !== "function") {
    fail(ERROR_CODES.INVALID_REQUEST, "An explicit server clock is required", {
      status: 500,
    });
  }

  return Object.freeze({
    async calculate(requestValue) {
      const request = validateRequest(requestValue);
      let snapshot;
      try {
        snapshot = await repository.loadFederalPayrollSnapshot(request);
      } catch (error) {
        if (error instanceof PayrollTaxError) throw error;
        fail(ERROR_CODES.REPOSITORY_FAILURE, "Unable to load the authoritative payroll snapshot", {
          status: 503,
          cause: error,
        });
      }
      requireObject(snapshot, "snapshot");
      validateIdentity(snapshot, request);
      if (snapshot.taxYear !== 2026) {
        fail(ERROR_CODES.TAX_YEAR_UNSUPPORTED, "Server snapshot is not tax year 2026");
      }

      const payRun = requireObject(requireOwn(snapshot, "payRun", "snapshot"), "snapshot.payRun");
      if (
        payRun.id !== request.payRunId ||
        payRun.tenantId !== request.tenantId ||
        payRun.employerId !== request.employerId
      ) {
        fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, "Pay run ownership mismatch");
      }
      if (payRun.status !== "locked") {
        fail(ERROR_CODES.PAY_RUN_NOT_LOCKED, "Pay run must be locked before calculation");
      }
      if (payRun.approvalStatus !== "approved") {
        fail(ERROR_CODES.PAY_RUN_NOT_LOCKED, "Pay run must be approved before calculation");
      }
      requireDigest(payRun.recordDigest, "snapshot.payRun.recordDigest");
      const paymentDate = parseDate(payRun.paymentDate, "snapshot.payRun.paymentDate");
      const w4 = validateW4(snapshot, paymentDate, request.employeeId);
      const nonresidentAlienAdjustment = validateWorkerTaxProfile(
        snapshot,
        request.employeeId
      );
      const payment = validateWagePayment(snapshot, request, paymentDate);
      const ytd = validatePriorLedger(
        snapshot,
        request,
        paymentDate,
        payment.ledgerSequence
      );

      const regularFit =
        payment.regularFederalIncomeTaxWagesCents === 0
          ? { employeeFederalIncomeTaxWithheldCents: 0 }
          : calculateFederalIncomeTaxWithholding({
              taxableWagesCents:
                payment.regularFederalIncomeTaxWagesCents,
              payFrequency: payment.payFrequency,
              paymentDate,
              nonresidentAlienAdjustment,
              w4,
              ...(payment.payFrequency === "daily"
                ? { dailyPayrollPeriodDays: payment.dailyPayrollPeriodDays }
                : {}),
            });
      let supplementalFederalIncomeTaxWithheldCents = 0;
      if (payment.supplementalFederalIncomeTaxWagesCents > 0) {
        supplementalFederalIncomeTaxWithheldCents =
          calculateSupplementalFederalWithholding({
            currentSupplementalWagesCents:
              payment.supplementalFederalIncomeTaxWagesCents,
            priorYtdSupplementalWagesCents:
              ytd.priorYtdSupplementalWagesCents,
            method: payment.supplementalTreatment.kind,
            flatRateEligible: payment.supplementalTreatment.flatRateEligible,
          }).employeeFederalIncomeTaxWithheldCents;
      }
      const fica = calculateFica({
        currentSocialSecurityWagesCents: payment.socialSecurityWagesCents,
        priorYtdSocialSecurityWagesCents:
          ytd.priorYtdSocialSecurityWagesCents,
        currentMedicareWagesCents: payment.medicareWagesCents,
        priorYtdMedicareWagesCents: ytd.priorYtdMedicareWagesCents,
      });
      const result = Object.freeze({
        regularFederalIncomeTaxWithheldCents:
          regularFit.employeeFederalIncomeTaxWithheldCents,
        supplementalFederalIncomeTaxWithheldCents,
        employeeFederalIncomeTaxWithheldCents:
          addCents(
            [
              regularFit.employeeFederalIncomeTaxWithheldCents,
              supplementalFederalIncomeTaxWithheldCents,
            ],
            "employeeFederalIncomeTaxWithheldCents"
          ),
        ...fica,
      });

      const rulePack = getRulePackDescriptor();
      const calculationInput = {
        paymentDate,
        ledgerSequence: payment.ledgerSequence,
        payFrequency: payment.payFrequency,
        grossWagesCents: payment.grossWagesCents,
        classificationFamily: payment.classificationFamily,
        regularFederalIncomeTaxWagesCents:
          payment.regularFederalIncomeTaxWagesCents,
        supplementalFederalIncomeTaxWagesCents:
          payment.supplementalFederalIncomeTaxWagesCents,
        socialSecurityWagesCents: payment.socialSecurityWagesCents,
        medicareWagesCents: payment.medicareWagesCents,
        ytd,
        w4,
        nonresidentAlienAdjustment,
        supplementalTreatment: payment.supplementalTreatment,
      };
      const subject = {
        tenantId: request.tenantId,
        employerId: request.employerId,
        employeeId: request.employeeId,
        payRunId: request.payRunId,
        wagePaymentId: request.wagePaymentId,
      };
      const snapshotDigest = sha256Canonical({
        subject,
        taxYear: snapshot.taxYear,
        calculationInput,
        evidence: {
          payRunRecordDigest: snapshot.payRun.recordDigest,
          wagePaymentRecordDigest: snapshot.wagePayment.recordDigest,
          w4SelectionDigest: snapshot.w4Selection.selectionDigest,
          w4RecordDigest: snapshot.w4.recordDigest,
          workerTaxProfileDigest: snapshot.workerTaxProfile.evidenceDigest,
          wageClassificationDigest:
            snapshot.wagePayment.classificationRuleDigest,
          ytdLedgerRevisionDigest: snapshot.priorYtdLedger.revisionDigest,
          normalizedYtdLedgerSnapshotDigest:
            ytd.normalizedLedgerSnapshotDigest,
        },
      });
      const calculationInputDigest = sha256Canonical(calculationInput);
      const resultDigest = sha256Canonical(result);
      const idempotencyKey = sha256Canonical({
        kind: "us-federal-payroll-calculation-2026",
        subject,
        snapshotDigest,
        rulePackDigest: rulePack.digest,
      });

      let existing;
      try {
        existing = await repository.findCalculationReceipt({
          tenantId: request.tenantId,
          idempotencyKey,
        });
      } catch (error) {
        fail(ERROR_CODES.REPOSITORY_FAILURE, "Unable to read the calculation receipt", {
          status: 503,
          cause: error,
        });
      }
      if (existing) {
        return existingReceiptOrFail(existing, {
          idempotencyKey,
          snapshotDigest,
          calculationInputDigest,
          resultDigest,
          rulePackDigest: rulePack.digest,
        });
      }

      const now = clock();
      if (!(now instanceof Date) || Number.isNaN(now.valueOf())) {
        fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, "Server clock returned an invalid date", {
          status: 500,
        });
      }
      const receiptWithoutDigest = {
        schemaVersion: "1.0.0",
        kind: "us-federal-payroll-calculation-2026",
        taxYear: 2026,
        jurisdiction: "US-FED",
        subject,
        actorId: request.actorId,
        recordedAt: now.toISOString(),
        idempotencyKey,
        snapshotDigest,
        calculationInputDigest,
        resultDigest,
        evidence: {
          w4RecordDigest: snapshot.w4.recordDigest,
          w4SelectionDigest: snapshot.w4Selection.selectionDigest,
          workerTaxProfileDigest: snapshot.workerTaxProfile.evidenceDigest,
          payRunRecordDigest: snapshot.payRun.recordDigest,
          wagePaymentRecordDigest: snapshot.wagePayment.recordDigest,
          wageClassificationDigest:
            snapshot.wagePayment.classificationRuleDigest,
          authorizationDecisionDigest: snapshot.authorization.decisionDigest,
          ytdLedgerRevisionDigest: snapshot.priorYtdLedger.revisionDigest,
          normalizedYtdLedgerSnapshotDigest:
            ytd.normalizedLedgerSnapshotDigest,
        },
        rulePack,
        result,
      };
      const receipt = deepFreeze({
        ...receiptWithoutDigest,
        receiptDigest: sha256Canonical(receiptWithoutDigest),
      });
      try {
        await repository.saveCalculationReceipt(receipt);
      } catch (error) {
        if (error instanceof PayrollTaxError) throw error;
        fail(ERROR_CODES.REPOSITORY_FAILURE, "Unable to persist the calculation receipt", {
          status: 503,
          cause: error,
        });
      }
      return receipt;
    },
  });
}

module.exports = {
  FICA_SCOPE,
  REQUEST_KEYS,
  SUPPLEMENTAL_SCOPE,
  createAuthoritativeFederalPayrollService,
};
