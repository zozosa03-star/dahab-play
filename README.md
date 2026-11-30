# Dahab Play

Arabic RTL app marketplace built with Cloudflare Workers and D1.

## Included
- Responsive Arabic storefront with search and category filters.
- D1 schema for users, app catalog, categories, reviews, developer subscriptions, ads, points, audit records and bot FAQ/feedback.
- Smart assistant API at `POST /api/bot`, using the Cloudflare Workers AI binding when enabled and a built-in FAQ fallback.
- Owner authorization pattern using a server-side `OWNER_UID` secret.
- Safe ad metadata; no arbitrary HTML or script execution.

## Setup
1. Install Node.js 20+ and Wrangler.
2. Run `npm install`.
3. Apply the database schema to the existing D1 database:
   `npx wrangler d1 execute dahab-play --remote --file=./schema.sql`
4. Enable Workers AI for the Cloudflare account and keep the `AI` binding in `wrangler.toml`. If AI is unavailable, the bot uses the FAQ fallback.
5. Configure Worker secrets only after implementing and testing the authentication adapter.
6. Run `npm run dev`; deploy with `npm run deploy` only after the security checklist is complete.

## API
- `GET /api/health`
- `GET /api/categories`
- `GET /api/apps?q=...&category=...`
- `POST /api/bot` with JSON body `{"message":"..." }`

## Production security checklist
- Implement and test Firebase ID-token verification before enabling account mutations.
- Set the owner UID as a Worker secret; never place credentials in browser code.
- Add rate limiting and abuse protection to public endpoints.
- Add APK upload scanning, private R2 storage and short-lived signed downloads before accepting uploads.
- Add backups, restore testing, privacy policy, terms and a production security review.
- Verify payments through trusted provider webhooks or owner review; never trust uploaded receipts alone.
- This starter does not collect or store card details.
