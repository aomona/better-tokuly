-- What accounts on other servers did to a note, as the federation domain
-- counts it (`tokuly_notes::remote::set_counts`); shown added to the note's
-- own counters.
ALTER TABLE notes ADD COLUMN remote_like_count bigint NOT NULL DEFAULT 0;
ALTER TABLE notes ADD COLUMN remote_renote_count bigint NOT NULL DEFAULT 0;
ALTER TABLE notes ADD COLUMN remote_reply_count bigint NOT NULL DEFAULT 0;
