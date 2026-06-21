-- SlowRoads Database Schema
-- SQLite via better-sqlite3

CREATE TABLE IF NOT EXISTS sessions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  seed        INTEGER NOT NULL,
  biome       TEXT    NOT NULL,
  car         TEXT    NOT NULL,
  distance    REAL    NOT NULL DEFAULT 0,
  duration    REAL    NOT NULL DEFAULT 0,
  max_speed   REAL    NOT NULL DEFAULT 0,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS leaderboard (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nickname    TEXT    NOT NULL,
  biome       TEXT    NOT NULL,
  distance    REAL    NOT NULL,
  max_speed   REAL    NOT NULL,
  car         TEXT    NOT NULL,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_leaderboard_distance ON leaderboard(distance DESC);
CREATE INDEX IF NOT EXISTS idx_sessions_created ON sessions(created_at DESC);
