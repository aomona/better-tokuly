-- The object ID alone is no longer a post's key (0702 keys it per author).
ALTER TABLE note_remote_notes DROP CONSTRAINT IF EXISTS note_remote_notes_uri_key;
