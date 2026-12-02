-- Managed advertising creatives and idempotent publish tracking.
ALTER TABLE ads ADD COLUMN media_key TEXT;
ALTER TABLE ads ADD COLUMN media_type TEXT;
ALTER TABLE ads ADD COLUMN html_code TEXT;
ALTER TABLE ad_inquiries ADD COLUMN published_ad_id TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_ad_inquiries_published_ad_id
  ON ad_inquiries(published_ad_id) WHERE published_ad_id IS NOT NULL;
