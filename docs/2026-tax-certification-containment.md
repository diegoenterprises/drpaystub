# Payroll-tax certification containment

Status as of 2026-11-30: **pay stubs and the 2026 paper Form W-2 open; EFW2 e-file export closed.**

The gate in `middlewares/taxCertificationContainment.js` is default-deny: a
route is reachable only when it is listed in code. It is deliberately not
controlled by an environment variable; changing the list takes a code review.

## What is open

Pay-stub routes (all under `/api/paystub`):

| Route | What it enforces |
| --- | --- |
| `POST /save-stub` | Validates the request, runs the full calculation once, stores it as a draft. Payment fields sent by the browser are discarded. A logo is accepted only as a real PNG or JPEG and is stored under a random name outside the public folder. |
| `POST /templates` | Renders watermarked previews under unguessable file names and returns the tax summary. |
| `GET /payment-intent` | Price is computed by the server from the stored request ($20 per stub). The browser cannot set an amount or a discount. |
| `POST /redeem-coupon` | Compares the code with `PAYSTUB_COUPON_CODE` on the server. No code is shipped to the browser. |
| `POST /getZip` | Releases final documents only when the request is paid in full, redeemed, or owned by an administrator. Otherwise HTTP 402. |
| `GET /ytd-profiles` | Signed-in customer's own history. |
| `GET /test-email` | Administrators only. |

`OPTIONS` is always allowed (transport preflight only).

## Why pay stubs were opened

The calculation no longer comes from the inherited code. It comes from
`services/tax-engine`:

- Federal income tax: IRS Publication 15-T percentage method for automated
  payroll systems, rule packs for 2024 to 2027, selected by the date the wages
  are paid. Supported Form W-4 inputs: filing status, Step 2 checkbox, Step 3
  credits (children and other dependents), Step 4(c) extra withholding.
- Social Security and Medicare: year's wage base, Additional Medicare above
  $200,000, both tracked on a year-to-date ledger that restarts each calendar
  year, including the pay period in which a limit is crossed.
- State income tax: one module per state with dated rule packs. State
  disability, paid-leave and unemployment contributions, and local taxes, are
  separate dated rule sets.
- Amounts are exact decimals in integer cents; rounding happens once, at the
  end of each tax.

Evidence in this repository:

- `npm test` (`node --test tests/*.test.js tests/states/*.test.js`,
  1,322 tests on 2026-11-29), including hand-worked federal figures for the
  2026-to-2027 switch and the wage-base crossing
  (`tests/paystub-service.test.js`), per-state vectors (`tests/states/`), and
  the payment and file-name rules (`tests/tax-certification-containment.test.js`).
- `tests/pdf-transparency.test.js`: a document never names another company's
  payroll software, carries no hidden text, and prints who prepared it.
- Sources for every rule pack are listed in the pack itself and summarised in
  `docs/certification/`.

## Known limits of the open pay-stub product

State them to customers and do not describe the product as certified by a tax
agency: no agency certifies pay-stub software.

1. 2027 federal tables are built from the official 2027 inflation figures and
   checked against the IRS early-release draft of Publication 15-T (2027). The
   final publication must be compared when the IRS issues it (prior years:
   early to mid December).
2. On 2026-11-30 the packs for WI, NY (state and New York City), ND, OH, MN,
   GA, NC and CO 2027 were checked against the states' own publications, read
   in full (see the note at the top of each file in `docs/certification/states/`).
   Vermont was checked the same way later that day against GB-1210-2026 and
   Form W-4VT, and now uses the booklet's printed per-period tables. 2027 packs that carry
   2026 figures forward until the state publishes are marked "carried-forward".
3. Form W-4 Step 4(a) other income and Step 4(b) deductions are not collected.
4. Every deduction typed on the form is taken after tax. Pre-tax deductions
   (for example traditional 401(k) or Section 125 premiums) are not modelled.
5. Only the employee's share of each tax is shown.
6. `POST /getZip` renders the documents again on each call; there is no stored
   calculation receipt yet, so a rule correction deployed between two
   downloads changes the second download.
