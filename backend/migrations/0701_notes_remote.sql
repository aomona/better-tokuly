-- Posts from other servers: the public posts of accounts elsewhere that
-- someone here follows, handed over by the federation domain
-- (`tokuly_notes::remote`). Shown in their readers' home timelines, read-only.

-- An account on another server whose posts someone here reads. Its texts
-- come from that server and are shown as plain text.
CREATE TABLE note_remote_authors (
    id           uuid PRIMARY KEY DEFAULT uuidv7(),
    -- Its ActivityPub actor.
    actor_uri    text        NOT NULL UNIQUE,
    -- `@name@host`.
    address      text        NOT NULL,
    display_name text        NOT NULL DEFAULT '',
    profile_url  text        NOT NULL DEFAULT '',
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER note_remote_authors_updated_at BEFORE UPDATE ON note_remote_authors
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Who here reads whom: an accepted follow on the federation side. An
-- author nobody reads goes, with its posts.
CREATE TABLE note_remote_readers (
    user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    author_id  uuid        NOT NULL REFERENCES note_remote_authors (id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, author_id)
);

CREATE INDEX note_remote_readers_author ON note_remote_readers (author_id);

-- One post. `id` is when it arrived (the timelines' order); `published_at`
-- is what its server said. `body` is the sanitised text as
-- tokuly.notes.v1.RichText (proto JSON); `text` the same as plain text
-- (mutes, reports). Taken down by a moderator: `removed_at` set, the
-- texts emptied, and the post never taken again.
CREATE TABLE note_remote_notes (
    id                   uuid PRIMARY KEY DEFAULT uuidv7(),
    author_id            uuid        NOT NULL REFERENCES note_remote_authors (id) ON DELETE CASCADE,
    -- Its ActivityPub object ID.
    uri                  text        NOT NULL UNIQUE,
    -- The post on its own server.
    url                  text        NOT NULL,
    text                 text        NOT NULL DEFAULT '',
    body                 jsonb       NOT NULL DEFAULT '{}',
    content_warning      boolean     NOT NULL DEFAULT false,
    content_warning_text text        NOT NULL DEFAULT '',
    language             text        NOT NULL DEFAULT '',
    -- It has pictures or videos, which are not fetched: clients link to `url`.
    has_media            boolean     NOT NULL DEFAULT false,
    published_at         timestamptz NOT NULL,
    edited_at            timestamptz,
    removed_at           timestamptz,
    created_at           timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX note_remote_notes_author ON note_remote_notes (author_id, id DESC) WHERE removed_at IS NULL;
