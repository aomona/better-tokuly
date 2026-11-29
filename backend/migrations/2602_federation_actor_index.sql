-- no-transaction
-- Inboxes and documents find the account by its actor ID (2601).
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS federation_accounts_actor ON federation_accounts (actor_id);
