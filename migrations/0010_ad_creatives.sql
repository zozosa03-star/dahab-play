-- Metadata for advertiser creatives published by the store owner.
ALTER TABLE ads ADD COLUMN media_key TEXT;
ALTER TABLE ads ADD COLUMN media_type TEXT;
ALTER TABLE ad_inquiries ADD COLUMN published_ad_id TEXT;
CREATE INDEX IF NOT EXISTS idx_ads_media_key ON ads(media_key);
