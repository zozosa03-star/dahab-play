-- Complete owner-managed advertising workflow.
ALTER TABLE ad_inquiries ADD COLUMN quoted_amount_minor INTEGER;
ALTER TABLE ad_inquiries ADD COLUMN currency TEXT NOT NULL DEFAULT 'SYP';
ALTER TABLE ad_inquiries ADD COLUMN duration_days INTEGER;
ALTER TABLE ad_inquiries ADD COLUMN placement TEXT NOT NULL DEFAULT 'home_banner';
ALTER TABLE ad_inquiries ADD COLUMN payment_reference TEXT;
ALTER TABLE ad_inquiries ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'not_requested';
ALTER TABLE ad_inquiries ADD COLUMN payment_review_note TEXT;
ALTER TABLE ad_inquiries ADD COLUMN published_ad_id TEXT;

ALTER TABLE ads ADD COLUMN content_type TEXT NOT NULL DEFAULT 'html';
ALTER TABLE ads ADD COLUMN html_code TEXT;

-- Preserve creatives created before content_type existed. Those rows received the
-- default 'html' above, but only rows with real HTML should remain HTML creatives.
UPDATE ads
SET content_type = CASE
  WHEN image_url IS NOT NULL AND TRIM(image_url) <> '' THEN 'image'
  ELSE 'text'
END
WHERE content_type = 'html'
  AND (html_code IS NULL OR TRIM(html_code) = '');
ALTER TABLE ads ADD COLUMN placement TEXT NOT NULL DEFAULT 'home_banner';
ALTER TABLE ads ADD COLUMN text_content TEXT;
ALTER TABLE ads ADD COLUMN asset_key TEXT;
ALTER TABLE ads ADD COLUMN advertiser_inquiry_id TEXT;
ALTER TABLE ads ADD COLUMN updated_by TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS idx_ads_advertiser_inquiry
ON ads(advertiser_inquiry_id) WHERE advertiser_inquiry_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ads_public_placement
ON ads(enabled, placement, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_ad_inquiries_payment
ON ad_inquiries(payment_status, status, created_at);

ALTER TABLE ads ADD COLUMN file_type TEXT;
