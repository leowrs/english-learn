export interface Migration {
  readonly name: string;
  readonly up: string;
}

export const migration001InitialSchema: Migration = {
  name: '001_initial_schema',
  up: `
    -- User profile
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY DEFAULT 'default_user',
      name TEXT NOT NULL DEFAULT 'Scholar',
      level INTEGER NOT NULL DEFAULT 1,
      xp INTEGER NOT NULL DEFAULT 0,
      total_xp INTEGER NOT NULL DEFAULT 0,
      streak_days INTEGER NOT NULL DEFAULT 0,
      last_login_date TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- SRS vocabulary tracking (SM-2 parameters)
    CREATE TABLE IF NOT EXISTS user_vocabulary (
      id TEXT PRIMARY KEY,
      vocabulary_id TEXT NOT NULL,
      ease_factor REAL NOT NULL DEFAULT 2.5,
      interval INTEGER NOT NULL DEFAULT 0,
      repetitions INTEGER NOT NULL DEFAULT 0,
      next_review_date TEXT NOT NULL,
      last_review_date TEXT,
      is_leech INTEGER NOT NULL DEFAULT 0,
      leech_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(vocabulary_id)
    );

    -- Question answer history
    CREATE TABLE IF NOT EXISTS question_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id TEXT NOT NULL,
      question_type TEXT NOT NULL,
      answer TEXT NOT NULL,
      is_correct INTEGER NOT NULL,
      time_spent_ms INTEGER NOT NULL,
      answered_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    -- Daily progress tracking
    CREATE TABLE IF NOT EXISTS daily_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      date TEXT NOT NULL UNIQUE,
      words_reviewed INTEGER NOT NULL DEFAULT 0,
      words_correct INTEGER NOT NULL DEFAULT 0,
      questions_answered INTEGER NOT NULL DEFAULT 0,
      questions_correct INTEGER NOT NULL DEFAULT 0,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      time_spent_minutes REAL NOT NULL DEFAULT 0,
      quests_completed INTEGER NOT NULL DEFAULT 0
    );

    -- Six-dimension skill system
    CREATE TABLE IF NOT EXISTS user_skills (
      dimension TEXT PRIMARY KEY,
      level INTEGER NOT NULL DEFAULT 1,
      xp INTEGER NOT NULL DEFAULT 0,
      max_xp INTEGER NOT NULL DEFAULT 100
    );

    -- Chapter progress
    CREATE TABLE IF NOT EXISTS chapter_progress (
      chapter_id TEXT PRIMARY KEY,
      chapter_number INTEGER NOT NULL,
      unlocked INTEGER NOT NULL DEFAULT 0,
      completed INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT,
      current_node_id TEXT
    );

    -- Insert default data
    INSERT OR IGNORE INTO users (id) VALUES ('default_user');
    INSERT OR IGNORE INTO user_skills (dimension) VALUES ('hearing'), ('reading'), ('grammar'), ('lexicon'), ('expression'), ('synthesis');
    INSERT OR IGNORE INTO chapter_progress (chapter_id, chapter_number, unlocked) VALUES ('chapter-01', 1, 1);
  `,
};
