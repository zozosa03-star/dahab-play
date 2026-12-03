# Owner platform controls (migration 0012)

Apply the migration before deploying the matching Worker code:

```sh
npm run db:platform:local
# after verifying the local database:
npm run db:platform:apply
```

The remote command changes the production D1 database. Run it only after a backup and a maintenance review.

## Owner-only APIs

All routes below require an authenticated OWNER session and same-origin writes.

- `GET /api/owner/ads/manage`: list creatives and placements.
- `POST /api/owner/ads/manage`: create/update an ad with `ad_type` (`video|image|banner|app|html`), `placement` (`home|games|apps|app_details|between_items|top|bottom`), `media_url`, `target_url`, `target_app_id`, `priority`, `starts_at`, `ends_at`, and `enabled`.
- `GET /api/ads?placement=home`: public active ads for a placement.
- `GET /api/owner/rights` and `POST /api/owner/rights`: owner-managed records describing ownership and rights.
- `GET /api/owner/licenses` and `POST /api/owner/licenses`: owner-managed license records. License keys are deliberately not returned by the list endpoint.
- `GET /api/owner/permissions` and `POST /api/owner/permissions`: feature flags for user/developer roles.

## Safety notes

- Creative URLs must use HTTPS.
- Public ad responses expose only enabled ads within their schedule and selected placement.
- Owner writes are recorded in `audit_log`.
- These endpoints provide backend management primitives. The Android screens still need to call them, and feature flags must be checked by each protected operation before being treated as enforced permissions.
- A browser/client saying a video finished is not proof of a valid rewarded-ad completion. Rewarded video points need a trusted ad-provider callback or another server-verifiable completion signal before crediting the ledger.
