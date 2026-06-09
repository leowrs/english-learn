import { getDatabase } from '../database';
import { readSqlRow, type SqlRowFromSchema } from './sqlRow';

export interface DailyProgress {
  readonly id: number;
  readonly date: string;
  readonly wordsReviewed: number;
  readonly wordsCorrect: number;
  readonly questionsAnswered: number;
  readonly questionsCorrect: number;
  readonly xpEarned: number;
  readonly timeSpentMinutes: number;
  readonly questsCompleted: number;
}

const progressRowSchema = {
  id: 'number',
  date: 'string',
  words_reviewed: 'number',
  words_correct: 'number',
  questions_answered: 'number',
  questions_correct: 'number',
  xp_earned: 'number',
  time_spent_minutes: 'number',
  quests_completed: 'number',
} as const;

type ProgressRow = SqlRowFromSchema<typeof progressRowSchema>;

function readProgressRow(source: Record<string, unknown>): ProgressRow {
  return readSqlRow(source, progressRowSchema, 'daily_progress');
}

function mapRow(row: ProgressRow): DailyProgress {
  return {
    id: row.id,
    date: row.date,
    wordsReviewed: row.words_reviewed,
    wordsCorrect: row.words_correct,
    questionsAnswered: row.questions_answered,
    questionsCorrect: row.questions_correct,
    xpEarned: row.xp_earned,
    timeSpentMinutes: row.time_spent_minutes,
    questsCompleted: row.quests_completed,
  };
}

export function getTodayProgress(today: string): DailyProgress | null {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM daily_progress WHERE date = ?');
  try {
    stmt.bind([today]);
    if (!stmt.step()) {
      return null;
    }
    return mapRow(readProgressRow(stmt.getAsObject()));
  } finally {
    stmt.free();
  }
}

export function upsertDailyProgress(
  today: string,
  updates: Partial<Omit<DailyProgress, 'id' | 'date'>>
): void {
  const db = getDatabase();

  db.run('INSERT OR IGNORE INTO daily_progress (date) VALUES (?)', [today]);

  const columnMap: Record<string, string> = {
    wordsReviewed: 'words_reviewed',
    wordsCorrect: 'words_correct',
    questionsAnswered: 'questions_answered',
    questionsCorrect: 'questions_correct',
    xpEarned: 'xp_earned',
    timeSpentMinutes: 'time_spent_minutes',
    questsCompleted: 'quests_completed',
  };

  const setClauses: string[] = [];
  const values: (string | number)[] = [];

  for (const [key, value] of Object.entries(updates)) {
    const column = columnMap[key];
    if (column !== undefined && value !== undefined) {
      setClauses.push(`${column} = ?`);
      values.push(value as number);
    }
  }

  if (setClauses.length > 0) {
    values.push(today);
    db.run(
      `UPDATE daily_progress SET ${setClauses.join(', ')} WHERE date = ?`,
      values
    );
  }
}

export function incrementProgress(
  today: string,
  field: keyof Omit<DailyProgress, 'id' | 'date'>,
  amount: number
): void {
  const db = getDatabase();

  const fieldToColumn: Record<string, string> = {
    wordsReviewed: 'words_reviewed',
    wordsCorrect: 'words_correct',
    questionsAnswered: 'questions_answered',
    questionsCorrect: 'questions_correct',
    xpEarned: 'xp_earned',
    timeSpentMinutes: 'time_spent_minutes',
    questsCompleted: 'quests_completed',
  };

  const column = fieldToColumn[field];
  if (column === undefined) {
    throw new Error(`Invalid progress field: ${String(field)}`);
  }

  db.run('INSERT OR IGNORE INTO daily_progress (date) VALUES (?)', [today]);
  db.run(
    `UPDATE daily_progress SET ${column} = ${column} + ? WHERE date = ?`,
    [amount, today]
  );
}

export function getProgressRange(
  startDate: string,
  endDate: string
): readonly DailyProgress[] {
  const db = getDatabase();
  const stmt = db.prepare(
    'SELECT * FROM daily_progress WHERE date >= ? AND date <= ? ORDER BY date ASC'
  );
  try {
    stmt.bind([startDate, endDate]);
    const results: DailyProgress[] = [];
    while (stmt.step()) {
      results.push(mapRow(readProgressRow(stmt.getAsObject())));
    }
    return results;
  } finally {
    stmt.free();
  }
}
