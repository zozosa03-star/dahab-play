PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  uid TEXT PRIMARY KEY,
  display_name TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK(role IN ('user','developer','owner')),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','suspended')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- Local email/password authentication. Passwords are PBKDF2 hashes; sessions store only token hashes.
CREATE TABLE IF NOT EXISTS auth_accounts (
  uid TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS auth_sessions (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_uid ON auth_sessions(uid);
CREATE INDEX IF NOT EXISTS idx_auth_sessions_expiry ON auth_sessions(expires_at);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  icon TEXT NOT NULL DEFAULT '📱',
  sort_order INTEGER NOT NULL DEFAULT 0,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0,1))
);

CREATE TABLE IF NOT EXISTS apps (
  id TEXT PRIMARY KEY,
  developer_uid TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'أخرى',
  icon_url TEXT,
  version TEXT,
  package_name TEXT,
  object_key TEXT,
  source_url TEXT,
  source_kind TEXT,
  source_label TEXT,
  license TEXT,
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK(status IN ('draft','pending_review','approved','rejected','suspended')),
  downloads INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(developer_uid) REFERENCES users(uid)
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

CREATE TABLE IF NOT EXISTS developer_subscriptions (
  id TEXT PRIMARY KEY,
  developer_uid TEXT NOT NULL,
  amount_minor INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'SYP',
  period_start TEXT NOT NULL,
  period_end TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK(status IN ('pending','active','expired','rejected')),
  provider_reference TEXT,
  verified_by TEXT,
  verified_at TEXT,
  FOREIGN KEY(developer_uid) REFERENCES users(uid)
);

CREATE TABLE IF NOT EXISTS ads (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  target_url TEXT,
  starts_at TEXT,
  ends_at TEXT,
  enabled INTEGER NOT NULL DEFAULT 0,
  impressions INTEGER NOT NULL DEFAULT 0,
  clicks INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  content_type TEXT NOT NULL DEFAULT 'html',
  html_code TEXT,
  placement TEXT NOT NULL DEFAULT 'home_banner',
  text_content TEXT,
  asset_key TEXT,
  advertiser_inquiry_id TEXT,
  updated_by TEXT,
  file_type TEXT
);

-- Verified ad-view reward sessions. A user can earn two points per ad per UTC day.
CREATE TABLE IF NOT EXISTS ad_view_sessions (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  ad_id TEXT NOT NULL,
  view_day TEXT NOT NULL,
  started_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  completed_at TEXT,
  points_awarded INTEGER NOT NULL DEFAULT 0 CHECK(points_awarded IN (0,2)),
  UNIQUE(uid, ad_id, view_day),
  FOREIGN KEY(uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY(ad_id) REFERENCES ads(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_ad_view_sessions_uid_day ON ad_view_sessions(uid, view_day, completed_at);


-- Owner-managed fixed fees. Amounts are stored in minor currency units.
CREATE TABLE IF NOT EXISTS commission_settings (
  fee_key TEXT PRIMARY KEY CHECK(fee_key IN ('app_submission','ad_campaign')),
  amount_minor INTEGER NOT NULL DEFAULT 0 CHECK(amount_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'SYP',
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- A submitted reference is a payment claim, not proof of payment.
-- Only a trusted owner/admin verification process may change status to verified.
CREATE TABLE IF NOT EXISTS payment_requests (
  id TEXT PRIMARY KEY,
  payer_uid TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK(purpose IN ('app_submission','ad_campaign')),
  target_id TEXT,
  amount_minor INTEGER NOT NULL CHECK(amount_minor >= 0),
  currency TEXT NOT NULL DEFAULT 'SYP',
  provider TEXT NOT NULL DEFAULT 'sham_cash' CHECK(provider IN ('sham_cash')),
  provider_reference TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK(status IN ('pending','verified','rejected')),
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_by TEXT,
  reviewed_at TEXT,
  review_note TEXT,
  FOREIGN KEY(payer_uid) REFERENCES users(uid)
);

CREATE TABLE IF NOT EXISTS points_ledger (
  id TEXT PRIMARY KEY,
  uid TEXT NOT NULL,
  delta INTEGER NOT NULL,
  reason TEXT NOT NULL,
  reference_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(uid) REFERENCES users(uid)
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_points_ledger_ad_view_reference
ON points_ledger(reference_id)
WHERE reason='ad_view_reward' AND reference_id IS NOT NULL;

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

CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY,
  actor_uid TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  details_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);


CREATE UNIQUE INDEX IF NOT EXISTS idx_users_single_owner ON users(role) WHERE role='owner';

CREATE INDEX IF NOT EXISTS idx_apps_status ON apps(status);
CREATE INDEX IF NOT EXISTS idx_apps_category ON apps(category);
CREATE INDEX IF NOT EXISTS idx_apps_developer ON apps(developer_uid);
CREATE INDEX IF NOT EXISTS idx_reviews_app ON app_reviews(app_id);
CREATE INDEX IF NOT EXISTS idx_points_uid ON points_ledger(uid);
CREATE INDEX IF NOT EXISTS idx_bot_faq_enabled ON bot_faq(enabled);
CREATE INDEX IF NOT EXISTS idx_payment_requests_status ON payment_requests(status, submitted_at);
CREATE INDEX IF NOT EXISTS idx_payment_requests_payer ON payment_requests(payer_uid, submitted_at);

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


-- Public advertiser inquiries; requests remain pending until reviewed by the owner.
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
CREATE INDEX IF NOT EXISTS idx_ad_inquiries_status ON ad_inquiries(status, created_at);


CREATE TABLE IF NOT EXISTS app_updates (
  id TEXT PRIMARY KEY,
  app_id TEXT NOT NULL,
  developer_uid TEXT NOT NULL,
  version TEXT NOT NULL,
  object_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review'
    CHECK(status IN ('pending_review','approved','rejected')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_by TEXT,
  reviewed_at TEXT,
  FOREIGN KEY(app_id) REFERENCES apps(id) ON DELETE CASCADE,
  FOREIGN KEY(developer_uid) REFERENCES users(uid)
);
CREATE INDEX IF NOT EXISTS idx_app_updates_status ON app_updates(status, created_at);
CREATE INDEX IF NOT EXISTS idx_app_updates_app ON app_updates(app_id, created_at);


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


-- Per-account saved app library.
CREATE TABLE IF NOT EXISTS user_library (
  uid TEXT NOT NULL,
  app_id TEXT NOT NULL,
  saved_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (uid, app_id),
  FOREIGN KEY (uid) REFERENCES users(uid) ON DELETE CASCADE,
  FOREIGN KEY (app_id) REFERENCES apps(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_user_library_app ON user_library(app_id);


-- Reward campaigns and levels (also available as migrations/0009_reward_offers_and_levels.sql).
-- Owner-managed reward campaigns and configurable user levels.
PRAGMA foreign_keys = ON;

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
CREATE INDEX IF NOT EXISTS idx_reward_offers_enabled ON reward_offers(enabled, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_reward_offers_app ON reward_offers(app_id);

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
CREATE INDEX IF NOT EXISTS idx_reward_redemptions_offer ON reward_redemptions(offer_id, status);
CREATE INDEX IF NOT EXISTS idx_reward_redemptions_user ON reward_redemptions(uid, created_at);

CREATE TABLE IF NOT EXISTS reward_level_settings (
  id INTEGER PRIMARY KEY CHECK(id=1),
  bronze_points INTEGER NOT NULL DEFAULT 0 CHECK(bronze_points >= 0),
  silver_points INTEGER NOT NULL DEFAULT 100 CHECK(silver_points >= 0),
  gold_points INTEGER NOT NULL DEFAULT 500 CHECK(gold_points >= 0),
  platinum_points INTEGER NOT NULL DEFAULT 1000 CHECK(platinum_points >= 0),
  updated_by TEXT,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO reward_level_settings (id, bronze_points, silver_points, gold_points, platinum_points)
VALUES (1, 0, 100, 500, 1000);

CREATE UNIQUE INDEX IF NOT EXISTS idx_points_ledger_reward_reference
ON points_ledger(reference_id)
WHERE reason='reward_offer' AND reference_id IS NOT NULL;

-- Owner-approved developer enrollment. Public signup remains regular-user only.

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
CREATE INDEX IF NOT EXISTS idx_developer_requests_status ON developer_requests(status, created_at);

-- Developer lifetime payment and owner download reward tables (migrations 0010 and 0012).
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


-- Owner-controlled per-app download rewards.
PRAGMA foreign_keys = ON;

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

CREATE INDEX IF NOT EXISTS idx_app_point_claims_user ON app_point_claims(uid, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS idx_points_ledger_app_download_reference
ON points_ledger(reference_id)
WHERE reason='app_download_reward' AND reference_id IS NOT NULL;


-- Indexes introduced by advertising migration 0013; columns are defined above for fresh databases.
CREATE UNIQUE INDEX IF NOT EXISTS idx_ads_advertiser_inquiry
ON ads(advertiser_inquiry_id) WHERE advertiser_inquiry_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_ads_public_placement
ON ads(enabled, placement, starts_at, ends_at);
CREATE INDEX IF NOT EXISTS idx_ad_inquiries_payment
ON ad_inquiries(payment_status, status, created_at);

-- Owner APK upload quota: at most 10 successful reservations per rolling 10-minute window.

CREATE TABLE IF NOT EXISTS owner_app_upload_windows (
  owner_uid TEXT PRIMARY KEY,
  window_started_at TEXT NOT NULL,
  upload_count INTEGER NOT NULL DEFAULT 0 CHECK(upload_count BETWEEN 0 AND 10),
  FOREIGN KEY(owner_uid) REFERENCES users(uid) ON DELETE CASCADE
);

-- Owner-managed cloud configuration (migration 0014).
CREATE TABLE IF NOT EXISTS owner_cloud_config (
  config_key TEXT PRIMARY KEY,
  config_json TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(updated_by) REFERENCES users(uid)
);
