# Dahab Play

Arabic RTL app marketplace built with Cloudflare Workers, D1 and optional Workers AI.

## Included
- Responsive Arabic storefront with search and category filters.
- Cloudflare static assets in `public/` (the directory configured in `wrangler.toml`).
- D1 schema for users, apps, categories, reviews, developer subscriptions, ads, points and bot FAQ/feedback.
- Smart assistant API at `POST /api/bot`, using Workers AI when enabled and a built-in FAQ fallback.
- Public health, categories and approved-app catalog endpoints.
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

## Payment workflow design
- The owner configures fixed fees in `commission_settings` for `app_submission` and `ad_campaign`.
- The payer transfers through Sham Cash and submits the transaction reference.
- A submitted reference creates a `payment_requests` row with status `pending`.
- Only a trusted, authenticated owner review may mark a request `verified` or `rejected`.
- Copying a payment code or entering a reference does not prove that money arrived. No automatic confirmation is claimed.
- The actual Sham Cash payment code should be configured privately as a Cloudflare Worker secret or setting only after confirming the provider's intended public-payment instructions. Do not commit private account credentials or one-time login codes.

## Important limitations before public launch
- Authentication and owner-only management endpoints are not implemented; do not expose admin actions yet.
- The payment schema is prepared, but payment submission screens, owner verification screens and server routes are not live until secure authentication and authorization are implemented.
- No direct Sham Cash API integration has been verified; transaction references require manual checking against the account's official transaction history.
- Workers AI requires the account binding/feature to be available; otherwise the bot uses FAQ fallback.
- Ad spaces are placeholders only. No ad network is connected and no revenue is generated yet.
- App uploads/download hosting, malware scanning, rate limiting, privacy/terms pages and production security review are still required.
- Confirm current Cloudflare plan limits and the availability of every third-party advertising/payment provider in the publisher's country.
