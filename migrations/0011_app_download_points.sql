-- Award the base 2-point download reward at most once per user and exact APK object.
-- The worker inserts only after the complete APK response body has been consumed.
CREATE UNIQUE INDEX IF NOT EXISTS idx_points_ledger_app_download_once
ON points_ledger(uid, reference_id)
WHERE reason='app_download' AND reference_id IS NOT NULL;
