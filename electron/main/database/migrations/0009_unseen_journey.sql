-- THE UNSEEN: private progress through a Deliverance pathway. One row per pathway; the pathway content ships with the app.
CREATE TABLE IF NOT EXISTS unseen_journey (
  path_id TEXT PRIMARY KEY,                       -- id from the bundled pathway list
  step INTEGER NOT NULL DEFAULT 1,                -- furthest step reached, 1-7
  commitment TEXT,                                -- the reader's own words; sealed when the vault is enabled
  started_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT
);
