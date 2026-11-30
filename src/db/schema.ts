import type BetterSqlite3 from 'better-sqlite3';

export function initSchema(db: BetterSqlite3.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id          TEXT PRIMARY KEY,      -- secret edit key, only ever returned to the creator
      slug        TEXT UNIQUE NOT NULL,  -- public share id used in links
      title       TEXT NOT NULL,
      code        TEXT NOT NULL,
      created_at  TEXT NOT NULL,
      updated_at  TEXT NOT NULL
    );

    -- Site-wide AI requests per UTC day, so the daily cap survives restarts and deploys.
    CREATE TABLE IF NOT EXISTS ai_daily_usage (
      day    TEXT PRIMARY KEY,           -- UTC date, YYYY-MM-DD
      count  INTEGER NOT NULL
    );

    -- Classrooms: account-free class codes, optional active challenge, and private student gallery.
    CREATE TABLE IF NOT EXISTS classrooms (
      id                TEXT PRIMARY KEY,      -- secret teacher UUID key, only returned on creation
      code              TEXT UNIQUE NOT NULL,  -- 6-char uppercase class code
      name              TEXT NOT NULL,
      challenge_title   TEXT NOT NULL DEFAULT '',
      challenge_goal    TEXT NOT NULL DEFAULT '',
      challenge_starter TEXT NOT NULL DEFAULT '',
      created_at        TEXT NOT NULL,
      updated_at        TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS classroom_submissions (
      id           TEXT PRIMARY KEY,
      class_code   TEXT NOT NULL,
      student_name TEXT NOT NULL,
      title        TEXT NOT NULL,
      code         TEXT NOT NULL,
      created_at   TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_classroom_submissions_code ON classroom_submissions(class_code, created_at DESC);
  `);
}
