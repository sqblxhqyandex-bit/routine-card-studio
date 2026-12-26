-- Rebuild shipsite_contact_messages in the platform shape:
-- id "msg_" + 16 hex, path, payload JSON, created_at ISO time.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages_v2 (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT
);

INSERT OR IGNORE INTO shipsite_contact_messages_v2(id, path, payload, created_at)
  SELECT 'msg_' || substr(replace(lower(hex(randomblob(8))), '-', ''), 1, 16),
         '/contact/',
         json_object('name', '', 'email', email, 'message', message, 'topic', topic),
         strftime('%Y-%m-%dT%H:%M:%fZ', created_at / 1000, 'unixepoch')
  FROM shipsite_contact_messages;

DROP TABLE shipsite_contact_messages;
ALTER TABLE shipsite_contact_messages_v2 RENAME TO shipsite_contact_messages;
