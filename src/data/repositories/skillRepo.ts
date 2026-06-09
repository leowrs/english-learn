import { getDatabase } from '../database';
import { readSqlRow, type SqlRowFromSchema } from './sqlRow';

export interface SkillData {
  readonly dimension: string;
  readonly level: number;
  readonly xp: number;
  readonly maxXp: number;
}

const skillRowSchema = {
  dimension: 'string',
  level: 'number',
  xp: 'number',
  max_xp: 'number',
} as const;

type SkillRow = SqlRowFromSchema<typeof skillRowSchema>;

function readSkillRow(source: Record<string, unknown>): SkillRow {
  return readSqlRow(source, skillRowSchema, 'user_skills');
}

function mapRow(row: SkillRow): SkillData {
  return {
    dimension: row.dimension,
    level: row.level,
    xp: row.xp,
    maxXp: row.max_xp,
  };
}

export function getSkill(dimension: string): SkillData | null {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM user_skills WHERE dimension = ?');
  try {
    stmt.bind([dimension]);
    if (!stmt.step()) {
      return null;
    }
    return mapRow(readSkillRow(stmt.getAsObject()));
  } finally {
    stmt.free();
  }
}

export function getAllSkills(): readonly SkillData[] {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM user_skills ORDER BY dimension ASC');
  try {
    const results: SkillData[] = [];
    while (stmt.step()) {
      results.push(mapRow(readSkillRow(stmt.getAsObject())));
    }
    return results;
  } finally {
    stmt.free();
  }
}

export function updateSkill(
  dimension: string,
  updates: Partial<Pick<SkillData, 'level' | 'xp' | 'maxXp'>>
): void {
  const db = getDatabase();

  const existing = getSkill(dimension);
  if (existing === null) {
    throw new Error(`Skill not found: ${dimension}`);
  }

  const columnMap: Record<string, string> = {
    level: 'level',
    xp: 'xp',
    maxXp: 'max_xp',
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
    values.push(dimension);
    db.run(
      `UPDATE user_skills SET ${setClauses.join(', ')} WHERE dimension = ?`,
      values
    );
  }
}
