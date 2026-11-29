-- no-transaction
-- The staff's list of servers counts accounts per server (2603).
CREATE INDEX CONCURRENTLY IF NOT EXISTS federation_remote_actors_host ON federation_remote_actors (host);
