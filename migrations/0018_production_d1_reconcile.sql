-- Production D1 reconciliation for the schema observed on 2026-12-06.
-- Apply ONLY after taking a Cloudflare D1 Time Travel bookmark/backup and reviewing
-- docs/PRODUCTION-D1-READONLY-CHECK.md. This is a one-time migration for the observed
-- production schema; do not blindly rerun it because ALTER TABLE ADD COLUMN is not
-- supported with IF NOT EXISTS in SQLite.
--
-- Existing data-bearing tables (users, apps, ads, auth_*, points_ledger, etc.) are
-- preserved. Missing tables are created; missing ads columns are added.

PRAGMA foreign_keys = ON;

-- Ads: production currently has columns through html_code, but lacks these fields.
ALTER TABLE ads ADD COLUMN content_type TEXT NOT NULL DEFAULT 'html';
ALTER TABLE ads ADD COLUMN placement TEXT NOT NULL DEFAULT 'home_banner';
ALTER TABLE ads ADD COLUMN text_content TEXT;
ALTER TABLE ads ADD COLUMN asset_key TEXT;
ALTER TABLE ads ADD COLUMN advertiser_inquiry_id TEXT;
ALTER TABLE ads ADD COLUMN updated_by TEXT;
ALTER TABLE ads ADD COLUMN file_type TEXT;
ALTER TABLE ads ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 1000000;

UPDATE ads
SET content_type = CASE
  WHEN image_url IS NOT NULL AND TRIM(image_url) <> '' THEN 'image'
  ELSE 'text'
END
WHERE content_type = 'html'
  AND (html_code IS NULL OR TRIM(html_code) = '');

-- Core tables present in the current application schema but absent in production.
CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  icon TEXT NOT NULL DEFAULT '📱',
  sort_order INTEGER NOT NULL DEFAULT 0,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1))
);

