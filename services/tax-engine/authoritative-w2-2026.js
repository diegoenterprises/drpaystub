"use strict";

const { deepFreeze, isPlainObject, sha256Canonical } = require("./canonical");
const { ERROR_CODES, PayrollTaxError, fail } = require("./errors");
const { aggregateW2, getRulePackDescriptor } = require("./us-federal-2026");

const REQUEST_KEYS = Object.freeze([
  "actorId",
  "employeeId",
  "employerId",
  "taxYear",
  "tenantId",
]);
const LEDGER_MONEY_FIELDS = Object.freeze([
  "federalIncomeTaxWagesCents",
  "federalIncomeTaxWithheldCents",
  "medicareTaxWithheldCents",
  "medicareWagesTipsCents",
  "socialSecurityTaxWithheldCents",
  "socialSecurityTipsCents",
  "socialSecurityWagesCents",
]);

function requireObject(value, name) {
  if (!isPlainObject(value)) {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, `${name} must be an object`);
  }
  return value;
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

function requireDigest(value, name) {
  if (typeof value !== "string" || !/^sha256:[a-f0-9]{64}$/.test(value)) {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, `${name} must be a SHA-256 digest`);
  }
  return value;
}

function requireCents(value, name) {
  if (!Number.isSafeInteger(value) || value < 0 || Object.is(value, -0)) {
    fail(
      ERROR_CODES.LEDGER_ENTRY_INVALID,
      `${name} must be a nonnegative safe integer number of cents`
    );
  }
  return value;
}

function parsePaymentDate(value, name) {
  if (typeof value !== "string" || !/^2026-\d{2}-\d{2}$/.test(value)) {
    fail(ERROR_CODES.LEDGER_ENTRY_INVALID, `${name} must be a 2026 payment date`);
  }
  const parsed = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== value) {
    fail(ERROR_CODES.LEDGER_ENTRY_INVALID, `${name} must be a real calendar date`);
  }
  return value;
}

function validateRequest(value) {
  if (!isPlainObject(value)) {
    fail(ERROR_CODES.INVALID_REQUEST, "W-2 request must be an object of identifiers");
  }
  const unknown = Object.keys(value).filter((key) => !REQUEST_KEYS.includes(key));
  if (unknown.length > 0) {
    fail(
      ERROR_CODES.INVALID_REQUEST,
      `W-2 request accepts identifiers only; unsupported field${unknown.length === 1 ? "" : "s"}: ${unknown.sort().join(", ")}`
    );
  }
  if (value.taxYear !== 2026) {
    fail(ERROR_CODES.TAX_YEAR_UNSUPPORTED, "Only tax year 2026 is supported");
  }
  return {
    tenantId: requireIdentifier(value.tenantId, "tenantId"),
    employerId: requireIdentifier(value.employerId, "employerId"),
    employeeId: requireIdentifier(value.employeeId, "employeeId"),
    actorId: requireIdentifier(value.actorId, "actorId"),
    taxYear: 2026,
  };
}

function existingReceiptOrFail(existing, expected) {
  requireObject(existing, "existingReceipt");
  if (
    existing.idempotencyKey !== expected.idempotencyKey ||
    existing.ledgerSnapshotDigest !== expected.ledgerSnapshotDigest ||
    existing.boxesDigest !== expected.boxesDigest ||
    existing.rulePack?.digest !== expected.rulePackDigest ||
    sha256Canonical(existing.boxes) !== existing.boxesDigest
  ) {
    fail(
      ERROR_CODES.IDEMPOTENCY_CONFLICT,
      "An existing W-2 receipt conflicts with this closed ledger",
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
      "The persisted W-2 receipt failed its integrity check",
      { status: 409 }
    );
  }
  return deepFreeze(existing);
}

