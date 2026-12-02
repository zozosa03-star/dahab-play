-- Extend advertiser requests to accept safe media uploads and HTML banner code.
ALTER TABLE ad_inquiries ADD COLUMN ad_type TEXT NOT NULL DEFAULT 'text';
ALTER TABLE ad_inquiries ADD COLUMN asset_key TEXT;
ALTER TABLE ad_inquiries ADD COLUMN asset_name TEXT;
ALTER TABLE ad_inquiries ADD COLUMN asset_type TEXT;
ALTER TABLE ad_inquiries ADD COLUMN asset_size INTEGER;
ALTER TABLE ad_inquiries ADD COLUMN html_code TEXT;
