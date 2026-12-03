-- Facebook Lite catalog placeholder.
-- Do not publish or link to Google Play: it is not an approved download source for Dahab Play.
-- Meta's public official direct APK endpoint has not yet been verified. Keep this entry
-- as a draft until an official Meta-hosted direct download URL can be confirmed.
-- Dahab Play never mirrors or redistributes Meta's proprietary APK.

INSERT INTO apps (
  id, developer_uid, name, description, category, version, package_name,
  object_key, source_url, source_kind, source_label, license, status, downloads
)
SELECT
  'f8b7c4d2-5e61-4f91-9a23-7c6d5e4f3010',
  owner.uid,
  'Facebook Lite',
  'نسخة فيسبوك الخفيفة من Meta. لن يظهر خيار التثبيت حتى يتم التحقق من رابط تنزيل مباشر رسمي مستضاف لدى Meta.',
  'تواصل',
  'بانتظار التحقق من المصدر الرسمي',
  'com.facebook.lite',
  NULL,
  NULL,
  NULL,
  NULL,
  'Proprietary',
  'draft',
  0
FROM users AS owner
WHERE owner.role = 'owner'
  AND NOT EXISTS (
    SELECT 1 FROM apps
    WHERE package_name = 'com.facebook.lite'
       OR id = 'f8b7c4d2-5e61-4f91-9a23-7c6d5e4f3010'
  )
LIMIT 1;