function createAuthoritativeW2Service({ repository, clock }) {
  if (
    !repository ||
    typeof repository.loadClosedW2LedgerSnapshot !== "function" ||
    typeof repository.findW2AggregationReceipt !== "function" ||
    typeof repository.saveW2AggregationReceipt !== "function"
  ) {
    fail(ERROR_CODES.REPOSITORY_FAILURE, "A complete authoritative W-2 repository is required", {
      status: 500,
    });
  }
  if (typeof clock !== "function") {
    fail(ERROR_CODES.INVALID_REQUEST, "An explicit server clock is required", {
      status: 500,
    });
  }

  return Object.freeze({
    async aggregate(requestValue) {
      const request = validateRequest(requestValue);
      let snapshot;
      try {
        snapshot = await repository.loadClosedW2LedgerSnapshot(request);
      } catch (error) {
        if (error instanceof PayrollTaxError) throw error;
        fail(ERROR_CODES.REPOSITORY_FAILURE, "Unable to load the closed W-2 ledger", {
          status: 503,
          cause: error,
        });
      }
      requireObject(snapshot, "snapshot");
      for (const field of ["tenantId", "employerId", "employeeId"]) {
        if (snapshot[field] !== request[field]) {
          fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, `W-2 snapshot ${field} mismatch`);
        }
      }
      const authorization = requireObject(snapshot.authorization, "snapshot.authorization");
      if (
        authorization.status !== "allowed" ||
        authorization.actorId !== request.actorId ||
        authorization.tenantId !== request.tenantId ||
        authorization.permission !== "payroll.w2.aggregate"
      ) {
        fail(ERROR_CODES.ACCESS_DENIED, "Actor is not authorized for this tenant W-2 ledger", {
          status: 403,
        });
      }
      requireDigest(authorization.decisionDigest, "snapshot.authorization.decisionDigest");
      if (snapshot.taxYear !== 2026) {
        fail(ERROR_CODES.TAX_YEAR_UNSUPPORTED, "W-2 snapshot is not tax year 2026");
      }
      if (snapshot.ledgerStatus !== "closed") {
        fail(ERROR_CODES.W2_YEAR_NOT_CLOSED, "W-2 aggregation requires a closed tax-year ledger");
      }
      if (snapshot.reconciliationStatus !== "approved") {
        fail(
          ERROR_CODES.W2_RECONCILIATION_INCOMPLETE,
          "W-2 aggregation requires approved payroll-ledger reconciliation"
        );
      }
      if (snapshot.identityStatus !== "verified") {
        fail(
          ERROR_CODES.W2_RECONCILIATION_INCOMPLETE,
          "W-2 aggregation requires verified employer and employee identities"
        );
      }
      requireDigest(snapshot.ledgerRevisionDigest, "snapshot.ledgerRevisionDigest");
      requireDigest(snapshot.reconciliationDigest, "snapshot.reconciliationDigest");
      requireDigest(snapshot.identityDigest, "snapshot.identityDigest");
      if (!Array.isArray(snapshot.entries) || snapshot.entries.length === 0) {
        fail(ERROR_CODES.LEDGER_NOT_AUTHORITATIVE, "Closed W-2 ledger has no posted entries");
      }

      const seenIds = new Set();
      const evidenceEntries = [];
      const normalizedEntries = snapshot.entries.map((entryValue, index) => {
        const entry = requireObject(entryValue, `snapshot.entries[${index}]`);
        const id = requireIdentifier(
          entry.id,
          `snapshot.entries[${index}].id`,
          ERROR_CODES.LEDGER_ENTRY_INVALID
        );
        if (seenIds.has(id)) {
          fail(ERROR_CODES.LEDGER_ENTRY_INVALID, "Closed W-2 ledger contains a duplicate entry");
        }
        seenIds.add(id);
        const recordDigest = requireDigest(
          entry.recordDigest,
          `snapshot.entries[${index}].recordDigest`
        );
        if (
          entry.status !== "posted" ||
          entry.tenantId !== request.tenantId ||
          entry.employerId !== request.employerId ||
          entry.employeeId !== request.employeeId ||
          entry.taxYear !== 2026
        ) {
          fail(
            ERROR_CODES.LEDGER_ENTRY_INVALID,
            "W-2 ledger entry is not a posted, owned tax-year record"
          );
        }
        const paymentDate = parsePaymentDate(
          entry.paymentDate,
          `snapshot.entries[${index}].paymentDate`
        );
        const money = Object.fromEntries(
          LEDGER_MONEY_FIELDS.map((field) => [
            field,
            requireCents(entry[field], `snapshot.entries[${index}].${field}`),
          ])
        );
        evidenceEntries.push({ id, recordDigest, paymentDate, money });
        return money;
      });

      // This is a ledger sum, not an annual-liability recomputation. The pure
      // aggregator validates caps but never changes posted cents.
      const boxes = Object.freeze(aggregateW2({ ledgerEntries: normalizedEntries }));
      const rulePack = getRulePackDescriptor();
      const subject = {
        tenantId: request.tenantId,
        employerId: request.employerId,
        employeeId: request.employeeId,
        taxYear: 2026,
      };
      const ledgerSnapshotDigest = sha256Canonical({
        subject,
        ledgerStatus: snapshot.ledgerStatus,
        reconciliationStatus: snapshot.reconciliationStatus,
        identityStatus: snapshot.identityStatus,
        ledgerRevisionDigest: snapshot.ledgerRevisionDigest,
        reconciliationDigest: snapshot.reconciliationDigest,
        identityDigest: snapshot.identityDigest,
        entries: evidenceEntries,
      });
      const boxesDigest = sha256Canonical(boxes);
      const idempotencyKey = sha256Canonical({
        kind: "us-federal-w2-ledger-aggregation-2026",
        subject,
        ledgerSnapshotDigest,
        rulePackDigest: rulePack.digest,
      });

      let existing;
      try {
        existing = await repository.findW2AggregationReceipt({
          tenantId: request.tenantId,
          idempotencyKey,
        });
      } catch (error) {
        fail(ERROR_CODES.REPOSITORY_FAILURE, "Unable to read the W-2 aggregation receipt", {
          status: 503,
          cause: error,
        });
      }
      if (existing) {
        return existingReceiptOrFail(existing, {
          idempotencyKey,
          ledgerSnapshotDigest,
          boxesDigest,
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
        kind: "us-federal-w2-ledger-aggregation-2026",
        subject,
        actorId: request.actorId,
        recordedAt: now.toISOString(),
        idempotencyKey,
        ledgerSnapshotDigest,
        boxesDigest,
        evidence: {
          ledgerRevisionDigest: snapshot.ledgerRevisionDigest,
          reconciliationDigest: snapshot.reconciliationDigest,
          identityDigest: snapshot.identityDigest,
          authorizationDecisionDigest: authorization.decisionDigest,
        },
        rulePack,
        boxes,
      };
      const receipt = deepFreeze({
        ...receiptWithoutDigest,
        receiptDigest: sha256Canonical(receiptWithoutDigest),
      });
      try {
        await repository.saveW2AggregationReceipt(receipt);
      } catch (error) {
        if (error instanceof PayrollTaxError) throw error;
        fail(ERROR_CODES.REPOSITORY_FAILURE, "Unable to persist the W-2 aggregation receipt", {
          status: 503,
          cause: error,
        });
      }
      return receipt;
    },
  });
}

module.exports = {
  LEDGER_MONEY_FIELDS,
  REQUEST_KEYS,
  createAuthoritativeW2Service,
};
