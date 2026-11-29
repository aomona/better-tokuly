-- Other servers and how staff treat them, the servers people hide for
-- themselves, and what accounts elsewhere did to notes of ours (likes,
-- boosts, replies, mentions).

-- A server the fediverse brought here. `policy`: `none`; `silence` (its
-- posts and interactions reach only people who follow its accounts);
-- `limit` (that, and no new follows either way); `suspend` (nothing from it
-- is taken, nothing is sent to it, what was there of it is gone).
CREATE TABLE federation_instances (
    host              text PRIMARY KEY,
    policy            text        NOT NULL DEFAULT 'none' CHECK (policy IN ('none', 'silence', 'limit', 'suspend')),
    reason            text        NOT NULL DEFAULT '',
    first_seen_at     timestamptz NOT NULL DEFAULT now(),
    last_seen_at      timestamptz NOT NULL DEFAULT now(),
    policy_changed_at timestamptz
);

CREATE INDEX federation_instances_policy ON federation_instances (policy, host) WHERE policy <> 'none';

-- Every change of a server's policy: who, from what to what, why.
CREATE TABLE federation_instance_actions (
    id            uuid PRIMARY KEY DEFAULT uuidv7(),
    host          text        NOT NULL,
    staff_id      uuid        REFERENCES users (id) ON DELETE SET NULL,
    ip            text        NOT NULL DEFAULT '',
    policy_before text        NOT NULL,
    policy_after  text        NOT NULL,
    reason        text        NOT NULL DEFAULT '',
    created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX federation_instance_actions_host ON federation_instance_actions (host, id DESC);

-- Servers one person does not want to see anything from.
CREATE TABLE federation_hidden_hosts (
    user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    host       text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, host)
);

-- What an account elsewhere did to a note of ours (`like`, `announce`,
-- `reply`) or to an account of ours (`mention`). `activity_id`: the Like or
-- Announce, or the post of a reply or mention (what an Undo or Delete names).
CREATE TABLE federation_interactions (
    id          uuid PRIMARY KEY DEFAULT uuidv7(),
    kind        text        NOT NULL CHECK (kind IN ('like', 'announce', 'reply', 'mention')),
    -- The account here it is for, and the note (not for a mention).
    user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    note_id     uuid,
    actor_uri   text        NOT NULL REFERENCES federation_remote_actors (uri) ON DELETE CASCADE,
    activity_id text        NOT NULL,
    -- Where it can be read on its server (a reply or mention).
    url         text        NOT NULL DEFAULT '',
    created_at  timestamptz NOT NULL DEFAULT now(),
    UNIQUE (activity_id, user_id)
);

-- One like and one boost per account and note, however often it is sent.
CREATE UNIQUE INDEX federation_interactions_once ON federation_interactions (kind, note_id, actor_uri)
    WHERE kind IN ('like', 'announce');
CREATE INDEX federation_interactions_note ON federation_interactions (note_id) WHERE note_id IS NOT NULL;
CREATE INDEX federation_interactions_actor ON federation_interactions (actor_uri);
