export type SqlValueKind = 'string' | 'number' | 'nullable-string' | 'nullable-number';
export type SqlRowSchema = Readonly<Record<string, SqlValueKind>>;

type SqlRowValue<K extends SqlValueKind> = K extends 'number'
  ? number
  : K extends 'nullable-number'
    ? number | null
  : K extends 'nullable-string'
    ? string | null
    : string;

export type SqlRowFromSchema<TSchema extends SqlRowSchema> = {
  readonly [K in keyof TSchema]: SqlRowValue<TSchema[K]>;
};

function isValidSqlValue(value: unknown, kind: SqlValueKind): boolean {
  if (kind === 'number') {
    return typeof value === 'number';
  }
  if (kind === 'nullable-number') {
    return typeof value === 'number' || value === null;
  }
  if (kind === 'nullable-string') {
    return typeof value === 'string' || value === null;
  }
  return typeof value === 'string';
}

export function readSqlRow<TSchema extends SqlRowSchema>(
  source: Record<string, unknown>,
  schema: TSchema,
  tableName: string,
): SqlRowFromSchema<TSchema> {
  const row: Record<string, unknown> = {};

  for (const [column, kind] of Object.entries(schema)) {
    const value = source[column];
    if (!isValidSqlValue(value, kind)) {
      throw new Error(`Invalid ${tableName} row: expected ${column} to be ${kind}`);
    }
    row[column] = value;
  }

  return row as SqlRowFromSchema<TSchema>;
}
