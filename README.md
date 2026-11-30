# Dahab Play

Arabic RTL app marketplace built with Cloudflare Workers, D1 and optional Workers AI.

## Included
- Responsive Arabic storefront with search and category filters.
- Cloudflare static assets in `public/` (the directory configured in `wrangler.toml`).
- D1 schema for users, apps, categories, reviews, developer subscriptions, ad records, points and bot FAQ/feedback.
- Smart assistant API at `POST /api/bot`, using Workers AI when enabled and a built-in FAQ fallback.
- Public health, categories and approved-app catalog endpoints.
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
- `POST /api/bot` with JSON body `{"message":"..." }`

## Important limitations before public launch
- Authentication and owner-only management endpoints are not implemented; do not expose admin actions yet.
- Workers AI requires the account binding/feature to be available; otherwise the bot uses FAQ fallback.
- Ad spaces are placeholders only. No ad network is connected and no revenue is generated yet.
- App uploads/download hosting, malware scanning, rate limiting, privacy/terms pages and production security review are still required.
- Confirm current Cloudflare plan limits and the availability of every third-party advertising/payment provider in the publisher's country.
