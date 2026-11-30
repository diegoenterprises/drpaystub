# DrPaystub Tax Year 2026 federal runtime contract

Status: **candidate core implemented; production capability remains blocked**.

This document describes the executable code in `services/tax-engine/`. It does
not certify, activate, or advertise a payroll, W-2, or EFW2 capability.

## Implemented source-backed calculations

- Publication 15-T Worksheet 1A percentage-method withholding for 2026 Forms
  W-4, using exact integer-cent/rational arithmetic and the standard and Step 2
  checkbox schedules.
- Explicit W-4 Steps 3, 4(a), 4(b), and 4(c), current-year exemption evidence,
  and the Table 2 nonresident-alien wage adjustment for the bounded supported
  case.
- Publication 15 optional 22% supplemental withholding, mandatory 37% on the
  portion exceeding the complete common-control-group $1 million YTD
  threshold, and an explicit mandatory-excess method when the authoritative
  prior YTD aggregate has already reached the threshold.
- Employee and employer Social Security at 6.2% through the 2026 $184,500 wage
  base, regular Medicare at 1.45%, and employee-only Additional Medicare at
  0.9% above the employer-specific $200,000 YTD threshold.
- W-2 Boxes 1 through 7 as exact sums of posted ledger cents. The W-2 engine
  validates the Social Security wage/tip and employee-tax maximums but never
  recomputes or silently replaces an amount actually posted to the ledger.

The rule pack records the exact IRS PDF SHA-256 digests used by the independent
fixture matrix. Its truthful state is `candidate` with `productionEnabled:
false`.

`services/tax-data-fetcher.js` is now a read-only official-source integrity
monitor. It retrieves only allowlisted IRS and SSA HTTPS locations, refuses
redirects outside those hosts, bounds time and bytes, and compares downloaded
artifacts to the exact rule-pack digests. It never scrapes rates, mutates a
configuration file, or treats network success as tax correctness. Drift,
retrieval failure, and missing immutable source bytes are distinct non-green
states. The unpinned SSA contribution-and-benefit-base HTML entry currently
keeps full source coverage incomplete even when every pinned PDF matches.

## Server-authoritative boundary

The payroll service accepts only tenant, employer, employee, pay-run,
wage-payment, and actor identifiers. A repository must return one locked and
approved pay run, one locked wage payment, exactly one effective signed 2026
Form W-4, a verified worker tax profile, approved wage classifications, and
complete posted YTD ledgers. The service rejects cross-tenant records,
unauthorized actors, partial aggregation scopes, duplicate/current ledger
entries, stale W-4 records, client-authored cents, and unapproved
classifications with stable error codes.

Receipts bind the subject identifiers, normalized calculation inputs, locked
snapshot, rule pack, source/evidence digests, outputs, actor, and idempotency
key. Replaying the same locked snapshot returns the existing receipt; a
conflicting persisted receipt fails rather than being overwritten.

The W-2 service likewise accepts identifiers only. It requires a closed 2026
ledger, verified identities, approved reconciliation, tenant authorization,
and posted owned entries before producing an immutable aggregation receipt.

## Deliberately unavailable

Tax Year 2026 EFW2 serialization throws the stable
`EFW2_2026_NOT_CERTIFIED` error. One selected-position vector is not enough to
activate a 512-byte filing format. Production activation still requires the
complete RA/RE/RW/RO/RS/RT/RU/RV/RF layout and sequence matrix, multi-employer
and multi-employee totals, every supported optional record, negative/ASCII
tests, a frozen SSA source artifact, and real AccuWage acceptance evidence.

The route-level containment remains active. The W-2 wizard imports only the
candidate core's unconditional EFW2 rejection; no API, purchase, preview, PDF,
W-2, or EFW2 route has a candidate calculation success path.

## Required integration and certification work before activation

1. Implement the production repository over immutable W-4, wage-classification,
   pay-run, posted-ledger, authorization, receipt, and year-close collections;
   migrate legacy blob records without treating missing facts as zero.
2. Bind paystub rendering to a committed receipt and ledger revision; remove
   every template/browser recalculation and public-file artifact path.
3. Expand independent fixtures to every pay frequency and schedule boundary,
   daily/miscellaneous payroll, W-4 effective/revision transitions, valid
   current-year exemption transitions, NRA exceptions, lock-in letters, older
   W-4 rules, and all supported supplemental-wage methods.
4. Certify wage/benefit taxability, tips, sick pay, predecessor-successor and
   common-paymaster rules, correction/reversal flows, and fractions-of-cents
   reconciliation against Forms 941/941-X.
5. Complete every supported W-2 box/code, W-2c/W-3/W-3c reconciliation,
   qualified-tip/overtime/section 128 reporting, official form-version review,
   and identity delivery controls.
6. Obtain independent tax review, security/tenancy review, signed rule-pack
   approval, source-drift monitoring, reproducible build evidence, canary and
   rollback evidence. Then narrow containment only for the exact approved
   capability and rule-pack digest.

## Verification commands

```sh
npm run test:2026-federal-runtime
npm run test:2026-federal-fixtures
npm run test:tax-containment
```

The bounded certification runner is expected to pass all calculation and W-2
aggregation vectors and then stop at EFW2 with
`EFW2_2026_NOT_CERTIFIED`. That failure is a production safety invariant, not
a passing certification result.
