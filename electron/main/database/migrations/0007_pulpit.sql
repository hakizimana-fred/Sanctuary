-- Virtual Pulpit: sermons, services, hymns, audio cache, notes, playback history. Idempotent (IF NOT EXISTS) so a re-run never touches existing data.
CREATE TABLE IF NOT EXISTS sermon (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL DEFAULT 'sermon',            -- sermon | service
  title TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  central_message TEXT NOT NULL DEFAULT '',
  delivery TEXT NOT NULL DEFAULT '',
  voice_id TEXT NOT NULL DEFAULT 'michael',
  speed REAL NOT NULL DEFAULT 1,
  target_minutes INTEGER NOT NULL DEFAULT 30,
  word_count INTEGER NOT NULL DEFAULT 0,
  duration_sec INTEGER NOT NULL DEFAULT 0,        -- estimated from words at the chosen rate until audio exists
  status TEXT NOT NULL DEFAULT 'draft',           -- draft | writing | ready | failed
  progress TEXT NOT NULL DEFAULT '',
  config TEXT NOT NULL DEFAULT '{}',
  research TEXT NOT NULL DEFAULT '{}',
  key_lessons TEXT NOT NULL DEFAULT '[]',
  reflection_questions TEXT NOT NULL DEFAULT '[]',
  validation TEXT NOT NULL DEFAULT '{}',
  model TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sermon_section (
  id INTEGER PRIMARY KEY,
  sermon_id INTEGER NOT NULL REFERENCES sermon(id) ON DELETE CASCADE,
  idx INTEGER NOT NULL,
  kind TEXT NOT NULL,                             -- welcome|prayer|scripture|intro|teaching|example|application|reflection|hymn|closing_prayer|benediction
  heading TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',                  -- the spoken text; scripture sections hold verbatim text from the local Bible
  scripture_ref TEXT,
  hymn_id INTEGER,
  target_words INTEGER NOT NULL DEFAULT 0,
  UNIQUE (sermon_id, idx)
);
CREATE TABLE IF NOT EXISTS sermon_scripture (
  id INTEGER PRIMARY KEY,
  sermon_id INTEGER NOT NULL REFERENCES sermon(id) ON DELETE CASCADE,
  ref TEXT NOT NULL,
  verified INTEGER NOT NULL DEFAULT 1,
  UNIQUE (sermon_id, ref)
);
CREATE TABLE IF NOT EXISTS hymn_collection (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS hymn (
  id INTEGER PRIMARY KEY,
  slug TEXT UNIQUE,                               -- stable key for bundled hymns; NULL for user imports
  title TEXT NOT NULL,
  author TEXT NOT NULL DEFAULT '',
  year INTEGER,
  collection_id TEXT REFERENCES hymn_collection(id),
  themes TEXT NOT NULL DEFAULT '',
  lyrics TEXT NOT NULL DEFAULT '',
  lyrics_license TEXT NOT NULL DEFAULT '',
  audio_path TEXT,                                -- user-imported recording (copied into the app's data folder)
  artist TEXT NOT NULL DEFAULT '',
  album TEXT NOT NULL DEFAULT '',
  duration_sec INTEGER NOT NULL DEFAULT 0,
  audio_license TEXT NOT NULL DEFAULT '',
  favorite INTEGER NOT NULL DEFAULT 0,
  bundled INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS hymn_playlist (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS hymn_playlist_item (
  playlist_id INTEGER NOT NULL REFERENCES hymn_playlist(id) ON DELETE CASCADE,
  hymn_id INTEGER NOT NULL REFERENCES hymn(id) ON DELETE CASCADE,
  pos INTEGER NOT NULL,
  PRIMARY KEY (playlist_id, hymn_id)
);
CREATE TABLE IF NOT EXISTS sermon_hymn (
  sermon_id INTEGER NOT NULL REFERENCES sermon(id) ON DELETE CASCADE,
  section_id INTEGER REFERENCES sermon_section(id) ON DELETE CASCADE,
  hymn_id INTEGER NOT NULL REFERENCES hymn(id) ON DELETE CASCADE,
  suggested INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (sermon_id, hymn_id)
);
CREATE TABLE IF NOT EXISTS pastor_voice (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, gender TEXT NOT NULL, description TEXT NOT NULL, model TEXT NOT NULL,
  length_scale REAL NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sermon_audio (
  id INTEGER PRIMARY KEY,
  sermon_id INTEGER NOT NULL REFERENCES sermon(id) ON DELETE CASCADE,
  section_id INTEGER NOT NULL REFERENCES sermon_section(id) ON DELETE CASCADE,
  voice_id TEXT NOT NULL, speed REAL NOT NULL, hash TEXT NOT NULL,
  file TEXT NOT NULL, duration_ms INTEGER NOT NULL DEFAULT 0, bytes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (section_id)
);
CREATE TABLE IF NOT EXISTS worship_session (
  id INTEGER PRIMARY KEY, name TEXT NOT NULL, hymn_ids TEXT NOT NULL DEFAULT '[]', minutes INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sunday_service (
  id INTEGER PRIMARY KEY, sermon_id INTEGER REFERENCES sermon(id) ON DELETE SET NULL,
  name TEXT NOT NULL, plan TEXT NOT NULL DEFAULT '[]', minutes INTEGER NOT NULL DEFAULT 60,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sermon_note (
  id INTEGER PRIMARY KEY,
  sermon_id INTEGER NOT NULL REFERENCES sermon(id) ON DELETE CASCADE,
  section_id INTEGER REFERENCES sermon_section(id) ON DELETE SET NULL,
  kind TEXT NOT NULL DEFAULT 'note',              -- note | bookmark
  body TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS playback_history (
  id INTEGER PRIMARY KEY,
  kind TEXT NOT NULL,                             -- sermon | hymn
  sermon_id INTEGER REFERENCES sermon(id) ON DELETE CASCADE,
  hymn_id INTEGER REFERENCES hymn(id) ON DELETE CASCADE,
  seconds INTEGER NOT NULL DEFAULT 0,
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS audio_preference (
  key TEXT PRIMARY KEY, value TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_sermon_section ON sermon_section(sermon_id, idx);
CREATE INDEX IF NOT EXISTS idx_playback_at ON playback_history(at DESC);
CREATE INDEX IF NOT EXISTS idx_hymn_collection ON hymn(collection_id);
