CREATE TABLE IF NOT EXISTS owner_store_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  settings_json TEXT NOT NULL DEFAULT '{}',
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO owner_store_settings (id, settings_json) VALUES (1, '{"theme":"dark","primary":"#E7B84F","background":"#10100F","surface":"#1B1A17","text":"#F8F5ED","accent":"#D5A43D"}');
