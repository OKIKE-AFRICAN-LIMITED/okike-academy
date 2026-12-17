-- Hands-on lab results (Turso / SQLite).
-- For reference only: the app creates this table by itself on start-up
-- (initSchema in src/lib/db.ts), so nobody needs to run this by hand.

CREATE TABLE IF NOT EXISTS lab_progress (
  user_id TEXT NOT NULL,          -- Supabase user id
  lab_id TEXT NOT NULL,           -- e.g. 'subnet-drills' (src/lib/labs/catalog.ts)
  course_id TEXT NOT NULL,
  best_score INTEGER NOT NULL DEFAULT 0,
  max_score INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  passed_at TEXT,                 -- first time the learner reached the pass mark (70%)
  last_attempt_at TEXT NOT NULL,
  PRIMARY KEY (user_id, lab_id)
);

CREATE INDEX IF NOT EXISTS idx_lab_progress_user_course ON lab_progress (user_id, course_id);
