-- Additive workflow for free developer enrollment, paid per-app submissions,
-- and owner-to-user / user-to-owner messaging.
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

CREATE TABLE IF NOT EXISTS payment_requests (
  id TEXT PRIMARY KEY,
  payer_uid TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK(purpose IN ('app_submission','ad_campaign')),
  target_id TEXT,
  amount_minor INTEGER NOT NULL CHECK(amount_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'SYP',
  provider TEXT NOT NULL DEFAULT 'sham_cash' CHECK(provider IN ('sham_cash')),
  provider_reference TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','verified','rejected')),
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_by TEXT,
  reviewed_at TEXT,
  review_note TEXT,
  FOREIGN KEY(payer_uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY(reviewed_by) REFERENCES users(uid)
);
CREATE INDEX IF NOT EXISTS idx_payment_requests_status ON payment_requests(status, submitted_at);
CREATE INDEX IF NOT EXISTS idx_payment_requests_payer ON payment_requests(payer_uid, submitted_at);

CREATE TABLE IF NOT EXISTS user_admin_messages (
  id TEXT PRIMARY KEY,
  uid TEXT,
  sender_uid TEXT,
  sender_role TEXT NOT NULL CHECK(sender_role IN ('user','owner')),
  body TEXT NOT NULL,
  audience TEXT NOT NULL DEFAULT 'private' CHECK(audience IN ('private','broadcast')),
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY(sender_uid) REFERENCES users(uid)
);
CREATE INDEX IF NOT EXISTS idx_user_admin_messages_uid ON user_admin_messages(uid, created_at);
CREATE INDEX IF NOT EXISTS idx_user_admin_messages_audience ON user_admin_messages(audience, created_at);

CREATE TABLE IF NOT EXISTS commission_settings (
  fee_key TEXT PRIMARY KEY CHECK(fee_key IN ('app_submission','ad_campaign')),
  amount_minor INTEGER NOT NULL DEFAULT 0 CHECK(amount_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'SYP',
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(updated_by) REFERENCES users(uid)
);
INSERT OR IGNORE INTO commission_settings (fee_key, amount_minor, currency)
VALUES ('app_submission', 0, 'SYP'), ('ad_campaign', 0, 'SYP');

CREATE TABLE IF NOT EXISTS user_presence (
  uid TEXT PRIMARY KEY,
  last_seen_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_user_presence_last_seen ON user_presence(last_seen_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_app_submission_reference_unique ON payment_requests(provider, provider_reference) WHERE purpose='app_submission';
