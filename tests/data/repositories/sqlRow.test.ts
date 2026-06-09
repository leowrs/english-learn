import { describe, expect, it } from 'vitest';

import { readSqlRow } from '../../../src/data/repositories/sqlRow';

describe('readSqlRow', () => {
  it('returns a typed row when all fields match the schema', () => {
    const row = readSqlRow(
      {
        id: 7,
        name: 'Shen He',
        completed_at: null,
        unlocked: 1,
      },
      {
        id: 'number',
        name: 'string',
        completed_at: 'nullable-string',
        unlocked: 'number',
      },
      'chapter_progress',
    );

    expect(row).toEqual({
      id: 7,
      name: 'Shen He',
      completed_at: null,
      unlocked: 1,
    });
  });

  it('returns only schema-declared fields when the source row has extra columns', () => {
    const row = readSqlRow(
      {
        id: 7,
        name: 'Shen He',
        ignored_column: 'extra',
      },
      {
        id: 'number',
        name: 'string',
      },
      'users',
    );

    expect(row).toEqual({
      id: 7,
      name: 'Shen He',
    });
    expect(Object.keys(row)).toEqual(['id', 'name']);
  });

  it('throws with table and column context when a required field is missing', () => {
    expect(() =>
      readSqlRow(
        { id: 1 },
        {
          id: 'number',
          name: 'string',
        },
        'users',
      ),
    ).toThrow('Invalid users row: expected name to be string');
  });

  it('throws with table and column context when a field has the wrong type', () => {
    expect(() =>
      readSqlRow(
        { id: '1', name: 'Shen He' },
        {
          id: 'number',
          name: 'string',
        },
        'users',
      ),
    ).toThrow('Invalid users row: expected id to be number');
  });

  it('accepts strings for nullable-string fields', () => {
    const row = readSqlRow(
      { completed_at: '2026-06-08T12:00:00.000Z' },
      { completed_at: 'nullable-string' },
      'chapter_progress',
    );

    expect(row.completed_at).toBe('2026-06-08T12:00:00.000Z');
  });

  it('accepts null for nullable-number fields', () => {
    const row = readSqlRow(
      { correct: null },
      { correct: 'nullable-number' },
      'question_history accuracy',
    );

    expect(row.correct).toBeNull();
  });
});
