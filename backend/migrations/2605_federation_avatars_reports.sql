-- Accounts on other servers: their avatar, an ID reports name them by, and
-- a moderator's suspension of one account.

-- The avatar's address on its server (never shown as it is: clients get it
-- through the media domain's image proxy). Empty: none.
ALTER TABLE federation_remote_actors ADD COLUMN avatar_url text NOT NULL DEFAULT '';
-- What a report of the account names (SUBJECT_TYPE_REMOTE_ACCOUNT).
ALTER TABLE federation_remote_actors ADD COLUMN id uuid NOT NULL DEFAULT gen_random_uuid();
-- A moderator took the account down (a report acted on): nothing of it is
-- taken any more, and what there was of it went.
ALTER TABLE federation_remote_actors ADD COLUMN suspended_at timestamptz;
