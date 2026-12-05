# Dahab Play cloud owner control

This feature adds a central, owner-only configuration record for storefront presentation.

## API
- `GET /api/public/config`: public, read-only configuration for the storefront.
- `GET /api/owner/cloud-config`: owner-authenticated configuration read.
- `PUT /api/owner/cloud-config`: owner-authenticated configuration update.

The owner dashboard exposes the JSON editor under **التحكم السحابي**. The initial configuration keeps the home view in `ads_only` mode and uses the agreed advertising modules: text, image slider, video, GIF, and fixed bottom banner.

## Data migration
The additive migration `migrations/0012_owner_cloud_config.sql` creates `owner_cloud_config`; it does not alter or delete existing data.

Run locally:
```sh
npm run db:cloud:local
```

Production migration is intentionally separate:
```sh
npm run db:cloud:apply
```
Only run the production command after backing up D1 and confirming the target database.

## Safety and rollout
- The public endpoint is read-only and returns presentation settings only.
- Writes require an authenticated owner session and same-origin requests.
- JSON is size-limited and versioned; arbitrary HTML is not executed by this configuration API.
- Cloud configuration is not active in production until migration 0012 is applied and the Worker/assets are deployed.
- This branch is a reviewable implementation checkpoint. Do not merge or deploy production without the owner's explicit approval.
- Android native code changes, APK signing, and a release build are separate follow-up work; web configuration changes can be delivered to the WebView app through the same site once deployed.
