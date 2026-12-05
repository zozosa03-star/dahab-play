# Dahab Play — Approved Product Requirements

This document is the implementation source of truth for Dahab Play. It records the owner's confirmed decisions and supersedes older conflicting notes. It applies only to Dahab Play, not Dahab Store or Dahab AI.

## 1. Product and navigation
- Arabic-first, RTL, responsive app marketplace with Dahab Play's own visual identity and a polished, organized experience comparable in usability to major app stores.
- The home screen is a single advertising-focused page. It must not list or mix application cards into the home feed.
- The home screen supports four ad formats: rotating/multiple image ads, video ads, GIF ads, and animated text ads. The approved layout includes a moving text ticker, image slider, video area, GIF area, and fixed bottom banner.
- Multiple ads of each format must be supported (the agreed example is up to ten per format), with rotation/sequence and a destination URL for each clickable ad.
- App discovery belongs in independent category/section screens. Each section contains only its own apps and may paginate. Do not add an All category.
- The agreed category navigation has eleven categories; retain the categories already approved in the product UI and manage them from the owner console rather than inventing replacement categories.
- The hamburger menu contains: library, updates, points, advertising, owner administration, developers, terms and conditions, and settings.
- Search and APK downloads must happen within Dahab Play. Approved hosted APKs download directly from Dahab Play storage; Android handles the final install confirmation.
- For Meta apps, show an install/download action only when the URL is verified as an official Meta-hosted direct APK. Dahab Play must not mirror or host Meta's APK and must not redirect users to Google Play for this agreed flow.

## 2. Owner administration
- The user-facing app has one owner entry/button only: لوحة المالك. It opens a separate administration interface, not scattered admin buttons in the customer UI.
- Only the authenticated, explicitly provisioned owner account may enter the owner console. Public registration must never grant owner privileges.
- The console unifies app review and management, developer applications/accounts, users, ads and advertiser requests, points/rewards/levels, payments, moderation, analytics, system settings, and interface controls.
- Owner can add, edit, suspend, approve/reject, and remove apps and review app updates before publication.
- Owner can create, edit, remove, schedule, pause, resume, extend, and stop their own ads. Owner-owned ads are free unless the owner explicitly changes that policy.
- Owner can review external advertiser inquiries, quote/approve/reject them, verify payment, and publish the approved creative.
- Owner can manage category names/order/visibility and the presentation of navigation and buttons.
- Improve button labels, placement, colors, visibility, and usability consistently across the storefront and admin UI.

## 3. Advertising
- Supported creative types: text, image, GIF, video, and controlled HTML/custom creative where explicitly enabled.
- Owner can upload media from the device, enter text, add a destination URL, select placement, and schedule start/end date and time.
- Each ad has independent settings and lifecycle states: scheduled, active, ended, paused. It automatically stops at its end time.
- Management actions: edit, delete, pause, resume, extend, and preview before publishing.
- Ads must rotate/sequence when multiple creatives occupy the same placement. Track impressions and clicks.
- Text-ad styling is independently configurable per ad: text color, background, highlighted words/color, border, shadow/effect, gradients/animation, font size/family, and motion speed.
- Arbitrary HTML/JavaScript must never execute unsandboxed in the parent storefront. If custom code is supported, isolate it in a sandboxed iframe with restrictive policy, validate destination URLs, and apply strict resource and origin restrictions.
- External advertiser ads remain pending until owner review and required payment verification. A submitted receipt/reference is not proof of payment.
- Do not charge for owner-owned promotional ads unless the owner expressly changes this rule.

## 4. Cloud-controlled appearance and interface
- The owner console provides centralized cloud control over storefront and supported app UI: primary/accent colors, backgrounds, surfaces, text, buttons, categories, ads, and labels.
- Support preset colors and exact HEX input, live preview before saving, multiple named themes, restore/apply, and delete.
- Support light/dark appearance and preserve readable contrast.
- Cloud changes should appear on the website and supported app UI without rebuilding the APK. Clearly identify native changes that cannot be remotely changed and would require a new APK.
- Cloud configuration is data only: never accept executable code or arbitrary scripts as theme configuration.
- Persist changes centrally and expose safe, validated public configuration. Owner write endpoints require owner authorization, same-origin protections, size/schema validation, and audit records.

## 5. Developers and app publishing
- Developer account creation and the application/request to become a developer are free.
- The approved developer fee is USD 15 once for lifetime access. This replaces and cancels the former USD 5 per-app fee and the USD 100 annual plan. Do not revive either old price.
- A developer submits an access request; owner accepts or rejects it. Payment is handled through the approved Sham Cash workflow and must be manually verified by the owner unless a trusted provider webhook is actually integrated and verified.
- Publishing flow: developer account → developer access request → owner approval → lifetime fee payment request → owner payment verification → app upload → app review → owner approval → public listing.
- App uploads and developer updates remain private/pending until review and approval.
- Existing published app remains available while a new version awaits review.
- No payment is considered verified merely because a transaction reference or screenshot was submitted. Do not store card data or payment credentials in browser code.

## 6. Points, rewards, and levels
- The owner chooses exactly which apps participate in download rewards; participation is not automatic for every app.
- Owner configures the points amount per selected app and can enable/disable its reward.
- Award points only after a user's APK download has completed successfully (the response body is fully consumed), not when the download button is clicked or a partial download starts.
- A user may claim a given app's download reward only once. Interrupted downloads must remain retryable; completed rewards must not be duplicated.
- Keep an auditable points ledger and show the user's points balance and history.
- The owner controls reward offers/campaigns and user level thresholds/benefits from the owner console. Validate limits and prevent duplicate redemptions.

