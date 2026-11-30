# Go-live: drpaystub.net

Branch `engine/date-effective-tax-engine`. Work through this list in order. Each step says what to run and what a pass looks like.

## 1. Merge

Open and merge the pull request:
https://github.com/diegoenterprises/drpaystub/compare/main...engine/date-effective-tax-engine

Before merging, run the tests locally:

```bash
npm ci && npm test
```

Pass: `# fail 0`.

## 1b. Stripe account (Diegex Corporation)

The server and site work with any Stripe account: everything comes from the settings below. In the new account:

1. **Activate live payments** (Settings > Business): company details, EIN, representative, payout bank.
2. **Subscription prices** (Product catalog > Add product), monthly, USD. The plans must match the site:

   | Product | Price | Setting |
   |---|---|---|
   | Starter | $50.00 / month | `STRIPE_PRICE_STARTER` |
   | Professional | $75.00 / month | `STRIPE_PRICE_PROFESSIONAL` |
   | Unlimited | $150.00 / month | `STRIPE_PRICE_UNLIMITED` |

   What each plan includes is in `services/subscription-entitlement.js` (Starter 5 orders of up to 6 pay periods, Professional 15 orders of up to 12 plus 2 W-2s, Unlimited no limit). Orders are counted when their final documents are first produced.
3. **Webhook** (Developers > Webhooks > Add endpoint): `https://www.drpaystub.net/api/stripe/webhook`, events `payment_intent.succeeded`, `payment_intent.payment_failed`, `checkout.session.completed`, `invoice.paid`, `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded`, `charge.dispute.created`. Copy its signing secret (`whsec_…`) into `STRIPE_WEBHOOK_SECRET`. In production the webhook refuses every event until that secret is set.
   The webhook finishes orders whose buyer closed the page after paying: pay stubs are marked paid, W-2s are produced and appear in My W-2s.
4. **Customer portal** (Settings > Billing > Customer portal): turn it on so subscribers can change or cancel their plan.
5. **Keys** (Developers > API keys): the secret key `sk_live_…` goes in the app setting `STRIPE_LIVE_KEY`. The publishable key `pk_live_…` goes in the client build as `REACT_APP_STRIPE_LIVE_KEY`. Set `STRIPE_MODE=live` on the server and `REACT_APP_STRIPE_MODE=live` in the build. Both checkouts (pay stubs and W-2s) now choose the key the same way.

6. **Chargeback protection** (built in):
   - Every card payment requests 3D Secure. When the bank authenticates the buyer, fraud ("I didn't authorize this") chargebacks are the card issuer's liability, not yours.
   - Each order stores evidence: IP address, browser and time of the terms acceptance and of checkout, and every download of the finished files.
   - When a dispute opens (`charge.dispute.created`), the webhook stages that evidence on the dispute in Stripe without submitting it. Review it under Payments > Disputes and click Submit.
   - Radar Pro is on (chosen at activation). Recommended Radar rules (Radar > Rules): block when `:risk_level: = 'highest'`; request 3D Secure always (already done in code); block when the card country differs from the IP country for amounts over $100; block after 3 failed attempts from one IP in an hour (stops card testing).

Customers saved from the old Stripe account keep working: a saved customer id that does not exist in the new account is replaced with a new customer on the next checkout.

## 2. App settings on Azure

The server reads these at start. Set them once in the Azure portal (App Service `drpaystub-app` > Settings > Environment variables) or with the CLI:

```bash
az webapp config appsettings set --resource-group drpaystub-prod --name drpaystub-app --settings \
  NODE_ENV=production \
  PUBLIC_BASE_URL=https://www.drpaystub.net \
  W2_FILE_DIR=/home/data/w2 \
  COMPANY_LOGO_DIR=/home/data/company-logos \
  PAYSTUB_COUPON_CODE='<code, 8+ characters>'
```

