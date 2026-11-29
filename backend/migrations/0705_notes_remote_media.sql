-- Pictures of posts from other servers and their authors' avatars: their
-- addresses on those servers, shown only through the media domain's image
-- proxy (fetched through the egress guard, re-encoded, cached for a day).

ALTER TABLE note_remote_authors ADD COLUMN avatar_url text NOT NULL DEFAULT '';
-- `[{ url, alt, width, height }]`, at most 4.
ALTER TABLE note_remote_notes ADD COLUMN images jsonb NOT NULL DEFAULT '[]';
