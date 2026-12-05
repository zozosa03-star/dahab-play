# Read-only production D1 inspection (Dahab Play)

This is a diagnostic only. It does not create, alter, or delete anything.
Do not run `schema.sql` or any migration against production until these results
have been reviewed.

Target database (from wrangler.toml): `dahab-play`.

## 1) Migration history (read-only)

From a terminal authenticated to the correct Cloudflare account:

```sh
npx wrangler d1 migrations list dahab-play --remote
```

Save the complete output. This command lists Wrangler's migration ledger; it
does not apply migrations.

## 2) Actual tables and indexes (read-only SQL)

Run in the Cloudflare D1 SQL console:

```sql
SELECT type, name, tbl_name, sql
FROM sqlite_master
WHERE type IN ('table', 'index')
  AND name NOT LIKE 'sqlite_%'
ORDER BY type, name;
```

This shows the real schema currently present, without changing it.

## 3) Check columns used by recent features

Run each PRAGMA separately in the D1 SQL console and save each result:

```sql
PRAGMA table_info(ads);
PRAGMA table_info(ad_inquiries);
PRAGMA table_info(developer_payment_settings);
PRAGMA table_info(developer_payment_requests);
PRAGMA table_info(developer_lifetime_subscriptions);
PRAGMA table_info(reward_offers);
PRAGMA table_info(reward_redemptions);
PRAGMA table_info(reward_level_settings);
PRAGMA table_info(developer_requests);
PRAGMA table_info(app_point_rewards);
PRAGMA table_info(app_point_claims);
PRAGMA table_info(owner_cloud_config);
PRAGMA table_info(owner_app_upload_windows);
```

In particular, we need to know whether `ads.sort_order` exists already and
whether the columns introduced by migration 0013 already exist.

## 4) Check the Sham Cash receiving-account row (read-only)

```sql
SELECT id, provider, account_identifier, amount_usd, plan_name
FROM developer_payment_settings
WHERE id = 1;
```

If the table does not exist, report the error; do not create it yet.

## Send back

Send the complete output of steps 1–4 (screenshots are fine). Do not run any
`db:*:apply` command, `schema.sql`, or migration file yet.

## Why this check is required

The repository's `schema.sql` is a consolidated schema snapshot, while
migration 0013 adds several columns that are already declared in that snapshot.
Migration 0015 adds `ads.sort_order` without an existence guard. Applying
these files blindly can fail on an already-updated database. The production
database's actual state must be inspected before preparing a safe, targeted
repair.
