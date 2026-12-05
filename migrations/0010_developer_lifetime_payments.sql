PRAGMA foreign_keys = ON;

-- Developer lifetime plan and manual Sham Cash verification.
-- Apply only after review; this file does not alter a live database by itself.
CREATE TABLE IF NOT EXISTS developer_payment_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  provider TEXT NOT NULL DEFAULT 'sham_cash',
  account_identifier TEXT NOT NULL,
  amount_usd INTEGER NOT NULL DEFAULT 15 CHECK (amount_usd = 15),
  plan_name TEXT NOT NULL DEFAULT 'lifetime',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT
);
INSERT OR IGNORE INTO developer_payment_settings (id, provider, account_identifier, amount_usd, plan_name)
VALUES (1, 'sham_cash', '9731711f46350e9c572ddde3350cb1b5', 15, 'lifetime');

CREATE TABLE IF NOT EXISTS developer_payment_requests (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'sham_cash',
  amount_usd INTEGER NOT NULL DEFAULT 15 CHECK (amount_usd = 15),
  transaction_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TEXT,
  reviewed_by TEXT,
  review_note TEXT,
  UNIQUE(uid, transaction_code),
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY(reviewed_by) REFERENCES users(uid)
);
CREATE INDEX IF NOT EXISTS idx_developer_payment_requests_status ON developer_payment_requests(status, submitted_at);
CREATE INDEX IF NOT EXISTS idx_developer_payment_requests_uid ON developer_payment_requests(uid, submitted_at);

CREATE TABLE IF NOT EXISTS developer_lifetime_subscriptions (
  uid TEXT PRIMARY KEY,
  plan_name TEXT NOT NULL DEFAULT 'lifetime',
  amount_usd INTEGER NOT NULL DEFAULT 15 CHECK (amount_usd = 15),
  payment_request_id TEXT NOT NULL UNIQUE,
  activated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  activated_by TEXT NOT NULL,
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY(payment_request_id) REFERENCES developer_payment_requests(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_developer_payment_transaction_code
  ON developer_payment_requests(transaction_code);
