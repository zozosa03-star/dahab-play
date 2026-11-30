-- Enforce a single owner account for the one-time secure bootstrap flow.
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_single_owner ON users(role) WHERE role='owner';
