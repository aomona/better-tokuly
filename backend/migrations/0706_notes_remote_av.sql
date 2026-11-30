-- Videos and recordings of posts from other servers: their addresses on
-- those servers, played only through the media domain's stream
-- (`tokuly_media::remote_av`).

-- `[{ kind: "video" | "audio", url, alt, width, height }]`; with `images`, at most 4.
ALTER TABLE note_remote_notes ADD COLUMN media jsonb NOT NULL DEFAULT '[]';
