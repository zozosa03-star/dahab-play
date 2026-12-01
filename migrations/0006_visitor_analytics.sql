CREATE TABLE IF NOT EXISTS visitor_daily (
  visitor_hash TEXT NOT NULL,
  visit_date TEXT NOT NULL,
  page_views INTEGER NOT NULL DEFAULT 1,
  first_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_seen TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (visitor_hash, visit_date)
);
CREATE INDEX IF NOT EXISTS idx_visitor_daily_date ON visitor_daily(visit_date);
CREATE INDEX IF NOT EXISTS idx_visitor_daily_last_seen ON visitor_daily(last_seen);
