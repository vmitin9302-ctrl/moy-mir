-- Older clients do not send a key. Each acknowledged send from a new client
-- has a distinct key, even when the same person intentionally repeats a phrase.
ALTER TABLE private_messages ADD COLUMN request_id uuid;
CREATE UNIQUE INDEX private_message_request
  ON private_messages(sender, request_id) WHERE request_id IS NOT NULL;
GRANT INSERT(request_id) ON private_messages TO @runtime;
