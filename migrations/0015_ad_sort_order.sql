-- Manual ordering for owner-managed and advertiser ads.
-- Existing rows keep their relative creation order through the API's created_at tie-breaker.
ALTER TABLE ads ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS idx_ads_sort_order_created_at
ON ads(sort_order ASC, created_at DESC);
