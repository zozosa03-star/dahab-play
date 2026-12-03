-- Link advertiser inquiries to their submitting account and prevent duplicate Sham Cash references.
ALTER TABLE ad_inquiries ADD COLUMN created_by TEXT REFERENCES users(uid);
CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_requests_provider_reference_unique
  ON payment_requests(provider, provider_reference);
