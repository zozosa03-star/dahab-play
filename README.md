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
- Local auth uses `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/session` and `POST /api/auth/logout`. For a new database, apply `schema.sql`. For an existing database, back it up and apply the required migrations in order: `0002_auth.sql`, `0003_app_updates.sql`, `0004_support_messages.sql`, `0008_user_library.sql`, then `0009_developer_workflows.sql` (`npm run db:workflows:apply`) and `0010_message_read_receipts.sql` (`npm run db:messages:apply`). Registration creates regular users only; never allow public owner registration. Promote a trusted developer/owner through a private, authenticated database administration process. Existing `AUTH_ADAPTER` bearer-token support remains optional for compatibility.
- Uploaded files are stored privately in Tigris and inserted into D1 as `pending_review`. They are not downloadable until an owner review changes the app status to `approved`.
- The upload check validates the `.apk` extension, package-name format, size and ZIP local-file signature. This is not malware scanning or a full Android package validation; review and malware scanning are still required before approval.
- The account dashboard, free developer request form, owner approval queue, per-app fee setting, and owner payment review are available on the feature branch; deploy only after applying migrations `0009_developer_workflows.sql` and `0010_message_read_receipts.sql` and completing review.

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
\n## Developer access, paid submissions, and account inbox
- Users register as regular users. A signed-in user submits a free developer request at `/account.html` or `/developer.html`; only an authenticated owner can approve it and grant the developer role.
- The owner sets the per-app submission fee in the existing admin dashboard. A zero fee keeps uploads free. If a fee is configured, the developer supplies the Sham Cash transaction reference when uploading; the app stays in `draft` until the owner verifies the payment, then changes to `pending_review`.
- Payment verification is manual against the owner's official Sham Cash transaction history. A transaction reference alone is not proof of payment. Duplicate app-submission references are rejected by a unique index.
- Developers can list and update only apps whose `developer_uid` matches their authenticated account. Owner routes remain owner-only.
- Users can send private messages to the owner and read owner broadcasts in the account dashboard. Owner replies and broadcasts are stored in D1.
- Apply the additive migration before deploying this branch. Do not run a production migration until the target D1 database has been backed up and confirmed.
