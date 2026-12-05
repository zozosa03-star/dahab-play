-- Set the owner-confirmed Sham Cash receiving identifier for developers and advertisers.
-- Apply this migration to the target D1 database before enabling payment collection.
UPDATE developer_payment_settings
SET provider = 'sham_cash',
    account_identifier = '9731711f46350e9c572ddde3350cb1b5',
    amount_usd = 15,
    plan_name = 'lifetime',
    updated_at = CURRENT_TIMESTAMP
WHERE id = 1;

INSERT OR IGNORE INTO developer_payment_settings
  (id, provider, account_identifier, amount_usd, plan_name)
VALUES
  (1, 'sham_cash', '9731711f46350e9c572ddde3350cb1b5', 15, 'lifetime');
