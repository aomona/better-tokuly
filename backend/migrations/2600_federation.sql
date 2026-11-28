-- Federation (ActivityPub): the accounts that take part and their keys,
-- the accounts on other servers that follow them, the notes that were
-- published, and the deliveries to other servers' inboxes.

-- An account that turned federation on. `enabled` false: it was turned off
-- (or the account erased) and other servers are being told; the row goes
-- once nothing is left to deliver.
CREATE TABLE federation_accounts (
    user_id        uuid PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    enabled        boolean     NOT NULL DEFAULT true,
    -- The RSA key deliveries are signed with: PKCS#8 DER, sealed with the
    -- server secret (label `federation/account-key`).
    private_key    bytea       NOT NULL,
    public_key_pem text        NOT NULL,
    key_created_at timestamptz NOT NULL DEFAULT now(),
    disabled_at    timestamptz,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER federation_accounts_updated_at BEFORE UPDATE ON federation_accounts
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- The server's own actor, which signs what it fetches from other servers.
CREATE TABLE federation_instance_key (
    id             smallint PRIMARY KEY CHECK (id = 1),
    -- As `federation_accounts.private_key` (label `federation/instance-key`).
    private_key    bytea       NOT NULL,
    public_key_pem text        NOT NULL,
    created_at     timestamptz NOT NULL DEFAULT now()
);

-- Accounts on other servers, as their documents said when last fetched.
-- Every text here is theirs: shown as plain text, never trusted.
CREATE TABLE federation_remote_actors (
    uri            text PRIMARY KEY,
    host           text        NOT NULL,
    inbox          text        NOT NULL,
    shared_inbox   text,
    key_id         text        NOT NULL,
    public_key_pem text        NOT NULL,
    username       text        NOT NULL DEFAULT '',
    display_name   text        NOT NULL DEFAULT '',
    profile_url    text        NOT NULL DEFAULT '',
    fetched_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX federation_remote_actors_key ON federation_remote_actors (key_id);

-- Accounts on other servers that follow an account here.
CREATE TABLE federation_followers (
    id         uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    actor_uri  text        NOT NULL REFERENCES federation_remote_actors (uri) ON DELETE CASCADE,
    -- The `Follow` activity's ID: what an Accept, a Reject or an Undo refers to.
    follow_id  text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (user_id, actor_uri)
);

CREATE INDEX federation_followers_actor ON federation_followers (actor_uri);

-- Accounts on other servers an account here removed for good: their
-- follows are refused.
CREATE TABLE federation_blocked_actors (
    user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    actor_uri  text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, actor_uri)
);

-- Notes other servers were sent. `published`: a Create went out;
-- `withdrawn`: a Delete went out (the note was deleted, or nobody outside
-- its audience may see it any more), and its URL answers with a Tombstone.
-- `generation` counts the publications, so every Create and Delete has an
-- ID of its own. The note itself is the notes domain's (no foreign key).
CREATE TABLE federation_notes (
    note_id      uuid PRIMARY KEY,
    author_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    state        text        NOT NULL CHECK (state IN ('published', 'withdrawn')),
    generation   integer     NOT NULL DEFAULT 1,
    -- Set when the note itself is gone (not merely withdrawn): it never comes back.
    deleted      boolean     NOT NULL DEFAULT false,
    published_at timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX federation_notes_author ON federation_notes (author_id);

CREATE TRIGGER federation_notes_updated_at BEFORE UPDATE ON federation_notes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- One activity for one inbox. Settled by attempts: each is a
-- `federation.deliver` job; a failed one schedules the next
-- (`next_attempt_at`), and a periodic sweep queues whatever is due.
CREATE TABLE federation_deliveries (
    id              uuid PRIMARY KEY DEFAULT uuidv7(),
    -- The account whose key signs it.
    user_id         uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    -- `create`, `update`, `delete` (a note), `accept`, `reject` (a follow),
    -- `update_actor`, `delete_actor` (the account).
    kind            text        NOT NULL,
    activity_id     text        NOT NULL,
    -- For `create` and `update`: the note and its generation then. Sent
    -- only while the note is still published in that generation.
    note_id         uuid,
    generation      integer,
    inbox           text        NOT NULL,
    activity        jsonb       NOT NULL,
    status          text        NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'retrying', 'delivered', 'failed', 'cancelled')),
    attempt_count   integer     NOT NULL DEFAULT 0,
    last_error      text        NOT NULL DEFAULT '',
    next_attempt_at timestamptz,
    claimed_at      timestamptz,
    created_at      timestamptz NOT NULL DEFAULT now(),
    completed_at    timestamptz,
    UNIQUE (activity_id, inbox)
);

CREATE INDEX federation_deliveries_due ON federation_deliveries (next_attempt_at) WHERE next_attempt_at IS NOT NULL;
CREATE INDEX federation_deliveries_user ON federation_deliveries (user_id, status);
