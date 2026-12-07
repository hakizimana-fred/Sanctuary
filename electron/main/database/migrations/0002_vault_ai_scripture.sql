CREATE TABLE vault_meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  salt TEXT NOT NULL,
  verifier TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- scope: discernment | tutor | scripture | library | recovery | general. 'recovery' messages are sealed when the vault is on.
CREATE TABLE ai_conversation (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scope TEXT NOT NULL,
  scope_key TEXT,
  profile TEXT NOT NULL,
  title TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_conv_scope ON ai_conversation(scope, scope_key);

CREATE TABLE ai_message (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  conversation_id INTEGER NOT NULL REFERENCES ai_conversation(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content TEXT NOT NULL,
  model TEXT,
  tokens_per_sec REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_msg_conv ON ai_message(conversation_id);

CREATE TABLE bible_translation (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  abbr TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  license TEXT NOT NULL,
  is_sample INTEGER NOT NULL DEFAULT 0,
  imported_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE bible_verse (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  translation_id INTEGER NOT NULL REFERENCES bible_translation(id) ON DELETE CASCADE,
  book INTEGER NOT NULL,
  chapter INTEGER NOT NULL,
  verse INTEGER NOT NULL,
  text TEXT NOT NULL,
  UNIQUE (translation_id, book, chapter, verse)
);
CREATE VIRTUAL TABLE bible_verse_fts USING fts5(text, content='bible_verse', content_rowid='id', tokenize='porter unicode61');
CREATE TRIGGER bible_verse_ai AFTER INSERT ON bible_verse BEGIN INSERT INTO bible_verse_fts(rowid, text) VALUES (new.id, new.text); END;
CREATE TRIGGER bible_verse_ad AFTER DELETE ON bible_verse BEGIN INSERT INTO bible_verse_fts(bible_verse_fts, rowid, text) VALUES ('delete', old.id, old.text); END;

CREATE TABLE cross_reference (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  book INTEGER NOT NULL, chapter INTEGER NOT NULL, verse INTEGER NOT NULL,
  to_book INTEGER NOT NULL, to_chapter INTEGER NOT NULL, to_vstart INTEGER NOT NULL, to_vend INTEGER NOT NULL,
  votes INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_xref ON cross_reference(book, chapter, verse);

-- Generic user marks on Scripture verses or library chunks. kind: bookmark | highlight | note
CREATE TABLE annotation (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  target_type TEXT NOT NULL CHECK (target_type IN ('verse','chunk')),
  target_ref TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('bookmark','highlight','note')),
  color TEXT,
  body TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_annotation ON annotation(target_type, target_ref);

CREATE TABLE reading_plan (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  days TEXT NOT NULL,          -- JSON: array of arrays of {book, chapter}
  start_date TEXT NOT NULL DEFAULT (date('now'))
);
CREATE TABLE reading_plan_progress (
  plan_id INTEGER NOT NULL REFERENCES reading_plan(id) ON DELETE CASCADE,
  day_index INTEGER NOT NULL,
  completed_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (plan_id, day_index)
);
CREATE TABLE reading_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  book INTEGER NOT NULL, chapter INTEGER NOT NULL,
  read_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE lexicon_entry (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  strongs TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('hebrew','greek','aramaic')),
  lemma TEXT NOT NULL,
  transliteration TEXT,
  pronunciation TEXT,
  definition TEXT NOT NULL,
  derivation TEXT,
  source TEXT NOT NULL,
  license TEXT NOT NULL,
  UNIQUE (source, strongs)
);
CREATE INDEX idx_lex ON lexicon_entry(strongs);

CREATE TABLE practice_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('scripture','prayer','contemplation','learning','journaling','recovery','charity','accountability')),
  minutes INTEGER NOT NULL DEFAULT 0,
  ref TEXT,
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_practice_at ON practice_log(at);
