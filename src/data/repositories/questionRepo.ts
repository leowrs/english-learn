import { getDatabase } from '../database';
import { readSqlRow, type SqlRowFromSchema } from './sqlRow';

export interface QuestionRecord {
  readonly id: number;
  readonly questionId: string;
  readonly questionType: string;
  readonly answer: string;
  readonly isCorrect: boolean;
  readonly timeSpentMs: number;
  readonly answeredAt: string;
}

const questionRowSchema = {
  id: 'number',
  question_id: 'string',
  question_type: 'string',
  answer: 'string',
  is_correct: 'number',
  time_spent_ms: 'number',
  answered_at: 'string',
} as const;

const accuracyRowSchema = {
  total: 'number',
  correct: 'nullable-number',
} as const;

type QuestionRow = SqlRowFromSchema<typeof questionRowSchema>;

function readQuestionRow(source: Record<string, unknown>): QuestionRow {
  return readSqlRow(source, questionRowSchema, 'question_history');
}

function mapRow(row: QuestionRow): QuestionRecord {
  return {
    id: row.id,
    questionId: row.question_id,
    questionType: row.question_type,
    answer: row.answer,
    isCorrect: row.is_correct === 1,
    timeSpentMs: row.time_spent_ms,
    answeredAt: row.answered_at,
  };
}

export function recordAnswer(
  record: Omit<QuestionRecord, 'id' | 'answeredAt'>
): void {
  const db = getDatabase();
  db.run(
    `INSERT INTO question_history (question_id, question_type, answer, is_correct, time_spent_ms)
     VALUES (?, ?, ?, ?, ?)`,
    [
      record.questionId,
      record.questionType,
      record.answer,
      record.isCorrect ? 1 : 0,
      record.timeSpentMs,
    ]
  );
}

export function getHistory(questionId: string): readonly QuestionRecord[] {
  const db = getDatabase();
  const stmt = db.prepare(
    'SELECT * FROM question_history WHERE question_id = ? ORDER BY answered_at DESC'
  );
  try {
    stmt.bind([questionId]);
    const results: QuestionRecord[] = [];
    while (stmt.step()) {
      results.push(mapRow(readQuestionRow(stmt.getAsObject())));
    }
    return results;
  } finally {
    stmt.free();
  }
}

export function getRecentHistory(limit: number): readonly QuestionRecord[] {
  const db = getDatabase();
  const stmt = db.prepare(
    'SELECT * FROM question_history ORDER BY answered_at DESC LIMIT ?'
  );
  try {
    stmt.bind([limit]);
    const results: QuestionRecord[] = [];
    while (stmt.step()) {
      results.push(mapRow(readQuestionRow(stmt.getAsObject())));
    }
    return results;
  } finally {
    stmt.free();
  }
}

export function getAccuracyByType(
  questionType: string
): { total: number; correct: number; accuracy: number } {
  const db = getDatabase();
  const stmt = db.prepare(
    `SELECT COUNT(*) as total,
            SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) as correct
     FROM question_history
     WHERE question_type = ?`
  );
  try {
    stmt.bind([questionType]);
    if (!stmt.step()) {
      return { total: 0, correct: 0, accuracy: 0 };
    }
    const row = readSqlRow(stmt.getAsObject(), accuracyRowSchema, 'question_history accuracy');
    const total = row.total;
    const correct = row.correct ?? 0;
    return {
      total,
      correct,
      accuracy: total > 0 ? correct / total : 0,
    };
  } finally {
    stmt.free();
  }
}
