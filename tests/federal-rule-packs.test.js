"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const { deriveSchedules, FILING_STATUSES } = require("../services/tax-engine/rules/build-federal-pack");
const { resolveFederal, listFederalPacks } = require("../services/tax-engine/federal");
const draft2027 = require("../docs/certification/evidence/irs-p15t-2027-draft-attachment.json");

const PACKS = {
  2024: require("../services/tax-engine/rules/us-federal-2024"),
  2025: require("../services/tax-engine/rules/us-federal-2025"),
  2026: require("../services/tax-engine/rules/us-federal-2026"),
  2027: require("../services/tax-engine/rules/us-federal-2027"),
};

function asCentsRows(rows) {
  return rows.map(([lower, upper, base, rate]) => ({
    lowerCents: Math.round(lower * 100),
    upperCents: upper === null ? null : Math.round(upper * 100),
    baseTaxCents: Math.round(base * 100),
    rateBasisPoints: Math.round(rate * 10000),
  }));
}

for (const [year, pack] of Object.entries(PACKS)) {
  test(`${year}: every published table row reproduces from the year's standard deduction and brackets`, () => {
    const derived = deriveSchedules({
      standardDeduction: pack.inflationAdjustments.standardDeduction,
      brackets: pack.inflationAdjustments.brackets,
      step1g: {
        marriedFilingJointly: pack.w4.standardAdjustmentCents.marriedFilingJointly / 100,
        other: pack.w4.standardAdjustmentCents.headOfHousehold / 100,
      },
    });
    for (const family of ["standard", "step2Checked"]) {
      for (const status of FILING_STATUSES) {
        const published = pack.withholdingSchedules[family][status].map((row) => ({ ...row }));
        const computed = asCentsRows(derived[family][status]);
        assert.equal(published.length, 8, `${year} ${family} ${status} has 8 rows`);
        for (let index = 0; index < 8; index += 1) {
          assert.equal(published[index].lowerCents, computed[index].lowerCents, `${year} ${family} ${status} row ${index} lower`);
          assert.equal(published[index].upperCents, computed[index].upperCents, `${year} ${family} ${status} row ${index} upper`);
          assert.equal(published[index].rateBasisPoints, computed[index].rateBasisPoints, `${year} ${family} ${status} row ${index} rate`);
          // Published Step 2 "single" amounts are halved STANDARD amounts printed to
          // the cent; allow one cent for the publication's own rounding of .xx5.
          assert.ok(
            Math.abs(published[index].baseTaxCents - computed[index].baseTaxCents) <= 1,
            `${year} ${family} ${status} row ${index} amount ${published[index].baseTaxCents} vs ${computed[index].baseTaxCents}`
          );
        }
      }
    }
  });

  test(`${year}: schedules are contiguous and FICA maximum matches the wage base`, () => {
    for (const family of ["standard", "step2Checked"]) {
      for (const status of FILING_STATUSES) {
        const rows = pack.withholdingSchedules[family][status];
        assert.equal(rows[0].lowerCents, 0);
        assert.equal(rows[rows.length - 1].upperCents, null);
        for (let index = 1; index < rows.length; index += 1) {
          assert.equal(rows[index].lowerCents, rows[index - 1].upperCents);
        }
      }
    }
    assert.equal(
      pack.fica.maximumEmployeeSocialSecurityTaxCents,
      Math.round(pack.fica.socialSecurityWageBaseCents * 0.062)
    );
    assert.equal(pack.productionEnabled, true);
  });
}

test("Social Security wage bases match the SSA contribution and benefit base table", () => {
  assert.equal(PACKS[2024].fica.socialSecurityWageBaseCents, 16_860_000);
  assert.equal(PACKS[2025].fica.socialSecurityWageBaseCents, 17_610_000);
  assert.equal(PACKS[2026].fica.socialSecurityWageBaseCents, 18_450_000);
  assert.equal(PACKS[2027].fica.socialSecurityWageBaseCents, 19_230_000);
  assert.equal(PACKS[2027].fica.maximumEmployeeSocialSecurityTaxCents, 1_192_260);
});

test("2027 pack equals the IRS early-release draft tables as the publication prints them", () => {
  const printed = (value) => Math.floor(value + 0.5);
  for (const family of ["standard", "step2Checked"]) {
    for (const status of FILING_STATUSES) {
      const draftRows = draft2027.tables[family][status];
      const packRows = PACKS[2027].withholdingSchedules[family][status];
      assert.equal(packRows.length, draftRows.length);
      draftRows.forEach(([lower, upper, base, rate], index) => {
        assert.equal(packRows[index].lowerCents, printed(lower) * 100);
        assert.equal(packRows[index].upperCents, upper === null ? null : printed(upper) * 100);
        assert.equal(packRows[index].baseTaxCents, Math.round(base * 100 + 1e-7));
        assert.equal(packRows[index].rateBasisPoints, Math.round(rate * 10000));
      });
    }
  }
  assert.equal(PACKS[2027].w4.nonresidentAlienAdjustmentCents.annual, 1_660_000);
});

