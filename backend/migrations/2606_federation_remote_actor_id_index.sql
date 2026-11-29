-- no-transaction
-- Reports find an account elsewhere by its ID (2605).
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS federation_remote_actors_id ON federation_remote_actors (id);