7. American Samoa uses the federal method as an approximation; the Northern
   Mariana Islands wage and salary tax is not implemented.

## 2026 paper Form W-2 (opened 2026-11-30)

Open routes under `/api/w2-wizard`: `POST /preview`, `GET /payment-intent`,
`POST /redeem-coupon`, `POST /generate`, `GET /file/:name` (random names only),
`GET /prefill-from-paystubs`, `GET /my-w2s`.

- Every request is checked by `services/w2/validation.js` against the 2026
  General Instructions for Forms W-2 and W-3: box 12 codes (TA, TP and TT added,
  CC removed), box 14a, box 14b Treasury Tipped Occupation Codes (required with
  code TP; up to two; IRS list or "000"), box 9 blank, Social Security wage
  base $184,500 and maximum $11,439, Medicare 1.45% plus 0.9% above $200,000,
  SSN, EIN and state checks.
- The form is the IRS's 2026 fill-in Form W-2. Its cover page tells the
  employer that Copy A printed from it is for information only.
- The W-2 is stored as a draft, priced on the server ($20), and produced only
  after a payment of that amount for that W-2, a server-checked promo code, or
  an administrator. It is rendered from the stored request, never from the
  browser. Files carry the full SSN, so they are kept in `storage/w2`, outside
  the public folder, under 128-bit random names.
- The pay-stub prefill uses the same engine as the stubs (year-to-date figures
  on the last paid stub of the year) and never fills the SSN.

## What stays closed

- `GET /api/w2-wizard/efile/:id` (EFW2 export): the file layout has not been
  checked with SSA AccuWage, and a wrong file filed with the SSA is a real
  problem for the employer. Employers file Copy A through SSA Business
  Services Online.
- Every route in the unmounted legacy `routes/w2.js` router.

Sales and export paths:

- `POST /api/subscription/checkout` (billing portal access and cancellation
  remain available to existing customers).
- Direct requests for generated W-2 files, and for pay-stub files written
  before 2026-11-29, whose names could be guessed.

Blocked API responses use HTTP 503 and `application/problem+json` with code
`TAX_PRODUCT_CERTIFICATION_REQUIRED`. They contain no success flag, payment
secret, calculation, preview, file path, or artifact result.

`GET /api/auth/get-paystub/:id` was changed from unauthenticated lookup by
object ID to an authenticated, tenant-owned lookup. This is required before
calling existing history “read-only and tenant-safe.”

The application startup's hardcoded administrator creation/password-reset
block was removed. Administrative identity bootstrap and recovery must use a
separately reviewed, auditable control-plane procedure; application boot must
never create or reset a privileged credential.

## Criteria for reopening the W-2 products

Items 1, 2 and 7 are met for pay stubs by the engine described above. Item 6
is met for price and release, not yet for a stored calculation receipt. Items
3, 4 and 5 are not started for tax year 2026 (new box 12 codes, boxes 14a and
14b, and the changed EFW2 record layouts), and the pay-stub prefill in
`routes/w2-wizard.js` still reads figures by position from the old
calculation and must be rewritten to read `tax_summary`. Do not open any W-2
route until all of the following are evidenced:

1. Federal income-tax withholding implements the applicable 2026 Publication
   15-T method, all supported Form W-4 inputs, pay frequencies, and a declared
   rounding policy.
2. Social Security and Medicare calculations use authoritative taxable wage
   bases and calendar-year-to-date wage accumulators, including cap/threshold
   crossing periods and employer/employee shares.
3. W-2 boxes report ledger-backed actual wages and amounts withheld rather
   than recomputing annual liability.
4. W-2 validation enforces identifier, money, tax-year, cross-box, and maximum
   constraints before preview or generation.
5. EFW2 output matches every Tax Year 2026 field position, required field,
   record sequence, record total, and formatting rule, and passes SSA
   AccuWage Online.
6. Purchase and generation are server-authoritative, idempotent, auditable,
   replayable, and tied to the same certified calculation receipt.
7. Independent official-source golden and adversarial vectors pass in CI.

## Regression commands

```sh
npm run test:tax-containment
node --test tests/*.test.js tests/states/*.test.js
```
