import { describe, it, expect, afterEach } from 'vitest';
import {
  initDatabase,
  getDatabase,
  closeDatabase,
  exportDatabase,
  importDatabase,
} from '../../src/data/database';
import type { Database } from 'sql.js';

function getTableNames(database: Database): readonly string[] {
  const result = database.exec(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  );
  if (result.length === 0) return [];
  return result[0]!.values.map((row) => row[0] as string);
}

function getColumnNames(database: Database, table: string): readonly string[] {
  const result = database.exec(`PRAGMA table_info(${table})`);
  if (result.length === 0) return [];
  return result[0]!.values.map((row) => row[1] as string);
}

describe('Database', () => {
  afterEach(() => {
    closeDatabase();
  });

  describe('initDatabase', () => {
    it('should create all required tables', async () => {
      const db = await initDatabase();
      const tables = getTableNames(db);

      expect(tables).toContain('users');
      expect(tables).toContain('user_vocabulary');
      expect(tables).toContain('question_history');
      expect(tables).toContain('daily_progress');
      expect(tables).toContain('user_skills');
      expect(tables).toContain('chapter_progress');
      expect(tables).toContain('_migrations');
    });

    it('should create users table with correct columns', async () => {
      const db = await initDatabase();
      const columns = getColumnNames(db, 'users');

      expect(columns).toEqual([
        'id', 'name', 'level', 'xp', 'total_xp',
        'streak_days', 'last_login_date', 'created_at',
      ]);
    });

    it('should create user_vocabulary table with correct columns', async () => {
      const db = await initDatabase();
      const columns = getColumnNames(db, 'user_vocabulary');

      expect(columns).toEqual([
        'id', 'vocabulary_id', 'ease_factor', 'interval',
        'repetitions', 'next_review_date', 'last_review_date',
        'is_leech', 'leech_count', 'created_at',
      ]);
    });

    it('should create question_history table with correct columns', async () => {
      const db = await initDatabase();
      const columns = getColumnNames(db, 'question_history');

      expect(columns).toEqual([
        'id', 'question_id', 'question_type', 'answer',
        'is_correct', 'time_spent_ms', 'answered_at',
      ]);
    });

    it('should create daily_progress table with correct columns', async () => {
      const db = await initDatabase();
      const columns = getColumnNames(db, 'daily_progress');

      expect(columns).toEqual([
        'id', 'date', 'words_reviewed', 'words_correct',
        'questions_answered', 'questions_correct', 'xp_earned',
        'time_spent_minutes', 'quests_completed',
      ]);
    });

    it('should create user_skills table with correct columns', async () => {
      const db = await initDatabase();
      const columns = getColumnNames(db, 'user_skills');

      expect(columns).toEqual(['dimension', 'level', 'xp', 'max_xp']);
    });

    it('should create chapter_progress table with correct columns', async () => {
      const db = await initDatabase();
      const columns = getColumnNames(db, 'chapter_progress');

      expect(columns).toEqual([
        'chapter_id', 'chapter_number', 'unlocked',
        'completed', 'completed_at', 'current_node_id',
      ]);
    });
  });

  describe('default data', () => {
    it('should insert the default user', async () => {
      const db = await initDatabase();
      const result = db.exec("SELECT id, name, level FROM users WHERE id = 'default_user'");

      expect(result.length).toBe(1);
      expect(result[0]!.values[0]).toEqual(['default_user', 'Scholar', 1]);
    });

    it('should insert all 6 skill dimensions', async () => {
      const db = await initDatabase();
      const result = db.exec('SELECT dimension FROM user_skills ORDER BY dimension');

      expect(result.length).toBe(1);
      const dimensions = result[0]!.values.map((row) => row[0] as string);
      expect(dimensions).toEqual([
        'expression', 'grammar', 'hearing', 'lexicon', 'reading', 'synthesis',
      ]);
    });

    it('should insert chapter 1 as unlocked', async () => {
      const db = await initDatabase();
      const result = db.exec(
        "SELECT chapter_id, chapter_number, unlocked FROM chapter_progress WHERE chapter_id = 'chapter-01'"
      );

      expect(result.length).toBe(1);
      expect(result[0]!.values[0]).toEqual(['chapter-01', 1, 1]);
    });
  });

  describe('getDatabase', () => {
    it('should throw if database is not initialized', () => {
      expect(() => getDatabase()).toThrow('Database not initialized');
    });

    it('should return the database after initialization', async () => {
      await initDatabase();
      const db = getDatabase();
      expect(db).toBeDefined();
    });
  });

  describe('export/import round-trip', () => {
    it('should preserve data through export and import via initDatabase', async () => {
      const db = await initDatabase();
      db.run(
        "UPDATE users SET name = 'TestUser', level = 5, xp = 1234 WHERE id = 'default_user'"
      );

      const exported = exportDatabase();
      expect(exported).toBeInstanceOf(Uint8Array);
      expect(exported.length).toBeGreaterThan(0);

      closeDatabase();
      await initDatabase(exported);
      const restored = getDatabase();

      const result = restored.exec(
        "SELECT name, level, xp FROM users WHERE id = 'default_user'"
      );
      expect(result[0]!.values[0]).toEqual(['TestUser', 5, 1234]);
    });

    it('should preserve data through synchronous importDatabase', async () => {
      await initDatabase();
      const db = getDatabase();
      db.run(
        "UPDATE users SET name = 'SyncTest', level = 10 WHERE id = 'default_user'"
      );

      const exported = exportDatabase();
      closeDatabase();

      await initDatabase();
      importDatabase(exported);
      const restored = getDatabase();

      const result = restored.exec(
        "SELECT name, level FROM users WHERE id = 'default_user'"
      );
      expect(result[0]!.values[0]).toEqual(['SyncTest', 10]);
    });
  });

  describe('migration idempotency', () => {
    it('should not error when running initDatabase twice', async () => {
      await initDatabase();

      await initDatabase();
      const db2 = getDatabase();
      const tables = getTableNames(db2);
      expect(tables).toContain('users');
      expect(tables).toContain('_migrations');
    });

    it('should not duplicate migrations when re-running on same database', async () => {
      await initDatabase();
      const exported = exportDatabase();

      await initDatabase(exported);
      const restored = getDatabase();

      const result = restored.exec('SELECT COUNT(*) FROM _migrations');
      expect(result[0]!.values[0]![0]).toBe(1);
    });

    it('should not duplicate default data when re-running migrations', async () => {
      await initDatabase();
      const exported = exportDatabase();

      await initDatabase(exported);
      const restored = getDatabase();

      const users = restored.exec('SELECT COUNT(*) FROM users');
      expect(users[0]!.values[0]![0]).toBe(1);

      const skills = restored.exec('SELECT COUNT(*) FROM user_skills');
      expect(skills[0]!.values[0]![0]).toBe(6);

      const chapters = restored.exec('SELECT COUNT(*) FROM chapter_progress');
      expect(chapters[0]!.values[0]![0]).toBe(1);
    });
  });

  describe('closeDatabase', () => {
    it('should set database to null after closing', async () => {
      await initDatabase();
      closeDatabase();
      expect(() => getDatabase()).toThrow('Database not initialized');
    });

    it('should not throw when closing without initialization', () => {
      expect(() => closeDatabase()).not.toThrow();
    });
  });
});
