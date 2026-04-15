import { getDatabase } from '../database';

export interface UserData {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  readonly xp: number;
  readonly totalXp: number;
  readonly streakDays: number;
  readonly lastLoginDate: string | null;
  readonly createdAt: string;
}

interface UserRow {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  readonly xp: number;
  readonly total_xp: number;
  readonly streak_days: number;
  readonly last_login_date: string | null;
  readonly created_at: string;
}

function mapRow(row: UserRow): UserData {
  return {
    id: row.id,
    name: row.name,
    level: row.level,
    xp: row.xp,
    totalXp: row.total_xp,
    streakDays: row.streak_days,
    lastLoginDate: row.last_login_date ?? null,
    createdAt: row.created_at,
  };
}

export function getUser(id: string = 'default_user'): UserData | null {
  const db = getDatabase();
  const stmt = db.prepare('SELECT * FROM users WHERE id = ?');
  try {
    stmt.bind([id]);
    if (!stmt.step()) {
      return null;
    }
    return mapRow(stmt.getAsObject() as unknown as UserRow);
  } finally {
    stmt.free();
  }
}

export function updateUser(
  id: string,
  updates: Partial<Pick<UserData, 'name' | 'level' | 'xp' | 'totalXp' | 'streakDays' | 'lastLoginDate'>>
): UserData {
  const db = getDatabase();

  const columnMap: Record<string, string> = {
    name: 'name',
    level: 'level',
    xp: 'xp',
    totalXp: 'total_xp',
    streakDays: 'streak_days',
    lastLoginDate: 'last_login_date',
  };

  const setClauses: string[] = [];
  const values: (string | number | null)[] = [];

  for (const [key, value] of Object.entries(updates)) {
    const column = columnMap[key];
    if (column !== undefined) {
      setClauses.push(`${column} = ?`);
      values.push(value as string | number | null);
    }
  }

  if (setClauses.length === 0) {
    const existing = getUser(id);
    if (existing === null) {
      throw new Error(`User not found: ${id}`);
    }
    return existing;
  }

  values.push(id);
  db.run(
    `UPDATE users SET ${setClauses.join(', ')} WHERE id = ?`,
    values
  );

  const updated = getUser(id);
  if (updated === null) {
    throw new Error(`User not found: ${id}`);
  }
  return updated;
}
