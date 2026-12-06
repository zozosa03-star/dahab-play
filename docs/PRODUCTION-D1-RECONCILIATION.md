# Production D1 reconciliation — 2026-12-06

## Status

A one-time candidate migration was added at
`migrations/0018_production_d1_reconcile.sql` based on the production schema
reported from the Cloudflare D1 console on 2026-12-06.

**It has NOT been executed against production.** Do not deploy the development
Worker as if the database were ready.

## Why this migration exists

The production database already contains live tables and data, including
`users`, `apps`, `ads`, `auth_accounts`, `auth_sessions`,
`developer_subscriptions`, `points_ledger`, `app_updates`,
`support_messages`, `user_library`, `visitor_daily`, and others.

The console confirmed that the following application tables were absent:
`ad_inquiries`, `categories`, `app_reviews`, `commission_settings`,
`payment_requests`, `bot_faq`, `bot_feedback`,
`reward_offers`, `reward_redemptions`, `reward_level_settings`,
`developer_requests`, `developer_payment_settings`,
`developer_payment_requests`, `developer_lifetime_subscriptions`,
`app_point_rewards`, `app_point_claims`, `owner_cloud_config`,
and `owner_app_upload_windows`.

Production `ads` currently has `html_code`, but lacks
`content_type`, `placement`, `text_content`, `asset_key`,
`advertiser_inquiry_id`, `updated_by`, `file_type`, and `sort_order`.

The candidate also restores the six default categories and four built-in FAQ
entries from `schema.sql` using `INSERT OR IGNORE`, so creating these empty
tables does not leave the category/help endpoints without their initial content.

The table definitions were cross-checked against the current `schema.sql`,
migrations 0009–0017, and the live SQL statements in `index.js`. This is a
static compatibility review, **not an execution test**: no isolated Cloudflare
D1 database is currently connected to this session.

## Safety requirements before any execution

1. Create a Cloudflare D1 Time Travel bookmark or otherwise confirm a restorable backup.
2. Confirm nobody has changed the production schema since the console snapshot.
3. Do not execute `schema.sql` against production.
4. Do not execute migrations 0013 or 0015 after this reconciliation: 0013 repeats
   the ads column additions and assumes `ad_inquiries` already exists; 0015
   repeats the `sort_order` addition.
5. This migration is intentionally one-time, not rerunnable: SQLite does not
   support `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` in the required form.
   If any ads column was added since the snapshot, stop and revise the script
   before running it.
6. Apply only after the migration has been tested on an isolated D1 database
   with a copy of the production schema. The configured Wrangler preview uses
   the production D1 database and is NOT isolated.

## Preflight data check

Before adding the partial unique indexes that protect point-award idempotency,
check whether existing ledger rows contain duplicate references:

```sql
SELECT reason, reference_id, COUNT(*) AS copies
FROM points_ledger
WHERE reference_id IS NOT NULL
  AND reason IN ('reward_offer', 'app_download_reward')
GROUP BY reason, reference_id
HAVING COUNT(*) > 1;
```

The reconciliation migration deliberately does not create these unique indexes.
If the query returns no rows after migration, they can be considered separately;
if it returns rows, investigate them without deleting or rewriting ledger data.

## Post-migration read-only verification

Run these after a successful, approved application:

```sql
SELECT name FROM sqlite_master
WHERE type='table'
  AND name IN (
    'ad_inquiries','categories','app_reviews','commission_settings',
    'payment_requests','bot_faq','bot_feedback','reward_offers',
    'reward_redemptions','reward_level_settings','developer_requests',
    'developer_payment_settings','developer_payment_requests',
    'developer_lifetime_subscriptions','app_point_rewards','app_point_claims',
    'owner_cloud_config','owner_app_upload_windows'
  )
ORDER BY name;

PRAGMA table_info(ads);
PRAGMA foreign_key_check;

SELECT id, provider, account_identifier, amount_usd, plan_name
FROM developer_payment_settings
WHERE id = 1;
```

Also verify application-critical table/index presence and run the test suite
against an isolated database before deploying a Worker version that uses
these tables.

## Migration history

The production console did not show a `d1_migrations` table. This alone does
not prove Wrangler's migration history state. Check
`npx wrangler d1 migrations list dahab-play --remote` separately before
choosing a migration execution method. Do not infer that the numbered
migrations have or have not been applied solely from sqlite_master.
