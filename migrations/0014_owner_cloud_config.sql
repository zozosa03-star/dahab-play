-- Central cloud-managed storefront configuration. Additive only; existing data is preserved.
CREATE TABLE IF NOT EXISTS owner_cloud_config (
  config_key TEXT PRIMARY KEY,
  config_json TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(updated_by) REFERENCES users(uid)
);
