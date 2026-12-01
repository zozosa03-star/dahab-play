ALTER TABLE apps ADD COLUMN source_url TEXT;
ALTER TABLE apps ADD COLUMN source_kind TEXT;
ALTER TABLE apps ADD COLUMN source_label TEXT;
ALTER TABLE apps ADD COLUMN license TEXT;
CREATE INDEX IF NOT EXISTS idx_apps_package_name ON apps(package_name);
CREATE INDEX IF NOT EXISTS idx_apps_source_kind ON apps(source_kind);
