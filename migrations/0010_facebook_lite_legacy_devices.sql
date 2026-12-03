-- Add Facebook Lite as an official-store listing only.
-- Do not mirror or redistribute Meta's proprietary APK. Users install it from Google Play.
-- The owner account is used as the catalog publisher; if no owner exists yet, this
-- migration safely inserts zero rows and can be applied again after owner setup.
INSERT INTO apps (
  id, developer_uid, name, description, category, version, package_name,
  object_key, source_url, source_kind, source_label, license, status, downloads
)
SELECT
  'f8b7c4d2-5e61-4f91-9a23-7c6d5e4f3010',
  owner.uid,
  'Facebook Lite',
  'نسخة فيسبوك الخفيفة من Meta، مصممة لتوفير مساحة وبيانات الهاتف. التثبيت من المصدر الرسمي فقط، وقد يختلف التوافق حسب طراز الهاتف وإصدار Android.',
  'تواصل',
  'متوفر عبر Google Play',
  'com.facebook.lite',
  NULL,
  'https://play.google.com/store/apps/details?id=com.facebook.lite',
  'official_store',
  'Google Play — Meta Platforms, Inc.',
  'Proprietary',
  'approved',
  0
FROM users AS owner
WHERE owner.role = 'owner'
  AND NOT EXISTS (
    SELECT 1 FROM apps
    WHERE package_name = 'com.facebook.lite'
       OR id = 'f8b7c4d2-5e61-4f91-9a23-7c6d5e4f3010'
  )
LIMIT 1;
