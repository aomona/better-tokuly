-- Deliveries this server sends itself, signed with its own key (a `flag`:
-- a report forwarded to another server, which names no account here):
-- their `user_id` is NULL.
ALTER TABLE federation_deliveries ALTER COLUMN user_id DROP NOT NULL;
