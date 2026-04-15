import { getDatabase } from '../database';

export interface VocabCard {
  readonly id: string;
  readonly vocabularyId: string;
  readonly easeFactor: number;
  readonly interval: number;
  readonly repetitions: number;
  readonly nextReviewDate: string;
  readonly lastReviewDate: string | null;
  readonly isLeech: boolean;
  readonly leechCount: number;
  readonly createdAt: string;
}

interface VocabRow {
  readonly id: string;
  readonly vocabulary_id: string;
  readonly ease_factor: number;
  readonly interval: number;
  readonly repetitions: number;
  readonly next_review_date: string;
  readonly last_review_date: string | null;
  readonly is_leech: number;
  readonly leech_count: number;
  readonly created_at: string;
}

function mapRow(row: VocabRow): VocabCard {
  return {
    id: row.id,
    vocabularyId: row.vocabulary_id,
    easeFactor: row.ease_factor,
    interval: row.interval,
    repetitions: row.repetitions,
    nextReviewDate: row.next_review_date,
    lastReviewDate: row.last_review_date ?? null,
    isLeech: row.is_leech === 1,
    leechCount: row.leech_count,
    createdAt: row.created_at,
  };
}

export function getCard(vocabularyId: string): VocabCard | null {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM user_vocabulary WHERE vocabulary_id = ?');
  try {
    stmt.bind([vocabularyId]);
    if (!stmt.step()) {
      return null;
    }
    return mapRow(stmt.getAsObject() as unknown as VocabRow);
  } finally {
    stmt.free();
  }
}

export function upsertCard(card: Omit<VocabCard, 'createdAt'>): void {
  const db = getDatabase();
  db.run(
    `INSERT INTO user_vocabulary (id, vocabulary_id, ease_factor, interval, repetitions, next_review_date, last_review_date, is_leech, leech_count)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(vocabulary_id) DO UPDATE SET
       ease_factor = excluded.ease_factor,
       interval = excluded.interval,
       repetitions = excluded.repetitions,
       next_review_date = excluded.next_review_date,
       last_review_date = excluded.last_review_date,
       is_leech = excluded.is_leech,
       leech_count = excluded.leech_count`,
    [
      card.id,
      card.vocabularyId,
      card.easeFactor,
      card.interval,
      card.repetitions,
      card.nextReviewDate,
      card.lastReviewDate,
      card.isLeech ? 1 : 0,
      card.leechCount,
    ]
  );
}

export function getDueCards(today: string): readonly VocabCard[] {
  const db = getDatabase();
  const stmt = db.prepare(
    'SELECT * FROM user_vocabulary WHERE next_review_date <= ? ORDER BY next_review_date ASC'
  );
  try {
    stmt.bind([today]);
    const results: VocabCard[] = [];
    while (stmt.step()) {
      results.push(mapRow(stmt.getAsObject() as unknown as VocabRow));
    }
    return results;
  } finally {
    stmt.free();
  }
}

export function getLeechCards(): readonly VocabCard[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM user_vocabulary WHERE is_leech = 1');
  try {
    const results: VocabCard[] = [];
    while (stmt.step()) {
      results.push(mapRow(stmt.getAsObject() as unknown as VocabRow));
    }
    return results;
  } finally {
    stmt.free();
  }
}

export function getCardCount(): number {
  const db = getDatabase();
  const results = db.exec('SELECT COUNT(*) as count FROM user_vocabulary');
  if (results.length === 0) {
    return 0;
  }
  return results[0]!.values[0]![0] as number;
}
