CREATE TABLE IF NOT EXISTS owner_app_upload_windows (
  owner_uid TEXT PRIMARY KEY,
  window_started_at TEXT NOT NULL,
  upload_count INTEGER NOT NULL DEFAULT 0 CHECK(upload_count BETWEEN 0 AND 10),
  FOREIGN KEY(owner_uid) REFERENCES users(uid) ON DELETE CASCADE
);
