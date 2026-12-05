# Dahab Play

Arabic RTL app marketplace built with Cloudflare Workers, D1 and optional Workers AI.

## Included
- Responsive Arabic storefront with search and category filters.
- Cloudflare static assets in `public/` (the directory configured in `wrangler.toml`).
- D1 schema for users, apps, categories, reviews, developer subscriptions, ads, points and bot FAQ/feedback.
- Smart assistant API at `POST /api/bot`, using Workers AI when enabled and a built-in FAQ fallback.
- Public health, categories and approved-app catalog endpoints.
- Built-in email/password registration and login using PBKDF2 password hashes and hashed, expiring HttpOnly sessions; new accounts are regular users by default.
- Authenticated developer APK upload endpoint with a 100 MiB cap, basic ZIP/APK signature check, private Tigris S3-compatible storage and pending-review status.
- Public download route for approved apps stored privately in the Tigris S3-compatible bucket; download counts are incremented after retrieval.
- Fixed commission settings for app submissions and ad campaigns.
- Sham Cash payment request records with a transaction reference and pending/verified/rejected review status.
- No payment credentials or secret keys are stored in browser files.

## Free-tier setup
1. Install Node.js 20 or newer.
2. Run `npm install`.
3. Test locally with `npm run dev`.
4. Back up the existing D1 database before applying the additive schema.
5. Apply the schema with `npm run db:apply` only after confirming the target database.
6. Deploy with `npm run deploy` after checking the Worker and static assets.

## API
- `GET /api/health`
- `GET /api/categories`
- `GET /api/apps?q=...&category=...`
- `POST /api/bot` with JSON body `{"message":"..."}`
- `POST /api/developer/apps` with a Bearer token and multipart fields `name`, `description`, `category`, `version`, `package_name`, and `apk`.
- `GET /api/apps/{id}/download` for approved apps that have an object stored in Tigris.

## APK storage and developer upload setup
- Create the private Tigris bucket `dahab-play-apks` and configure `TIGRIS_BUCKET_NAME` and `TIGRIS_ENDPOINT` in the Cloudflare Worker environment. The repository's `wrangler.toml` sets these non-secret values for deployment.
- Add `TIGRIS_ACCESS_KEY_ID` and `TIGRIS_SECRET_ACCESS_KEY` as Cloudflare Worker secrets. Never commit these credentials or put them in browser code.
- The Worker signs S3-compatible requests to `https://<bucket>.t3.storage.dev` with `aws4fetch`. `APP_FILES` is only an optional injected storage adapter for tests/local environments; it is not a required production binding.
- Local auth uses `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/session` and `POST /api/auth/logout`. For a new database, apply `schema.sql`. For an existing database, back it up and apply `migrations/0002_auth.sql` with `npm run db:auth:apply` to add `auth_accounts` and `auth_sessions`. Registration creates regular users only; never allow public owner registration. Promote a trusted developer/owner through a private, authenticated database administration process. Existing `AUTH_ADAPTER` bearer-token support remains optional for compatibility.
- Uploaded files are stored privately in Tigris and inserted into D1 as `pending_review`. They are not downloadable until an owner review changes the app status to `approved`.
- The upload check validates the `.apk` extension, package-name format, size and ZIP local-file signature. This is not malware scanning or a full Android package validation; review and malware scanning are still required before approval.
- A polished in-browser account form and owner approval screen are still pending; the authentication API is available, but no owner account is created automatically.

## Payment workflow design
- The owner configures fixed fees in `commission_settings` for `app_submission` and `ad_campaign`.
- The payer transfers through Sham Cash and submits the transaction reference.
- A submitted reference creates a `payment_requests` row with status `pending`.
- Only a trusted, authenticated owner review may mark a request `verified` or `rejected`.
- Copying a payment code or entering a reference does not prove that money arrived. No automatic confirmation is claimed.
- The actual Sham Cash payment code should be configured privately as a Cloudflare Worker secret or setting only after confirming the provider's intended public-payment instructions. Do not commit private account credentials or one-time login codes.

## Important limitations before public launch
- Owner management still requires a manually provisioned owner role (or the configured trusted AUTH_ADAPTER/OWNER_UID). Do not grant owner role through public registration.
- The payment schema is prepared, but payment submission screens, owner verification screens and server routes are not live until secure authentication and authorization are implemented.
- No direct Sham Cash API integration has been verified; transaction references require manual checking against the account's official transaction history.
- Workers AI requires the account binding/feature to be available; otherwise the bot uses FAQ fallback.
- Ad spaces are placeholders only. No ad network is connected and no revenue is generated yet.
- Malware scanning, rate limiting, privacy/terms pages and production security review are still required. The upload/download API is implemented but requires the Tigris bucket credentials and authentication integration above.
- Confirm current Cloudflare plan limits and the availability of every third-party advertising/payment provider in the publisher's country.

\n## One-time owner account setup\n- Apply `migrations/0004_owner_bootstrap.sql` to the production D1 database after confirming `0002_auth.sql` and `0003_app_updates.sql` are applied.\n- Set a random `OWNER_BOOTSTRAP_SECRET` of at least 32 characters as a Cloudflare Worker secret. Never commit it or share it in chat.\n- Send one POST request to `/api/auth/bootstrap-owner` from the same site with header `x-owner-bootstrap-secret` and JSON fields `display_name`, `email`, and `password`. The endpoint creates the first owner only, hashes the password, and starts a secure session. It permanently refuses setup once an owner exists.\n- After successful setup, remove the `OWNER_BOOTSTRAP_SECRET` Worker secret. Public registration still cannot create owner accounts.\n

## Developer lifetime payment migration (0010)

Run `npm run db:developer-payments:local` before the later migrations. This creates the manual Sham Cash payment settings and review queue, plus a separate lifetime-plan table. The legacy period-based `developer_subscriptions` table is intentionally preserved and is not reinterpreted as a lifetime purchase. The owner must verify the configured Sham Cash destination before accepting payments.

## New D1 migrations in the developer-approval branch

For an **existing** database, take a verified backup first, then test each migration against a disposable/local database before considering a remote change:

- `npm run db:developer-requests:local` — creates the developer application/review table (0011).
- `npm run db:points:local` — creates owner-selected per-app download rewards and one-time claims (0012).
- `npm run db:advertising:local` — adds advertiser quote, payment-review and campaign fields (0013).

The matching `:apply` scripts target the remote D1 database. Do not run them until the backup is verified and the local migration has succeeded. Migration 0013 uses `ALTER TABLE`; apply it only once to a database that does not already have those columns. These commands do not deploy the Worker.

The owner controls which published apps earn points, the point amount for each app, and whether earning is enabled. A user earns the configured points only after the APK download body is fully consumed; interrupted downloads remain retryable and completed rewards cannot be claimed twice.


## Approved product requirements

The owner's confirmed product decisions and implementation acceptance criteria are maintained in [docs/APPROVED_PRODUCT_REQUIREMENTS.md](docs/APPROVED_PRODUCT_REQUIREMENTS.md). This document supersedes older conflicting notes. Treat a requirement as implemented only after its UI, API, database, security, and end-to-end checks have passed.
