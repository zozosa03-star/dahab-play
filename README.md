# Dahab Play — Starter Project

Arabic RTL app marketplace starter. This is a development scaffold, not a deployed production service.

## Included
- Responsive Arabic storefront UI
- Cloudflare Worker API starter
- D1 schema for apps, users, developer subscriptions, ads, points ledger and audit log
- Single-owner authorization pattern using a server-side `OWNER_UID` secret
- Safe ad metadata (no arbitrary HTML/script execution)

## Local setup
1. Install Node.js 20+ and Wrangler.
2. `npm install`
3. Create a D1 database and apply `schema/schema.sql`.
4. Set Worker secrets: `OWNER_UID`, `FIREBASE_PROJECT_ID` (when Firebase token verification is implemented).
5. Configure `wrangler.toml` with your D1 database ID.
6. `npm run dev`

## Important security notes
- Never put service-account keys, API secrets, or owner credentials in browser code.
- Do not deploy until Firebase ID-token verification, rate limiting, upload scanning, signed downloads,
  backup/restore, and production security review are complete.
- The owner UID must be provisioned out-of-band once. There is intentionally no public owner-claim endpoint.
- Payment state is pending until a trusted provider webhook or manual owner verification confirms it.
- This starter does not collect or store card details.

## Provisional business setting
Developer subscription price is represented as configurable data. The previously discussed 500 new SYP/month
per developer account is a provisional default only; confirm before enabling billing.
