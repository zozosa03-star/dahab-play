-- Owner-controlled per-app download rewards.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS app_point_rewards (
  app_id TEXT PRIMARY KEY,
  points INTEGER NOT NULL CHECK(points > 0 AND points <= 1000000),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(app_id) REFERENCES apps(id) ON DELETE CASCADE,
  FOREIGN KEY(updated_by) REFERENCES users(uid)
);

CREATE TABLE IF NOT EXISTS app_point_claims (
  id TEXT PRIMARY KEY,
  app_id TEXT NOT NULL,
  uid TEXT NOT NULL,
  points_awarded INTEGER NOT NULL CHECK(points_awarded > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  UNIQUE(app_id, uid),
  FOREIGN KEY(app_id) REFERENCES apps(id) ON DELETE CASCADE,
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_app_point_claims_user ON app_point_claims(uid, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_points_ledger_app_download_reference
ON points_ledger(reference_id)
WHERE reason='app_download_reward' AND reference_id IS NOT NULL;
