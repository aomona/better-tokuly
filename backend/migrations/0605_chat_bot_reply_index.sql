-- no-transaction
-- A bot answer's provenance is found by the answer message whenever the bot
-- builds a later prompt (0604).
CREATE INDEX CONCURRENTLY IF NOT EXISTS chat_bot_replies_reply_message ON chat_bot_replies (reply_message_id)
    WHERE reply_message_id IS NOT NULL;
