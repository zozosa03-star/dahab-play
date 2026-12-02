-- Creative metadata for image, video, uploaded banner, and HTML-code ad inquiries.
ALTER TABLE ad_inquiries ADD COLUMN ad_type TEXT NOT NULL DEFAULT 'image';
ALTER TABLE ad_inquiries ADD COLUMN file_key TEXT;
ALTER TABLE ad_inquiries ADD COLUMN file_name TEXT;
ALTER TABLE ad_inquiries ADD COLUMN file_type TEXT;
ALTER TABLE ad_inquiries ADD COLUMN file_size INTEGER NOT NULL DEFAULT 0;
ALTER TABLE ad_inquiries ADD COLUMN html_code TEXT;
