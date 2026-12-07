CREATE TABLE department (
  id INTEGER PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, ord INTEGER NOT NULL
);
CREATE TABLE course (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  department_id INTEGER NOT NULL REFERENCES department(id),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  ord INTEGER NOT NULL,
  overview TEXT,
  objectives TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'empty' CHECK (status IN ('empty','imported')),
  is_sample INTEGER NOT NULL DEFAULT 0,
  source TEXT,
  license TEXT,
  imported_at TEXT
);
CREATE TABLE lesson (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL REFERENCES course(id) ON DELETE CASCADE,
  idx INTEGER NOT NULL,
  title TEXT NOT NULL,
  body_md TEXT NOT NULL,
  scripture_refs TEXT NOT NULL DEFAULT '[]',
  historical_context TEXT,
  academic_notes TEXT,
  sources TEXT,
  UNIQUE (course_id, idx)
);
CREATE TABLE lesson_progress (
  course_id INTEGER NOT NULL REFERENCES course(id) ON DELETE CASCADE,
  lesson_idx INTEGER NOT NULL,
  completed_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (course_id, lesson_idx)
);
CREATE TABLE quiz (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL REFERENCES course(id) ON DELETE CASCADE,
  lesson_idx INTEGER,
  kind TEXT NOT NULL CHECK (kind IN ('quiz','exam')),
  title TEXT NOT NULL,
  origin TEXT NOT NULL DEFAULT 'imported' CHECK (origin IN ('imported','ai'))
);
CREATE TABLE quiz_question (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id INTEGER NOT NULL REFERENCES quiz(id) ON DELETE CASCADE,
  prompt TEXT NOT NULL,
  choices TEXT NOT NULL,
  answer_idx INTEGER NOT NULL,
  explanation TEXT
);
CREATE TABLE quiz_attempt (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id INTEGER NOT NULL REFERENCES quiz(id) ON DELETE CASCADE,
  score INTEGER NOT NULL, total INTEGER NOT NULL,
  taken_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE flashcard (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL REFERENCES course(id) ON DELETE CASCADE,
  front TEXT NOT NULL, back TEXT NOT NULL,
  origin TEXT NOT NULL DEFAULT 'imported',
  ease REAL NOT NULL DEFAULT 2.5,
  interval_days INTEGER NOT NULL DEFAULT 0,
  due_at TEXT NOT NULL DEFAULT (date('now')),
  reps INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE assignment (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  course_id INTEGER NOT NULL REFERENCES course(id) ON DELETE CASCADE,
  title TEXT NOT NULL, prompt TEXT NOT NULL,
  response_md TEXT NOT NULL DEFAULT '',
  done INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE course_note (
  course_id INTEGER PRIMARY KEY REFERENCES course(id) ON DELETE CASCADE,
  body TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
