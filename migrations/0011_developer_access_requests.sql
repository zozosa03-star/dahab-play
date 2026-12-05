-- Owner-approved developer enrollment. Public signup remains regular-user only.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS developer_requests (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL UNIQUE,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_by TEXT,
  reviewed_at TEXT,
  review_note TEXT,
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY(reviewed_by) REFERENCES users(uid)
);
CREATE INDEX IF NOT EXISTS idx_developer_requests_status ON developer_requests(status, created_at);
