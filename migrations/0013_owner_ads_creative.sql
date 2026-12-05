-- Owner-managed ad creative metadata and schedule support.
-- Existing ads and their target URLs/schedules are preserved.
ALTER TABLE ads ADD COLUMN html_code TEXT;
ALTER TABLE ads ADD COLUMN ad_type TEXT NOT NULL DEFAULT 'html';
ALTER TABLE ads ADD COLUMN media_url TEXT;
CREATE INDEX IF NOT EXISTS idx_ads_active_schedule ON ads(enabled, starts_at, ends_at, created_at);
