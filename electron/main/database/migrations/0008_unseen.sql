-- THE UNSEEN: personal layer only. The research content itself ships with the app (src/features/unseen) and is never stored here.
CREATE TABLE IF NOT EXISTS unseen_bookmark (
  id INTEGER PRIMARY KEY,
  entry_id TEXT NOT NULL UNIQUE,                  -- entry or archive-source id from the bundled content
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS unseen_reflection (
  id INTEGER PRIMARY KEY,
  entry_id TEXT,                                  -- NULL = free journal entry
  body TEXT NOT NULL,                             -- sealed when the vault is enabled
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_unseen_reflection_entry ON unseen_reflection(entry_id);
CREATE TABLE IF NOT EXISTS unseen_collection (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,                             -- sealed
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS unseen_collection_item (
  id INTEGER PRIMARY KEY,
  collection_id INTEGER NOT NULL REFERENCES unseen_collection(id) ON DELETE CASCADE,
  entry_id TEXT NOT NULL,
  UNIQUE (collection_id, entry_id)
);
CREATE TABLE IF NOT EXISTS unseen_visit (
  entry_id TEXT PRIMARY KEY,
  visits INTEGER NOT NULL DEFAULT 1,
  last_at TEXT NOT NULL DEFAULT (datetime('now'))
);