CREATE TABLE IF NOT EXISTS app_reviews (
  id TEXT PRIMARY KEY,
  app_id TEXT NOT NULL,
  uid TEXT NOT NULL,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  review_text TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK(status IN ('published','hidden')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(app_id, uid),
  FOREIGN KEY(app_id) REFERENCES apps(id) ON DELETE CASCADE,
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS commission_settings (
  fee_key TEXT PRIMARY KEY CHECK(fee_key IN ('app_submission','ad_campaign')),
  amount_minor INTEGER NOT NULL DEFAULT 0 CHECK(amount_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'SYP',
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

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
  FOREIGN KEY(payer_uid) REFERENCES users(uid)
);

CREATE TABLE IF NOT EXISTS bot_faq (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT '',
  enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1)),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS bot_feedback (
  id TEXT PRIMARY KEY,
  session_id TEXT,
  helpful INTEGER NOT NULL CHECK(helpful IN (0,1)),
  comment TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- The live worker expects this table before it can manage advertiser submissions.
CREATE TABLE IF NOT EXISTS ad_inquiries (
  id TEXT PRIMARY KEY,
  advertiser TEXT NOT NULL,
  contact TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  target_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  ad_type TEXT NOT NULL DEFAULT 'image',
  file_key TEXT,
  file_name TEXT,
  file_type TEXT,
  file_size INTEGER NOT NULL DEFAULT 0,
  html_code TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_by TEXT,
  reviewed_at TEXT,
  review_note TEXT,
  quoted_amount_minor INTEGER,
  currency TEXT NOT NULL DEFAULT 'SYP',
  duration_days INTEGER,
  placement TEXT NOT NULL DEFAULT 'home_banner',
  payment_reference TEXT,
  payment_status TEXT NOT NULL DEFAULT 'not_requested',
  payment_review_note TEXT,
  published_ad_id TEXT
);

-- Rewards and user levels.
CREATE TABLE IF NOT EXISTS reward_offers (
  id TEXT PRIMARY KEY,
  app_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  points INTEGER NOT NULL CHECK(points > 0 AND points <= 1000000),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
  starts_at TEXT,
  ends_at TEXT,
  max_redemptions INTEGER NOT NULL DEFAULT 0 CHECK(max_redemptions >= 0),
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(app_id) REFERENCES apps(id) ON DELETE CASCADE,
  FOREIGN KEY(created_by) REFERENCES users(uid)
);

CREATE TABLE IF NOT EXISTS reward_redemptions (
  id TEXT PRIMARY KEY,
  offer_id TEXT NOT NULL,
  uid TEXT NOT NULL,
  app_id TEXT NOT NULL,
  points_awarded INTEGER NOT NULL CHECK(points_awarded > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  UNIQUE(offer_id, uid),
  FOREIGN KEY(offer_id) REFERENCES reward_offers(id) ON DELETE CASCADE,
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY(app_id) REFERENCES apps(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reward_level_settings (
  id INTEGER PRIMARY KEY CHECK(id=1),
  bronze_points INTEGER NOT NULL DEFAULT 0 CHECK(bronze_points >= 0),
  silver_points INTEGER NOT NULL DEFAULT 100 CHECK(silver_points >= 0),
  gold_points INTEGER NOT NULL DEFAULT 500 CHECK(gold_points >= 0),
  platinum_points INTEGER NOT NULL DEFAULT 1000 CHECK(platinum_points >= 0),
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO reward_level_settings
  (id, bronze_points, silver_points, gold_points, platinum_points)
VALUES (1, 0, 100, 500, 1000);

-- Developer access and lifetime plan payment workflow.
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

CREATE TABLE IF NOT EXISTS developer_payment_settings (
  id INTEGER PRIMARY KEY CHECK(id = 1),
  provider TEXT NOT NULL DEFAULT 'sham_cash',
  account_identifier TEXT NOT NULL,
  amount_usd INTEGER NOT NULL DEFAULT 15 CHECK(amount_usd = 15),
  plan_name TEXT NOT NULL DEFAULT 'lifetime',
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_by TEXT
);
INSERT OR IGNORE INTO developer_payment_settings
  (id, provider, account_identifier, amount_usd, plan_name)
VALUES (1, 'sham_cash', '9731711f46350e9c572ddde3350cb1b5', 15, 'lifetime');

CREATE TABLE IF NOT EXISTS developer_payment_requests (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'sham_cash',
  amount_usd INTEGER NOT NULL DEFAULT 15 CHECK(amount_usd = 15),
  transaction_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at TEXT,
  reviewed_by TEXT,
  review_note TEXT,
  UNIQUE(uid, transaction_code),
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY(reviewed_by) REFERENCES users(uid)
);

CREATE TABLE IF NOT EXISTS developer_lifetime_subscriptions (
  uid TEXT PRIMARY KEY,
  plan_name TEXT NOT NULL DEFAULT 'lifetime',
  amount_usd INTEGER NOT NULL DEFAULT 15 CHECK(amount_usd = 15),
  payment_request_id TEXT NOT NULL UNIQUE,
  activated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  activated_by TEXT NOT NULL,
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY(payment_request_id) REFERENCES developer_payment_requests(id)
);

-- Per-app download reward configuration and claims.
CREATE TABLE IF NOT EXISTS app_point_rewards (
  app_id TEXT PRIMARY KEY,
  points INTEGER NOT NULL CHECK(points > 0 AND points <= 1000000),
  enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(app_id) REFERENCES apps(id) ON DELETE CASCADE,
  FOREIGN KEY(updated_by) REFERENCES users(uid)
);

CREATE TABLE IF NOT EXISTS app_point_claims (
  id TEXT PRIMARY KEY,
  app_id TEXT NOT NULL,
  uid TEXT NOT NULL,
  points_awarded INTEGER NOT NULL CHECK(points_awarded > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','completed')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  UNIQUE(app_id, uid),
  FOREIGN KEY(app_id) REFERENCES apps(id) ON DELETE CASCADE,
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE
);

-- Owner-managed cloud configuration and upload quota.
CREATE TABLE IF NOT EXISTS owner_cloud_config (
  config_key TEXT PRIMARY KEY,
  config_json TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(updated_by) REFERENCES users(uid)
);

CREATE TABLE IF NOT EXISTS owner_app_upload_windows (
  owner_uid TEXT PRIMARY KEY,
  window_started_at TEXT NOT NULL,
  upload_count INTEGER NOT NULL DEFAULT 0 CHECK(upload_count BETWEEN 0 AND 10),
  FOREIGN KEY(owner_uid) REFERENCES users(uid) ON DELETE CASCADE
);

-- Restore the default storefront categories and help entries used by a fresh install.
INSERT OR IGNORE INTO categories (id,name,slug,icon,sort_order) VALUES
 ('games','ألعاب','games','🎮',1),
 ('social','تواصل','social','💬',2),
 ('tools','أدوات','tools','🧰',3),
 ('education','تعليم','education','📚',4),
 ('entertainment','ترفيه','entertainment','🎬',5),
 ('other','أخرى','other','📱',99);

INSERT OR IGNORE INTO bot_faq (id,question,answer,keywords) VALUES
 ('welcome','ما هو دهب بلاي؟','دهب بلاي متجر عربي لاكتشاف التطبيقات والألعاب وتحميلها بعد مراجعتها.','دهب بلاي المتجر'),
 ('publish','كيف أنشر تطبيقي؟','أنشئ حساب مطوّر، ثم أرسل بيانات التطبيق وملفّه للمراجعة. لن يظهر التطبيق للناس قبل الموافقة عليه.','نشر ارفع أضيف تطبيق مطور'),
 ('safety','هل التطبيقات آمنة؟','تُراجع التطبيقات قبل النشر، لكن لا تثبّت أي ملف إلا إذا كان مصدره موثوقاً وراجع الأذونات المطلوبة.','أمان حماية فيروس موثوق'),
 ('ads','كيف تعمل الإعلانات؟','قد تظهر مساحات إعلانية يديرها مالك المتجر. لا نطلب منك الضغط على الإعلانات لزيادة الأرباح.','إعلانات ربح إعلان');

-- Supporting indexes. Partial UNIQUE points-ledger indexes are deliberately excluded:
-- first check production for duplicate reward references before enabling those constraints.
CREATE INDEX IF NOT EXISTS idx_reviews_app ON app_reviews(app_id);
CREATE INDEX IF NOT EXISTS idx_payment_requests_status ON payment_requests(status, submitted_at);
CREATE INDEX IF NOT EXISTS idx_payment_requests_payer ON payment_requests(payer_uid, submitted_at);
CREATE INDEX IF NOT EXISTS idx_ad_inquiries_status ON ad_inquiries(status, created_at);
CREATE INDEX IF NOT EXISTS idx_ads_public_placement ON ads(enabled, placement, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_ads_manual_order ON ads(sort_order, created_at);
CREATE INDEX IF NOT EXISTS idx_ad_inquiries_payment ON ad_inquiries(payment_status, status, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_ads_advertiser_inquiry
  ON ads(advertiser_inquiry_id) WHERE advertiser_inquiry_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_reward_offers_enabled ON reward_offers(enabled, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_reward_offers_app ON reward_offers(app_id);
CREATE INDEX IF NOT EXISTS idx_reward_redemptions_offer ON reward_redemptions(offer_id, status);
CREATE INDEX IF NOT EXISTS idx_reward_redemptions_user ON reward_redemptions(uid, created_at);
CREATE INDEX IF NOT EXISTS idx_developer_requests_status ON developer_requests(status, created_at);
CREATE INDEX IF NOT EXISTS idx_developer_payment_requests_status ON developer_payment_requests(status, submitted_at);
CREATE INDEX IF NOT EXISTS idx_developer_payment_requests_uid ON developer_payment_requests(uid, submitted_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_developer_payment_transaction_code
  ON developer_payment_requests(transaction_code);
CREATE INDEX IF NOT EXISTS idx_app_point_claims_user ON app_point_claims(uid, created_at);