## 7. Accounts, privacy, and security
- Regular users, developers, and owner have distinct roles and permissions.
- Use secure password hashing and hashed, expiring HttpOnly sessions. Never expose password hashes, session tokens, service keys, or API secrets to the browser.
- Protect owner APIs with server-side authorization; do not rely on hiding admin buttons.
- Apply request rate limits, upload validation, storage access controls, signed/private download delivery, audit logging, and abuse controls.
- APK extension/signature checks alone are not malware scanning or full package validation. Do not describe them as such; require appropriate review/scanning before approval.
- Prepare and verify backup/restore procedures before production schema changes.
- Keep user data private, provide terms/privacy information, and moderate reviews, reports, and messages.
- Automation must not bypass owner approval for publication, payments, privilege changes, or other irreversible/high-impact actions.

## 8. Storage, deployment, and acceptance criteria
- Keep private APK objects in configured private object storage. Only approved app records may be downloaded publicly through Dahab Play's own download endpoint.
- Keep production D1 and Worker resources untouched during development and preview testing.
- Migrations must be additive, ordered, tested locally/disposable first, and backed up before production application. Never apply a remote migration merely because a migration script exists.
- Preview deployment is not production deployment. Verify the exact commit SHA shown by the preview.
- A feature is not complete until its UI, API authorization, database migration, error handling, mobile layout, and tests are verified.
- Test the full owner workflow, developer approval/payment review, advertiser approval/payment review, ad scheduling/expiry, cloud theme persistence after reload, points award after a complete download, and a real APK download on a phone.
- Do not claim a feature is shipped or working based only on code presence or a successful build.

## 9. Implementation status (updated 2026-12-05)
### Implemented in PR #79 (not yet production-released)
- Added the approved requirements baseline and linked it from README.
- Integrated the owner cloud-configuration API and owner-only panel, with eight storefront/advertising color controls, JSON editor, live preview, named theme save/restore/delete, HEX entry, and light/dark mode selection.
- Added migration 0014 for cloud configuration; added migration 0013 advertising workflow fields and corrected the duplicate html_code alteration.
- Added public cloud-config loading, application of validated presentation variables, and activation of the selected dark theme.
- Kept the home page advertising-focused and removed featured app tiles/wallet shortcuts from that view.
- Added owner ad creative upload from device (JPEG/PNG/WebP/GIF/MP4/WebM, max 25 MiB), content-signature checks, private object storage, HTTPS destination validation, and explicit start/end scheduling fields.
- Added local-file creative preview before upload and allowed uploaded files to be used without requiring an external media URL; existing uploaded media remains editable without re-upload.
- Added rotating display for multiple main-banner campaigns, image slider, video, GIF, featured and bottom-banner placements; the text ticker now scrolls and pauses on hover.
- Added owner campaign status labels: scheduled, active, expired, and temporarily paused, with pause/restart controls.
- Preserved remote asset URL support and ensured a replacement URL does not keep displaying an older uploaded creative.
- Added owner login failure-stage diagnostics without changing owner credentials or account privileges.

- Fixed the owner-ad upload request parser to accept multipart FormData (including the selected creative file) as well as JSON, with explicit boolean normalization for the publish toggle.

- Custom HTML advertiser creatives in the main banner are rendered in a sandboxed iframe with no script, same-origin, or form permissions; advertiser code is not executed in the parent storefront context.

- Every advertiser inquiry must include a valid HTTPS destination URL; the public form and API both enforce it. Custom HTML in the main banner remains sandboxed, while the whole rendered banner links to that destination on click.

### Verification and remaining work
- Source baseline checked for this update: PR #79 head `6633c58d4d50da4b824c5566c54131abb1c70bba` (branch `fix/cloud-owner-control-compose`, target `work/developer-approval-compose`).
- Cloudflare's PR bot reports a preview deployment for that exact commit: https://2af2b5bc-dahab-play.zozosa03.workers.dev. The deployment record says `Deployed`; the bot also reports `Preview URL unavailable`, and the preview could not be opened through the available page-inspection channel. Treat deployment status as reported, not as a verified end-to-end working site.
- GitHub Actions runs for this commit (`47485935456` Validate Dahab Play and `47485935603` Tests) both completed with failure. Their jobs reported `steps: null`; fetching the job log returned 404 BlobNotFound. No build or test command execution, and no passing CI result, has been verified.
- Code inspection confirms the advertiser inquiry flow requires an HTTPS destination; owner review sets a quoted amount, duration and placement; advertiser payment references remain pending until the owner manually verifies or rejects them; publication and resume endpoints reject requests unless owner approval and verified payment are both present.
- The owner dashboard currently displays the payment reference and provides manual verify/reject controls. The quote prompt asks for a price in Syrian pounds, and the API stores the currency as SYP.
- The full advertiser workflow, private creative retrieval, upload, scheduling, and owner login still require end-to-end tests with isolated preview database and storage. The preview has not been used for authenticated or mutating tests.
- PR #79 remains open and Draft. No production migration, production deployment, PR merge, or APK release has been performed.
- This is a staged implementation record, not a claim that every approved requirement is complete.
