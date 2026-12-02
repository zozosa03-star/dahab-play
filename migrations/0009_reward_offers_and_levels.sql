-- Owner-managed reward campaigns and configurable user levels.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS reward_offers (
  id TEXT PRIMARY KEY,
  app_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  points INTEGER NOT NULL CHECK(points > 0 AND points <= 1000000),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
  starts_at TEXT,
  ends_at TEXT,
  max_redemptions INTEGER NOT NULL DEFAULT 0 CHECK(max_redemptions >= 0),
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(app_id) REFERENCES apps(id) ON DELETE CASCADE,
  FOREIGN KEY(created_by) REFERENCES users(uid)
);
CREATE INDEX IF NOT EXISTS idx_reward_offers_enabled ON reward_offers(enabled, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_reward_offers_app ON reward_offers(app_id);

CREATE TABLE IF NOT EXISTS reward_redemptions (
  id TEXT PRIMARY KEY,
  offer_id TEXT NOT NULL,
  uid TEXT NOT NULL,
  app_id TEXT NOT NULL,
  points_awarded INTEGER NOT NULL CHECK(points_awarded > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  UNIQUE(offer_id, uid),
  FOREIGN KEY(offer_id) REFERENCES reward_offers(id) ON DELETE CASCADE,
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY(app_id) REFERENCES apps(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_reward_redemptions_offer ON reward_redemptions(offer_id, status);
CREATE INDEX IF NOT EXISTS idx_reward_redemptions_user ON reward_redemptions(uid, created_at);

CREATE TABLE IF NOT EXISTS reward_level_settings (
  id INTEGER PRIMARY KEY CHECK(id=1),
  bronze_points INTEGER NOT NULL DEFAULT 0 CHECK(bronze_points >= 0),
  silver_points INTEGER NOT NULL DEFAULT 100 CHECK(silver_points >= 0),
  gold_points INTEGER NOT NULL DEFAULT 500 CHECK(gold_points >= 0),
  platinum_points INTEGER NOT NULL DEFAULT 1000 CHECK(platinum_points >= 0),
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO reward_level_settings (id, bronze_points, silver_points, gold_points, platinum_points)
VALUES (1, 0, 100, 500, 1000);

CREATE UNIQUE INDEX IF NOT EXISTS idx_points_ledger_reward_reference
ON points_ledger(reference_id)
WHERE reason='reward_offer' AND reference_id IS NOT NULL;
