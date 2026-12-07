-- Columns marked (sealed) hold plaintext, or "enc1:..." when the vault is enabled.
CREATE TABLE recovery_goal (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,            -- sealed
  category TEXT NOT NULL,
  why TEXT,                      -- sealed
  started_at TEXT NOT NULL DEFAULT (date('now')),
  archived INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE replacement_habit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER REFERENCES recovery_goal(id) ON DELETE CASCADE,
  text TEXT NOT NULL             -- sealed
);
CREATE TABLE trigger_entry (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER REFERENCES recovery_goal(id) ON DELETE SET NULL,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  situation TEXT, emotion TEXT, trigger_text TEXT, response TEXT, outcome TEXT, reflection TEXT, -- sealed
  intensity INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE urge_session (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER REFERENCES recovery_goal(id) ON DELETE SET NULL,
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  intensity_start INTEGER, intensity_end INTEGER,
  identified TEXT, action_taken TEXT, reflection TEXT,  -- sealed
  contacted INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE milestone (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  goal_id INTEGER REFERENCES recovery_goal(id) ON DELETE SET NULL,
  title TEXT NOT NULL, note TEXT,                        -- sealed
  at TEXT NOT NULL DEFAULT (date('now'))
);
CREATE TABLE support_contact (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, detail TEXT, role TEXT             -- sealed
);
CREATE TABLE journal_entry (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'daily',
  title TEXT, body TEXT NOT NULL, tags TEXT,             -- sealed
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_journal_date ON journal_entry(date);

CREATE TABLE prayer (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL,
  title TEXT NOT NULL, body TEXT NOT NULL,               -- sealed
  scripture_ref TEXT,
  ai_generated INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE prayer_list (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL); -- sealed
CREATE TABLE prayer_list_item (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  list_id INTEGER NOT NULL REFERENCES prayer_list(id) ON DELETE CASCADE,
  text TEXT NOT NULL,                                    -- sealed
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','ongoing','answered')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE prayer_session (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL CHECK (kind IN ('lectio','silent','heaven-room')),
  minutes INTEGER NOT NULL,
  passage_ref TEXT,
  notes TEXT,                                            -- sealed
  at TEXT NOT NULL DEFAULT (datetime('now'))
);
