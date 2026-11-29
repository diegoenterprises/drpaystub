"use strict";

const { isPlainObject, sha256Canonical } = require("./canonical");
const { ERROR_CODES, fail } = require("./errors");

const FIT_INPUT_KEYS = Object.freeze([
  "dailyPayrollPeriodDays",
  "nonresidentAlienAdjustment",
  "payFrequency",
  "paymentDate",
  "taxableWagesCents",
  "w4",
]);
const W4_KEYS = Object.freeze([
  "exempt",
  "exemptCertificationValidForPaymentDate",
  "filingStatus",
  "step2Checked",
  "step3CreditsCents",
  "step4AdditionalWithholdingCents",
  "step4DeductionsCents",
  "step4OtherIncomeCents",
  "version",
]);
const FICA_INPUT_KEYS = Object.freeze([
  "currentMedicareWagesCents",
  "currentSocialSecurityWagesCents",
  "priorYtdMedicareWagesCents",
  "priorYtdSocialSecurityWagesCents",
]);
const SUPPLEMENTAL_INPUT_KEYS = Object.freeze([
  "currentSupplementalWagesCents",
  "flatRateEligible",
  "method",
  "priorYtdSupplementalWagesCents",
]);
const W2_FIELDS = Object.freeze([
  "federalIncomeTaxWagesCents",
  "federalIncomeTaxWithheldCents",
  "medicareTaxWithheldCents",
  "medicareWagesTipsCents",
  "socialSecurityTaxWithheldCents",
  "socialSecurityTipsCents",
  "socialSecurityWagesCents",
]);

function requirePlainObject(value, name, code = ERROR_CODES.INVALID_REQUEST) {
  if (!isPlainObject(value)) fail(code, `${name} must be an object`);
  return value;
}

function rejectUnknownKeys(value, allowedKeys, name) {
  const allowed = new Set(allowedKeys);
  const unknown = Object.keys(value).filter((key) => !allowed.has(key));
  if (unknown.length > 0) {
    fail(
      ERROR_CODES.INVALID_REQUEST,
      `${name} contains unsupported field${unknown.length === 1 ? "" : "s"}: ${unknown.sort().join(", ")}`
    );
  }
}

function requireOwn(value, key, name, code = ERROR_CODES.INVALID_REQUEST) {
  if (!Object.prototype.hasOwnProperty.call(value, key)) {
    fail(code, `${name}.${key} is required`);
  }
  return value[key];
}

function requireBoolean(value, name) {
  if (value !== true && value !== false) {
    fail(ERROR_CODES.BOOLEAN_INVALID, `${name} must be an explicit boolean`);
  }
  return value;
}

function requireCents(value, name) {
  if (!Number.isSafeInteger(value) || value < 0 || Object.is(value, -0)) {
    fail(
      ERROR_CODES.MONEY_INVALID,
      `${name} must be a nonnegative safe integer number of cents`
    );
  }
  return value;
}

function safeNumber(value, code = ERROR_CODES.LEDGER_TOTAL_UNSAFE) {
  if (value > BigInt(Number.MAX_SAFE_INTEGER) || value < 0n) {
    fail(code, "Calculated cents exceed the exact integer range");
  }
  return Number(value);
}

function roundRatioHalfUp(numerator, denominator) {
  const n = typeof numerator === "bigint" ? numerator : BigInt(numerator);
  const d = typeof denominator === "bigint" ? denominator : BigInt(denominator);
  if (n < 0n || d <= 0n) {
    fail(ERROR_CODES.MONEY_INVALID, "Rounding requires a nonnegative numerator and positive denominator");
  }
  return safeNumber((2n * n + d) / (2n * d), ERROR_CODES.MONEY_INVALID);
}

function rateAmountCents(amountCents, rateBasisPoints) {
  requireCents(amountCents, "amountCents");
  if (!Number.isSafeInteger(rateBasisPoints) || rateBasisPoints < 0) {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, "Rate must be exact nonnegative basis points");
  }
  return roundRatioHalfUp(
    BigInt(amountCents) * BigInt(rateBasisPoints),
    10_000n
  );
}

/**
 * Builds the federal calculators for one rule pack (one payment year).
 * Every function fails closed when asked about a payment date outside the
 * pack's tax year, so a stub can never be computed with the wrong year's rules.
 */
