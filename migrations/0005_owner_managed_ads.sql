ALTER TABLE ads ADD COLUMN html_code TEXT;
CREATE INDEX IF NOT EXISTS idx_ads_enabled_schedule ON ads(enabled, starts_at, ends_at);
