import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import { migration001InitialSchema, type Migration } from './migrations/001_initial_schema';

let db: Database | null = null;
let sqlInstance: SqlJsStatic | null = null;

const migrations: readonly Migration[] = [
  migration001InitialSchema,
];

function ensureMigrationsTable(database: Database): void {
  database.run(`
    CREATE TABLE IF NOT EXISTS _migrations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

function getAppliedMigrations(database: Database): ReadonlySet<string> {
  const results = database.exec('SELECT name FROM _migrations');
  if (results.length === 0) {
    return new Set();
  }
  const names = results[0]!.values.map((row) => row[0] as string);
  return new Set(names);
}

function runMigrations(database: Database): void {
  ensureMigrationsTable(database);
  const applied = getAppliedMigrations(database);

  for (const migration of migrations) {
    if (!applied.has(migration.name)) {
      database.run(migration.up);
      database.run(
        'INSERT INTO _migrations (name) VALUES (?)',
        [migration.name],
      );
    }
  }
}

export async function initDatabase(existingData?: Uint8Array): Promise<Database> {
  if (sqlInstance === null) {
    const isNode = typeof process !== 'undefined'
      && process.versions != null
      && process.versions.node != null;
    sqlInstance = isNode
      ? await initSqlJs()
      : await initSqlJs({
          locateFile: (file: string) => `https://sql.js.org/dist/${file}`,
        });
  }
  if (db !== null) {
    db.close();
  }
  db = existingData
    ? new sqlInstance.Database(existingData)
    : new sqlInstance.Database();
  runMigrations(db);
  return db;
}

export function getDatabase(): Database {
  if (db === null) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

export function closeDatabase(): void {
  if (db !== null) {
    db.close();
    db = null;
  }
}

export function exportDatabase(): Uint8Array {
  const database = getDatabase();
  return database.export();
}

export function importDatabase(data: Uint8Array): void {
  if (sqlInstance === null) {
    throw new Error('SQL.js not initialized. Call initDatabase() first to load the WASM module.');
  }
  if (db !== null) {
    db.close();
  }
  db = new sqlInstance.Database(data);
  runMigrations(db);
}
