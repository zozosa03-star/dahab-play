-- Dahab Play platform controls: owner-managed ad placements, rights and licenses, and role feature flags.
ALTER TABLE ads ADD COLUMN ad_type TEXT NOT NULL DEFAULT 'html';
ALTER TABLE ads ADD COLUMN placement TEXT NOT NULL DEFAULT 'home';
ALTER TABLE ads ADD COLUMN media_url TEXT;
ALTER TABLE ads ADD COLUMN target_app_id TEXT;
ALTER TABLE ads ADD COLUMN priority INTEGER NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_ads_placement_active
ON ads(enabled, placement, priority DESC, starts_at, ends_at);

CREATE TABLE IF NOT EXISTS rights_records (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  rights_holder TEXT NOT NULL,
  rights_type TEXT NOT NULL CHECK(rights_type IN ('store','brand','software','game','media','other')),
  description TEXT NOT NULL DEFAULT '',
  reference_url TEXT,
  document_url TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','expired','revoked')),
  starts_at TEXT,
  ends_at TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(created_by) REFERENCES users(uid)
);
CREATE INDEX IF NOT EXISTS idx_rights_records_status ON rights_records(status, ends_at);

CREATE TABLE IF NOT EXISTS app_licenses (
  id TEXT PRIMARY KEY,
  app_id TEXT,
  license_name TEXT NOT NULL,
  license_key TEXT,
  licensee TEXT NOT NULL,
  scope TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('pending','active','expired','revoked')),
  starts_at TEXT,
  ends_at TEXT,
  document_url TEXT,
  notes TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(app_id) REFERENCES apps(id) ON DELETE SET NULL,
  FOREIGN KEY(created_by) REFERENCES users(uid)
);
CREATE INDEX IF NOT EXISTS idx_app_licenses_status ON app_licenses(status, ends_at);
CREATE INDEX IF NOT EXISTS idx_app_licenses_app ON app_licenses(app_id);

CREATE TABLE IF NOT EXISTS role_feature_permissions (
  role TEXT NOT NULL CHECK(role IN ('user','developer')),
  feature TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY(role, feature),
  FOREIGN KEY(updated_by) REFERENCES users(uid)
);

INSERT OR IGNORE INTO role_feature_permissions(role,feature,enabled) VALUES
 ('user','support_messages',1),
 ('user','library',1),
 ('user','rewards',1),
 ('developer','support_messages',1),
 ('developer','library',1),
 ('developer','rewards',1),
 ('developer','developer_console',1),
 ('developer','app_submission',1);
