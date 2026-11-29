-- Following accounts on other servers, and the IDs other servers know an
-- account by.

-- Other servers know an account by this ID, never by its account ID
-- (docs/agents/rules.md: third parties get no user IDs). Its actor is
-- `/ap/users/<actor_id>`.
ALTER TABLE federation_accounts ADD COLUMN actor_id uuid NOT NULL DEFAULT gen_random_uuid();

-- What an actor says about itself beyond its name: its profile text as
-- plain text, and whether it is automated.
ALTER TABLE federation_remote_actors ADD COLUMN summary text NOT NULL DEFAULT '';
ALTER TABLE federation_remote_actors ADD COLUMN bot boolean NOT NULL DEFAULT false;

-- Accounts on other servers an account here follows: `pending` until their
-- server accepts the Follow, then `accepted`. Their posts are taken only
-- while someone here has an accepted follow of them.
CREATE TABLE federation_following (
    id          uuid PRIMARY KEY DEFAULT uuidv7(),
    user_id     uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    actor_uri   text        NOT NULL REFERENCES federation_remote_actors (uri) ON DELETE CASCADE,
    -- Our `Follow` activity's ID: what their Accept or Reject refers to.
    follow_id   text        NOT NULL UNIQUE,
    state       text        NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'accepted')),
    created_at  timestamptz NOT NULL DEFAULT now(),
    accepted_at timestamptz,
    UNIQUE (user_id, actor_uri)
);

CREATE INDEX federation_following_actor ON federation_following (actor_uri, state);

-- Accounts on other servers that blocked an account here (their `Block`):
-- neither follows the other until they lift it (`Undo(Block)`).
CREATE TABLE federation_blocked_by (
    user_id    uuid        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    actor_uri  text        NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, actor_uri)
);
