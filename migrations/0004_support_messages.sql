CREATE TABLE IF NOT EXISTS support_messages (
  id TEXT PRIMARY KEY,
  uid TEXT,
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  kind TEXT NOT NULL CHECK(kind IN ('inquiry','complaint','app_report','ad_report','copyright')),
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','replied','closed')),
  reply_text TEXT,
  replied_by TEXT,
  replied_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(uid) REFERENCES users(uid),
  FOREIGN KEY(replied_by) REFERENCES users(uid)
);
CREATE INDEX IF NOT EXISTS idx_support_messages_status ON support_messages(status,created_at);
CREATE INDEX IF NOT EXISTS idx_support_messages_uid ON support_messages(uid,created_at);