-- Advertiser inquiry form; does not process or verify payments.
CREATE TABLE IF NOT EXISTS ad_inquiries (
  id TEXT PRIMARY KEY,
  advertiser TEXT NOT NULL,
  contact TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  target_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_by TEXT,
  reviewed_at TEXT,
  review_note TEXT
);
CREATE INDEX IF NOT EXISTS idx_ad_inquiries_status ON ad_inquiries(status, created_at);
