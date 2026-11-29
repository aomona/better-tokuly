-- no-transaction
-- A post from another server is one per author and object ID (0703 drops the
-- key on the object ID alone): another account cannot take an ID first.
CREATE UNIQUE INDEX CONCURRENTLY IF NOT EXISTS note_remote_notes_author_uri ON note_remote_notes (author_id, uri);
