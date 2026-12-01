-- Persist each user's saved apps across browsers and devices.
CREATE TABLE IF NOT EXISTS user_library (
  uid TEXT NOT NULL,
  app_id TEXT NOT NULL,
  saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (uid, app_id),
  FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY (app_id) REFERENCES apps(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_user_library_app ON user_library(app_id);
