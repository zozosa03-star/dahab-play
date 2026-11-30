PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS app_updates (
  id TEXT PRIMARY KEY,
  app_id TEXT NOT NULL,
  developer_uid TEXT NOT NULL,
  version TEXT NOT NULL,
  object_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK(status IN ('pending_review','approved','rejected')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_by TEXT,
  reviewed_at TEXT,
  FOREIGN KEY(app_id) REFERENCES apps(id) ON DELETE CASCADE,
  FOREIGN KEY(developer_uid) REFERENCES users(uid)
);
CREATE INDEX IF NOT EXISTS idx_app_updates_status ON app_updates(status, created_at);
CREATE INDEX IF NOT EXISTS idx_app_updates_app ON app_updates(app_id, created_at);
