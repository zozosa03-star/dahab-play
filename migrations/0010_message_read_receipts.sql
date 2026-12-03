-- Per-recipient read receipts for owner broadcasts and user inbox messages.
-- Apply after 0009_developer_workflows.sql.
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS user_message_reads (
  message_id TEXT NOT NULL,
  uid TEXT NOT NULL,
  read_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (message_id, uid),
  FOREIGN KEY (message_id) REFERENCES user_admin_messages(id) ON DELETE CASCADE,
  FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_user_message_reads_uid ON user_message_reads(uid, read_at);
