import { getDatabase } from '../database';
import { readSqlRow, type SqlRowFromSchema } from './sqlRow';

export interface ChapterProgress {
  readonly chapterId: string;
  readonly chapterNumber: number;
  readonly unlocked: boolean;
  readonly completed: boolean;
  readonly completedAt: string | null;
  readonly currentNodeId: string | null;
}

const chapterRowSchema = {
  chapter_id: 'string',
  chapter_number: 'number',
  unlocked: 'number',
  completed: 'number',
  completed_at: 'nullable-string',
  current_node_id: 'nullable-string',
} as const;

type ChapterRow = SqlRowFromSchema<typeof chapterRowSchema>;

function readChapterRow(source: Record<string, unknown>): ChapterRow {
  return readSqlRow(source, chapterRowSchema, 'chapter_progress');
}

function mapRow(row: ChapterRow): ChapterProgress {
  return {
    chapterId: row.chapter_id,
    chapterNumber: row.chapter_number,
    unlocked: row.unlocked === 1,
    completed: row.completed === 1,
    completedAt: row.completed_at ?? null,
    currentNodeId: row.current_node_id ?? null,
  };
}

export function getChapter(chapterId: string): ChapterProgress | null {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM chapter_progress WHERE chapter_id = ?');
  try {
    stmt.bind([chapterId]);
    if (!stmt.step()) {
      return null;
    }
    return mapRow(readChapterRow(stmt.getAsObject()));
  } finally {
    stmt.free();
  }
}

export function getAllChapters(): readonly ChapterProgress[] {
  const db = getDatabase();
  const stmt = db.prepare(
    'SELECT * FROM chapter_progress ORDER BY chapter_number ASC'
  );
  try {
    const results: ChapterProgress[] = [];
    while (stmt.step()) {
      results.push(mapRow(readChapterRow(stmt.getAsObject())));
    }
    return results;
  } finally {
    stmt.free();
  }
}

export function unlockChapter(
  chapterId: string,
  chapterNumber: number
): void {
  const db = getDatabase();
  db.run(
    `INSERT INTO chapter_progress (chapter_id, chapter_number, unlocked)
     VALUES (?, ?, 1)
     ON CONFLICT(chapter_id) DO UPDATE SET unlocked = 1`,
    [chapterId, chapterNumber]
  );
}

export function updateChapterProgress(
  chapterId: string,
  updates: Partial<Pick<ChapterProgress, 'completed' | 'completedAt' | 'currentNodeId'>>
): void {
  const db = getDatabase();

  const existing = getChapter(chapterId);
  if (existing === null) {
    throw new Error(`Chapter not found: ${chapterId}`);
  }

  const columnMap: Record<string, string> = {
    completed: 'completed',
    completedAt: 'completed_at',
    currentNodeId: 'current_node_id',
  };

  const setClauses: string[] = [];
  const values: (string | number | null)[] = [];

  for (const [key, value] of Object.entries(updates)) {
    const column = columnMap[key];
    if (column !== undefined) {
      if (key === 'completed') {
        setClauses.push(`${column} = ?`);
        values.push(value ? 1 : 0);
      } else {
        setClauses.push(`${column} = ?`);
        values.push(value as string | null);
      }
    }
  }

  if (setClauses.length > 0) {
    values.push(chapterId);
    db.run(
      `UPDATE chapter_progress SET ${setClauses.join(', ')} WHERE chapter_id = ?`,
      values
    );
  }
}