function createFederalCore(RULE_PACK) {
  if (!RULE_PACK || !Number.isInteger(RULE_PACK.taxYear)) {
    fail(ERROR_CODES.INVALID_SERVER_SNAPSHOT, "A federal rule pack with a taxYear is required");
  }

  function parsePaymentDate(value, { required = false } = {}) {
    if (value === undefined && !required) return null;
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      fail(ERROR_CODES.PAYMENT_DATE_INVALID, "paymentDate must use YYYY-MM-DD");
    }
    const parsed = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(parsed.valueOf()) || parsed.toISOString().slice(0, 10) !== value) {
      fail(ERROR_CODES.PAYMENT_DATE_INVALID, "paymentDate must be a real calendar date");
    }
    if (parsed.getUTCFullYear() !== RULE_PACK.taxYear) {
      fail(
        ERROR_CODES.TAX_YEAR_UNSUPPORTED,
        `This rule pack supports payment dates in ${RULE_PACK.taxYear} only`
      );
    }
    return value;
  }

  function validateW4(input, paymentDate) {
    const w4 = requirePlainObject(input, "w4");
    rejectUnknownKeys(w4, W4_KEYS, "w4");
    const version = requireOwn(w4, "version", "w4");
    if (!RULE_PACK.w4.supportedVersions.includes(version)) {
      fail(
        ERROR_CODES.W4_VERSION_UNSUPPORTED,
        `Only an effective ${RULE_PACK.taxYear} Form W-4 is supported by this rule pack`
      );
    }
    const filingStatus = requireOwn(w4, "filingStatus", "w4");
    if (
      !Object.prototype.hasOwnProperty.call(
        RULE_PACK.w4.standardAdjustmentCents,
        filingStatus
      )
    ) {
      fail(
        ERROR_CODES.W4_FILING_STATUS_UNSUPPORTED,
        `Unsupported ${RULE_PACK.taxYear} Form W-4 filing status: ${filingStatus}`
      );
    }

    const values = {
      version,
      filingStatus,
      step2Checked: requireBoolean(
        requireOwn(w4, "step2Checked", "w4"),
        "w4.step2Checked"
      ),
      step3CreditsCents: requireCents(
        requireOwn(w4, "step3CreditsCents", "w4"),
        "w4.step3CreditsCents"
      ),
      step4OtherIncomeCents: requireCents(
        requireOwn(w4, "step4OtherIncomeCents", "w4"),
        "w4.step4OtherIncomeCents"
      ),
      step4DeductionsCents: requireCents(
        requireOwn(w4, "step4DeductionsCents", "w4"),
        "w4.step4DeductionsCents"
      ),
      step4AdditionalWithholdingCents: requireCents(
        requireOwn(w4, "step4AdditionalWithholdingCents", "w4"),
        "w4.step4AdditionalWithholdingCents"
      ),
      exempt: requireBoolean(requireOwn(w4, "exempt", "w4"), "w4.exempt"),
    };

    if (values.exempt) {
      parsePaymentDate(paymentDate, { required: true });
      if (w4.exemptCertificationValidForPaymentDate !== true) {
        fail(
          ERROR_CODES.W4_EXEMPT_CERTIFICATION_INVALID,
          "Exempt withholding requires a validated current-year certification effective on the payment date"
        );
      }
      if (
        values.step2Checked ||
        values.step3CreditsCents !== 0 ||
        values.step4OtherIncomeCents !== 0 ||
        values.step4DeductionsCents !== 0 ||
        values.step4AdditionalWithholdingCents !== 0
      ) {
        fail(
          ERROR_CODES.W4_EXEMPT_CONFLICT,
          "An exempt Form W-4 cannot include conflicting Steps 2 through 4 values"
        );
      }
    } else if (
      Object.prototype.hasOwnProperty.call(
        w4,
        "exemptCertificationValidForPaymentDate"
      )
    ) {
      requireBoolean(
        w4.exemptCertificationValidForPaymentDate,
        "w4.exemptCertificationValidForPaymentDate"
      );
    }

    return values;
  }

  function calculateFederalIncomeTaxWithholding(input) {
    requirePlainObject(input, "input");
    rejectUnknownKeys(input, FIT_INPUT_KEYS, "input");
    const taxableWagesCents = requireCents(
      requireOwn(input, "taxableWagesCents", "input"),
      "taxableWagesCents"
    );
    const payFrequency = requireOwn(input, "payFrequency", "input");
    const periodsPerYear = RULE_PACK.periodsPerYear[payFrequency];
    if (!periodsPerYear) {
      fail(
        ERROR_CODES.PAY_FREQUENCY_UNSUPPORTED,
        `Unsupported ${RULE_PACK.taxYear} pay frequency: ${payFrequency}`
      );
    }
    parsePaymentDate(input.paymentDate);
    const w4 = validateW4(requireOwn(input, "w4", "input"), input.paymentDate);
    const nonresidentAlienAdjustment = requireBoolean(
      requireOwn(input, "nonresidentAlienAdjustment", "input"),
      "nonresidentAlienAdjustment"
    );

    if (nonresidentAlienAdjustment) {
      if (w4.exempt) {
        fail(
          ERROR_CODES.NRA_CLASSIFICATION_INVALID,
          "A nonresident-alien Form W-4 cannot claim exemption from withholding"
        );
      }
      if (w4.filingStatus !== "singleOrMarriedFilingSeparately") {
        fail(
          ERROR_CODES.NRA_CLASSIFICATION_INVALID,
          "A supported nonresident-alien Form W-4 must request single withholding"
        );
      }
      if (w4.step3CreditsCents !== 0) {
        fail(
          ERROR_CODES.NRA_EXCEPTION_UNSUPPORTED,
          "Nonresident-alien Step 3 exceptions require a separately certified treaty or country rule"
        );
      }
      if (payFrequency === "daily") {
        if (input.dailyPayrollPeriodDays !== 1) {
          fail(
            ERROR_CODES.DAILY_PERIOD_UNSUPPORTED,
            "This candidate supports the nonresident-alien daily adjustment only for one-day payroll periods"
          );
        }
      } else if (input.dailyPayrollPeriodDays !== undefined) {
        fail(
          ERROR_CODES.INVALID_REQUEST,
          "dailyPayrollPeriodDays is valid only for daily payroll"
        );
      }
    } else if (input.dailyPayrollPeriodDays !== undefined) {
      if (payFrequency !== "daily" || input.dailyPayrollPeriodDays !== 1) {
        fail(
          ERROR_CODES.DAILY_PERIOD_UNSUPPORTED,
          "Only a one-day daily payroll period is supported"
        );
      }
    }

    if (w4.exempt) {
      return { employeeFederalIncomeTaxWithheldCents: 0 };
    }

    const nraAdjustmentCents = nonresidentAlienAdjustment
      ? RULE_PACK.w4.nonresidentAlienAdjustmentCents[payFrequency]
      : 0;
    const standardAdjustmentCents = w4.step2Checked
      ? 0
      : RULE_PACK.w4.standardAdjustmentCents[w4.filingStatus];
    const annualizedWagesCents =
      (BigInt(taxableWagesCents) + BigInt(nraAdjustmentCents)) *
      BigInt(periodsPerYear);
    const adjustedAnnualWageCents = [
      annualizedWagesCents + BigInt(w4.step4OtherIncomeCents),
      BigInt(w4.step4DeductionsCents) + BigInt(standardAdjustmentCents),
    ].reduce((gross, reduction) => (gross > reduction ? gross - reduction : 0n));

    const scheduleFamily = w4.step2Checked
      ? RULE_PACK.withholdingSchedules.step2Checked
      : RULE_PACK.withholdingSchedules.standard;
    const schedule = scheduleFamily[w4.filingStatus];
    const bracket = schedule.find(
      (candidate) =>
        adjustedAnnualWageCents >= BigInt(candidate.lowerCents) &&
        (candidate.upperCents === null ||
          adjustedAnnualWageCents < BigInt(candidate.upperCents))
    );
    if (!bracket) {
      fail(
        ERROR_CODES.INVALID_SERVER_SNAPSHOT,
        `No ${RULE_PACK.taxYear} federal withholding schedule bracket matched`
      );
    }

    const excessCents = adjustedAnnualWageCents - BigInt(bracket.lowerCents);
    const annualTaxNumerator =
      BigInt(bracket.baseTaxCents) * 10_000n +
      excessCents * BigInt(bracket.rateBasisPoints);
    const afterCreditsNumerator =
      annualTaxNumerator - BigInt(w4.step3CreditsCents) * 10_000n;
    const nonnegativeAfterCredits =
      afterCreditsNumerator > 0n ? afterCreditsNumerator : 0n;
    const finalNumerator =
      nonnegativeAfterCredits +
      BigInt(w4.step4AdditionalWithholdingCents) *
        10_000n *
        BigInt(periodsPerYear);

    return {
      employeeFederalIncomeTaxWithheldCents: roundRatioHalfUp(
        finalNumerator,
        10_000n * BigInt(periodsPerYear)
      ),
    };
  }

  function calculateSupplementalFederalWithholding(input) {
    requirePlainObject(input, "input");
    rejectUnknownKeys(input, SUPPLEMENTAL_INPUT_KEYS, "input");
    const current = requireCents(
      requireOwn(input, "currentSupplementalWagesCents", "input"),
      "currentSupplementalWagesCents"
    );
    const prior = requireCents(
      requireOwn(input, "priorYtdSupplementalWagesCents", "input"),
      "priorYtdSupplementalWagesCents"
    );
    const method = requireOwn(input, "method", "input");
    if (method === "mandatoryExcessRate") {
      if (prior < RULE_PACK.supplementalFederalWithholding.aggregateThresholdCents) {
        fail(
          ERROR_CODES.SUPPLEMENTAL_METHOD_UNSUPPORTED,
          "The mandatory-excess-only method requires the complete prior YTD aggregate to have reached $1 million"
        );
      }
      if (
        requireBoolean(
          requireOwn(input, "flatRateEligible", "input"),
          "flatRateEligible"
        ) !== false
      ) {
        fail(
          ERROR_CODES.INVALID_REQUEST,
          "mandatoryExcessRate requires flatRateEligible to be explicitly false"
        );
      }
      return {
        employeeFederalIncomeTaxWithheldCents: rateAmountCents(
          current,
          RULE_PACK.supplementalFederalWithholding.mandatoryExcessRateBasisPoints
        ),
      };
    }
    if (method !== "optionalFlatRate") {
      fail(
        ERROR_CODES.SUPPLEMENTAL_METHOD_UNSUPPORTED,
        "Only the source-verified optional-flat and already-over-$1-million mandatory-excess methods are supported"
      );
    }
    if (
      requireBoolean(
        requireOwn(input, "flatRateEligible", "input"),
        "flatRateEligible"
      ) !== true
    ) {
      fail(
        ERROR_CODES.SUPPLEMENTAL_FLAT_RATE_INELIGIBLE,
        "The optional flat rate requires server-verified eligibility"
      );
    }

    const threshold = BigInt(
      RULE_PACK.supplementalFederalWithholding.aggregateThresholdCents
    );
    const currentBig = BigInt(current);
    const priorBig = BigInt(prior);
    const remainingBelowThreshold = priorBig < threshold ? threshold - priorBig : 0n;
    const below = currentBig < remainingBelowThreshold ? currentBig : remainingBelowThreshold;
    const above = currentBig - below;

    return {
      employeeFederalIncomeTaxWithheldCents:
        rateAmountCents(
          safeNumber(below, ERROR_CODES.MONEY_INVALID),
          RULE_PACK.supplementalFederalWithholding.optionalFlatRateBasisPoints
        ) +
        rateAmountCents(
          safeNumber(above, ERROR_CODES.MONEY_INVALID),
          RULE_PACK.supplementalFederalWithholding.mandatoryExcessRateBasisPoints
        ),
    };
  }

  function calculateFica(input) {
    requirePlainObject(input, "input");
    rejectUnknownKeys(input, FICA_INPUT_KEYS, "input");
    const currentSocialSecurityWagesCents = requireCents(
      requireOwn(input, "currentSocialSecurityWagesCents", "input"),
      "currentSocialSecurityWagesCents"
    );
    const priorYtdSocialSecurityWagesCents = requireCents(
      requireOwn(input, "priorYtdSocialSecurityWagesCents", "input"),
      "priorYtdSocialSecurityWagesCents"
    );
    const currentMedicareWagesCents = requireCents(
      requireOwn(input, "currentMedicareWagesCents", "input"),
      "currentMedicareWagesCents"
    );
    const priorYtdMedicareWagesCents = requireCents(
      requireOwn(input, "priorYtdMedicareWagesCents", "input"),
      "priorYtdMedicareWagesCents"
    );

    const socialSecurityBase = BigInt(RULE_PACK.fica.socialSecurityWageBaseCents);
    const remainingSocialSecurityBase =
      BigInt(priorYtdSocialSecurityWagesCents) < socialSecurityBase
        ? socialSecurityBase - BigInt(priorYtdSocialSecurityWagesCents)
        : 0n;
    const currentSocialSecurityTaxable =
      BigInt(currentSocialSecurityWagesCents) < remainingSocialSecurityBase
        ? BigInt(currentSocialSecurityWagesCents)
        : remainingSocialSecurityBase;
    const currentSocialSecurityTaxableWagesCents = safeNumber(
      currentSocialSecurityTaxable,
      ERROR_CODES.MONEY_INVALID
    );
    const employeeSocialSecurityTaxCents = rateAmountCents(
      currentSocialSecurityTaxableWagesCents,
      RULE_PACK.fica.socialSecurityRateBasisPoints
    );

    const additionalMedicareThreshold = BigInt(
      RULE_PACK.fica.additionalMedicareEmployerThresholdCents
    );
    const priorMedicare = BigInt(priorYtdMedicareWagesCents);
    const endingMedicare = priorMedicare + BigInt(currentMedicareWagesCents);
    const priorExcess =
      priorMedicare > additionalMedicareThreshold
        ? priorMedicare - additionalMedicareThreshold
        : 0n;
    const endingExcess =
      endingMedicare > additionalMedicareThreshold
        ? endingMedicare - additionalMedicareThreshold
        : 0n;
    const currentAdditionalMedicareTaxableWagesCents = safeNumber(
      endingExcess - priorExcess,
      ERROR_CODES.MONEY_INVALID
    );
    const employeeRegularMedicareTaxCents = rateAmountCents(
      currentMedicareWagesCents,
      RULE_PACK.fica.medicareRateBasisPoints
    );
    const employeeAdditionalMedicareTaxCents = rateAmountCents(
      currentAdditionalMedicareTaxableWagesCents,
      RULE_PACK.fica.additionalMedicareRateBasisPoints
    );

    return {
      currentSocialSecurityTaxableWagesCents,
      employeeSocialSecurityTaxCents,
      employerSocialSecurityTaxCents: employeeSocialSecurityTaxCents,
      currentAdditionalMedicareTaxableWagesCents,
      employeeRegularMedicareTaxCents,
      employeeAdditionalMedicareTaxCents,
      employeeMedicareTaxCents:
        employeeRegularMedicareTaxCents + employeeAdditionalMedicareTaxCents,
      employerMedicareTaxCents: employeeRegularMedicareTaxCents,
    };
  }

  function aggregateW2(input) {
    requirePlainObject(input, "input");
    rejectUnknownKeys(input, ["ledgerEntries"], "input");
    const ledgerEntries = requireOwn(input, "ledgerEntries", "input");
    if (!Array.isArray(ledgerEntries) || ledgerEntries.length === 0) {
      fail(
        ERROR_CODES.LEDGER_NOT_AUTHORITATIVE,
        "ledgerEntries must be a non-empty array of posted ledger cents"
      );
    }

    const totals = Object.fromEntries(W2_FIELDS.map((field) => [field, 0n]));
    ledgerEntries.forEach((entry, index) => {
      requirePlainObject(entry, `ledgerEntries[${index}]`);
      rejectUnknownKeys(entry, W2_FIELDS, `ledgerEntries[${index}]`);
      for (const field of W2_FIELDS) {
        const cents = requireCents(
          requireOwn(entry, field, `ledgerEntries[${index}]`, ERROR_CODES.LEDGER_ENTRY_INVALID),
          `ledgerEntries[${index}].${field}`
        );
        totals[field] += BigInt(cents);
      }
    });

    const result = {
      box1WagesTipsCompensationCents: safeNumber(
        totals.federalIncomeTaxWagesCents
      ),
      box2FederalIncomeTaxWithheldCents: safeNumber(
        totals.federalIncomeTaxWithheldCents
      ),
      box3SocialSecurityWagesCents: safeNumber(
        totals.socialSecurityWagesCents
      ),
      box4SocialSecurityTaxWithheldCents: safeNumber(
        totals.socialSecurityTaxWithheldCents
      ),
      box5MedicareWagesTipsCents: safeNumber(totals.medicareWagesTipsCents),
      box6MedicareTaxWithheldCents: safeNumber(totals.medicareTaxWithheldCents),
      box7SocialSecurityTipsCents: safeNumber(totals.socialSecurityTipsCents),
    };

    if (
      result.box3SocialSecurityWagesCents +
        result.box7SocialSecurityTipsCents >
      RULE_PACK.fica.socialSecurityWageBaseCents
    ) {
      fail(
        ERROR_CODES.W2_LEDGER_RECONCILIATION_INVALID,
        `Posted Box 3 wages plus Box 7 tips exceed the ${RULE_PACK.taxYear} Social Security wage base`
      );
    }
    if (
      result.box4SocialSecurityTaxWithheldCents >
      RULE_PACK.fica.maximumEmployeeSocialSecurityTaxCents
    ) {
      fail(
        ERROR_CODES.W2_LEDGER_RECONCILIATION_INVALID,
        `Posted Box 4 withholding exceeds the ${RULE_PACK.taxYear} employee Social Security maximum`
      );
    }
    if (
      result.box7SocialSecurityTipsCents > result.box5MedicareWagesTipsCents
    ) {
      fail(
        ERROR_CODES.W2_LEDGER_RECONCILIATION_INVALID,
        "Posted Box 7 Social Security tips cannot exceed Box 5 Medicare wages and tips"
      );
    }
    // IRS General Instructions for Forms W-2 and W-3 (2026), page 2,
    // lists each of these as an SSA rejection condition. Keep distinct codes so
    // API consumers never have to parse prose to fail closed.
    if (
      result.box5MedicareWagesTipsCents <
      result.box3SocialSecurityWagesCents + result.box7SocialSecurityTipsCents
    ) {
      fail(
        ERROR_CODES.W2_BOX5_BELOW_SOCIAL_SECURITY_WAGES_AND_TIPS,
        "Posted Box 5 Medicare wages and tips cannot be less than Boxes 3 and 7 combined"
      );
    }
    if (
      result.box4SocialSecurityTaxWithheldCents > 0 &&
      result.box3SocialSecurityWagesCents + result.box7SocialSecurityTipsCents === 0
    ) {
      fail(
        ERROR_CODES.W2_BOX4_WITHOUT_SOCIAL_SECURITY_WAGES,
        "Posted Box 4 Social Security tax cannot be positive when Boxes 3 and 7 are zero"
      );
    }
    if (
      result.box6MedicareTaxWithheldCents > 0 &&
      result.box5MedicareWagesTipsCents === 0
    ) {
      fail(
        ERROR_CODES.W2_BOX6_WITHOUT_MEDICARE_WAGES,
        "Posted Box 6 Medicare tax cannot be positive when Box 5 is zero"
      );
    }
    return result;
  }

  function buildEfw2() {
    fail(
      ERROR_CODES.EFW2_NOT_CERTIFIED,
      `Tax Year ${RULE_PACK.taxYear} EFW2 serialization remains disabled pending exhaustive SSA layout vectors and AccuWage evidence`,
      { status: 503 }
    );
  }

  function getRulePackDescriptor() {
    return Object.freeze({
      id: RULE_PACK.id,
      version: RULE_PACK.version,
      taxYear: RULE_PACK.taxYear,
      jurisdiction: RULE_PACK.jurisdiction,
      certificationStatus: RULE_PACK.certificationStatus,
      productionEnabled: RULE_PACK.productionEnabled,
      roundingPolicyId: RULE_PACK.roundingPolicyId,
      digest: sha256Canonical(RULE_PACK),
    });
  }

  return Object.freeze({
    RULE_PACK,
    aggregateW2,
    buildEfw2,
    calculateFederalIncomeTaxWithholding,
    calculateFica,
    calculateSupplementalFederalWithholding,
    getRulePackDescriptor,
    rateAmountCents,
    roundRatioHalfUp,
  });
}

module.exports = {
  createFederalCore,
  rateAmountCents,
  roundRatioHalfUp,
};
