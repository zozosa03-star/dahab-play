-- Award two points once per active ad per user per UTC day after a 10-second server-timed interval.
CREATE TABLE IF NOT EXISTS ad_view_sessions (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  ad_id TEXT NOT NULL,
  view_day TEXT NOT NULL,
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  points_awarded INTEGER NOT NULL DEFAULT 0 CHECK(points_awarded IN (0,2)),
  UNIQUE(uid, ad_id, view_day),
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY(ad_id) REFERENCES ads(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_ad_view_sessions_uid_day ON ad_view_sessions(uid, view_day, completed_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_points_ledger_ad_view_reference
ON points_ledger(reference_id)
WHERE reason='ad_view_reward' AND reference_id IS NOT NULL;
