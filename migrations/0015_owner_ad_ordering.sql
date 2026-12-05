-- Persist the owner's manual order for ads. Existing ads retain date order until reordered.
ALTER TABLE ads ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 1000000;
CREATE INDEX IF NOT EXISTS idx_ads_manual_order ON ads(sort_order, created_at);