| Setting | Required | Notes |
|---|---|---|
| `MONGODB_URL` | Yes | Atlas connection string |
| `JWT_SECRET` | Yes | 32+ random characters. Changing it signs everyone out. |
| `STRIPE_MODE` | Yes | `live` for real payments, `dev` for test |
| `STRIPE_LIVE_KEY` | Yes (live) | `sk_live_…` |
| `STRIPE_TEST_KEY` | Yes (dev) | `sk_test_…` |
| `STRIPE_WEBHOOK_SECRET` | Yes | `whsec_…` from Stripe > Developers > Webhooks, endpoint `https://www.drpaystub.net/api/stripe/webhook` |
| `STRIPE_PRICE_STARTER`, `STRIPE_PRICE_PROFESSIONAL`, `STRIPE_PRICE_UNLIMITED` | Yes | `price_…` IDs for the subscription plans |
| `AZURE_EMAIL_CONNECTION_STRING`, `FROM_EMAIL` | Yes | Pay stub and password emails |
| `FRONTEND_URL`, `URL` | Yes | `https://www.drpaystub.net` |
| `PUBLIC_BASE_URL` | Yes | Printed in every QR code. Default `https://www.drpaystub.net`. |
| `W2_FILE_DIR` | Yes | Paid W-2 files. Use `/home/data/w2` (survives deploys). |
| `COMPANY_LOGO_DIR` | Yes | Uploaded employer logos. Use `/home/data/company-logos`. |
| `PAYSTUB_COUPON_CODE` | No | Free pay stub promo code. Off when unset. |
| `W2_COUPON_CODE` | No | Free W-2 promo code. Off when unset. |

Files under `/home/data` persist across zip deploys. Files under `/home/site/wwwroot` do not.

## 3. Build the client with the live settings

The client reads these at build time. They are baked into the bundle.

```bash
cd client
REACT_APP_MODE=live \
REACT_APP_FRONTEND_URL_LIVE=https://www.drpaystub.net/ \
REACT_APP_STRIPE_MODE=live \
REACT_APP_STRIPE_LIVE_KEY=pk_live_xxx \
REACT_APP_GOOGLE_PLACES_KEY=xxx \
GENERATE_SOURCEMAP=false npm run build
cd ..
```

Pass: `Compiled successfully` (warnings are fine). `REACT_APP_STRIPE_LIVE_KEY` is the publishable key (`pk_live_…`), not the secret key.

## 4. Deploy

Leave customer files and local secrets out of the zip:

```bash
zip -r /tmp/drpaystub-deploy.zip . \
  -x "node_modules/*" "client/node_modules/*" ".git/*" \
     "storage/*" "public/*.pdf" "public/*.zip" "config/config.env" "scripts/e2e/shots/*"

az webapp deploy --resource-group drpaystub-prod --name drpaystub-app \
  --src-path /tmp/drpaystub-deploy.zip --type zip
```

## 5. Preflight on the server

```bash
az webapp ssh --resource-group drpaystub-prod --name drpaystub-app
# then, inside the SSH session:
cd /home/site/wwwroot && node scripts/preflight.js --url https://www.drpaystub.net
```

Pass: last line `READY: 0 fail`. Each `WARN` names a setting that is off or a follow-up.

The preflight also checks that `https://drpaystub.net/V/<code>` reaches the verify page. Every QR code uses the bare domain (no `www`), so the apex must serve the site or redirect to `www` over HTTPS. If that line fails, add the apex as a custom domain with a managed certificate on the App Service, or add an HTTPS redirect at DNS.

## 6. Smoke test in a browser

1. Create a pay stub with the promo code. Pick **Print-ready mailer** on step 4.
2. Download it. Open a PDF with the password shown on the success page.
3. Scan the QR code on the check with a phone. Pass: the verify page shows **Issued** with the employer, pay date and net pay.
4. On the verify page, drop the downloaded PDF into **Check the file**. Pass: **File matches**.
5. Create a W-2 with the W-2 promo code. Pass: the ZIP downloads.
6. In My W-2s, fill the SSA e-file form and download the file. Pass: a .txt file whose lines are all 512 characters (`awk '{ print length($0) }' W2REPORT_*.txt | sort -u` prints 513, counting the carriage return).

## Open items after launch

- **Federal 2027 withholding tables.** They are the IRS early-release draft of Publication 15-T (2027). Compare them with the final publication when the IRS posts it (expected in December). A check is scheduled for Dec 14.
- **W-2 e-file (EFW2).** Open for tax year 2026. Before the first real upload, run one file through SSA's AccuWage Online inside BSO (free) to confirm SSA accepts it.
- **Verification revocation.** Admins revoke a code with `POST /api/verify/<code>/revoke` and a JSON body `{ "reason": "…" }` (signed in as admin). The verify page then shows **Revoked**.
