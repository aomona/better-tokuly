-- Who a forwarded message was originally written by, for AI consent. A copy
-- still shows whoever forwarded it; this column is internal. Copies made
-- before it existed have NULL and stay out of AI context rather than guessing.
ALTER TABLE chat_messages
    ADD COLUMN forwarded_sender_id uuid REFERENCES users (id) ON DELETE SET NULL;

-- Whose words formed a bot answer's prompt. NULL only on rows written before
-- this column: their provenance is unknown, so they stay out of later AI
-- context. An empty array means a fixed answer written without anyone's words.
ALTER TABLE chat_bot_replies
    ADD COLUMN source_user_ids uuid[];