test("rules switch on the wage payment date: Dec 31, 2026 uses 2026, Jan 1, 2027 uses 2027", () => {
  const lastDay2026 = resolveFederal("2026-12-31");
  const firstDay2027 = resolveFederal("2027-01-01");
  assert.equal(lastDay2026.pack.taxYear, 2026);
  assert.equal(lastDay2026.resolution.exact, true);
  assert.equal(firstDay2027.pack.taxYear, 2027);
  assert.equal(firstDay2027.resolution.exact, true);
  assert.equal(resolveFederal("2025-06-15").pack.taxYear, 2025);
  assert.equal(resolveFederal("2024-01-01").pack.taxYear, 2024);
});

test("payment years outside the loaded packs fall back to the nearest pack and say so", () => {
  const early = resolveFederal("2021-03-05");
  assert.equal(early.pack.taxYear, 2024);
  assert.equal(early.resolution.exact, false);
  assert.equal(early.resolution.status, "carried-back");
  const late = resolveFederal("2029-03-05");
  assert.equal(late.pack.taxYear, 2027);
  assert.equal(late.resolution.exact, false);
  assert.equal(late.resolution.status, "carried-forward");
  assert.throws(() => resolveFederal("2027-02-30"));
  assert.throws(() => resolveFederal("01/02/2027"));
});

function fit(year, wagesCents, payFrequency, filingStatus, extra = {}) {
  const { core } = resolveFederal(`${year}-06-15`);
  return core.calculateFederalIncomeTaxWithholding({
    taxableWagesCents: wagesCents,
    payFrequency,
    nonresidentAlienAdjustment: false,
    w4: {
      version: year,
      filingStatus,
      step2Checked: false,
      step3CreditsCents: 0,
      step4OtherIncomeCents: 0,
      step4DeductionsCents: 0,
      step4AdditionalWithholdingCents: 0,
      exempt: false,
      ...extra,
    },
  }).employeeFederalIncomeTaxWithheldCents;
}

test("worked examples, Worksheet 1A by hand", () => {
  // 2027, single, biweekly $2,000: 52,000 - 8,600 = 43,400;
  // 1,280 + 12% x (43,400 - 20,800) = 3,992.00 a year -> 153.54 a period.
  assert.equal(fit(2027, 200_000, "biweekly", "singleOrMarriedFilingSeparately"), 15_354);
  // 2026, same wages: 43,400; 1,240 + 12% x (43,400 - 19,900) = 4,060.00 -> 156.15.
  assert.equal(fit(2026, 200_000, "biweekly", "singleOrMarriedFilingSeparately"), 15_615);
  // 2025: 43,400; 1,192.50 + 12% x (43,400 - 18,325) = 4,201.50 -> 161.60 (161.596).
  assert.equal(fit(2025, 200_000, "biweekly", "singleOrMarriedFilingSeparately"), 16_160);
  // 2024: 43,400; 1,160 + 12% x (43,400 - 17,600) = 4,256.00 -> 163.69 (163.692).
  assert.equal(fit(2024, 200_000, "biweekly", "singleOrMarriedFilingSeparately"), 16_369);
  // 2027, married filing jointly, monthly $9,000, two qualifying children ($2,300 each):
  // 108,000 - 12,900 = 95,100; 2,560 + 12% x (95,100 - 45,900) = 8,464; - 4,600 = 3,864 -> 322.00.
  assert.equal(
    fit(2027, 900_000, "monthly", "marriedFilingJointly", { step3CreditsCents: 460_000 }),
    32_200
  );
  // 2027, head of household, weekly $1,500: 78,000 - 8,600 = 69,400;
  // 1,825 + 12% x (69,400 - 34,575) = 6,004.00 -> 115.46 (115.4615).
  assert.equal(fit(2027, 150_000, "weekly", "headOfHousehold"), 11_546);
});

test("2027 FICA: Social Security stops at $192,300 and Additional Medicare starts above $200,000", () => {
  const { core } = resolveFederal("2027-03-31");
  const crossing = core.calculateFica({
    currentSocialSecurityWagesCents: 2_000_000,
    priorYtdSocialSecurityWagesCents: 19_000_000,
    currentMedicareWagesCents: 2_000_000,
    priorYtdMedicareWagesCents: 19_000_000,
  });
  // Only $2,300 of the $20,000 is still under the base: 142.60.
  assert.equal(crossing.employeeSocialSecurityTaxCents, 14_260);
  // Medicare 1.45% x 20,000 = 290.00; Additional Medicare 0.9% x 10,000 = 90.00.
  assert.equal(crossing.employeeRegularMedicareTaxCents, 29_000);
  assert.equal(crossing.employeeAdditionalMedicareTaxCents, 9_000);
  const sameWages2026 = resolveFederal("2026-12-31").core.calculateFica({
    currentSocialSecurityWagesCents: 2_000_000,
    priorYtdSocialSecurityWagesCents: 19_000_000,
    currentMedicareWagesCents: 2_000_000,
    priorYtdMedicareWagesCents: 19_000_000,
  });
  assert.equal(sameWages2026.employeeSocialSecurityTaxCents, 0);
});

test("pack listing is ordered and complete", () => {
  assert.deepEqual(listFederalPacks().map((pack) => pack.taxYear), [2024, 2025, 2026, 2027]);
});
