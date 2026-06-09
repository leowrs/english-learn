/**
 * Tests for the adaptive difficulty engine.
 */

import { describe, it, expect } from 'vitest';
import {
  calculateAccuracy,
  calculateWeightedAccuracy,
  computeTargetDifficulty,
  recommendDifficulty,
  filterByDifficulty,
  calculateTagAccuracy,
  type PerformanceRecord,
} from '../../../src/systems/adaptive/difficultyEngine';

function makeRecord(isCorrect: boolean, difficulty: number, tags?: string[]): PerformanceRecord {
  return { isCorrect, difficulty, timestamp: Date.now(), tags };
}

describe('calculateAccuracy', () => {
  it('returns 0 for empty records', () => {
    expect(calculateAccuracy([])).toBe(0);
  });

  it('returns 1.0 for all correct', () => {
    const records = [makeRecord(true, 3), makeRecord(true, 3), makeRecord(true, 3)];
    expect(calculateAccuracy(records)).toBe(1);
  });

  it('returns 0 for all incorrect', () => {
    const records = [makeRecord(false, 3), makeRecord(false, 3)];
    expect(calculateAccuracy(records)).toBe(0);
  });

  it('calculates correct ratio', () => {
    const records = [
      makeRecord(true, 3),
      makeRecord(false, 3),
      makeRecord(true, 3),
      makeRecord(false, 3),
    ];
    expect(calculateAccuracy(records)).toBe(0.5);
  });

  it('respects window parameter', () => {
    const records = [
      makeRecord(false, 3),
      makeRecord(false, 3),
      makeRecord(true, 3),
      makeRecord(true, 3),
    ];
    // Window of 2 = last 2 records, both correct
    expect(calculateAccuracy(records, 2)).toBe(1);
  });

  it('normalizes malformed window sizes before calculating accuracy', () => {
    const records = [
      makeRecord(false, 3),
      makeRecord(true, 3),
      makeRecord(true, 3),
    ];

    expect(calculateAccuracy(records, 0)).toBe(2 / 3);
    expect(calculateAccuracy(records, -2)).toBe(2 / 3);
    expect(calculateAccuracy(records, Number.NaN)).toBe(2 / 3);
    expect(calculateAccuracy(records, Number.POSITIVE_INFINITY)).toBe(2 / 3);
  });

  it('floors fractional window sizes before calculating accuracy', () => {
    const records = [
      makeRecord(false, 3),
      makeRecord(false, 3),
      makeRecord(true, 3),
      makeRecord(true, 3),
    ];

    expect(calculateAccuracy(records, 2.8)).toBe(1);
  });
});

describe('calculateWeightedAccuracy', () => {
  it('returns 0 for empty records', () => {
    expect(calculateWeightedAccuracy([])).toBe(0);
  });

  it('weights recent answers more heavily', () => {
    // Recent correct answers should produce higher weighted accuracy
    const recentCorrect = [
      makeRecord(false, 3),
      makeRecord(false, 3),
      makeRecord(true, 3),
      makeRecord(true, 3),
    ];
    const recentIncorrect = [
      makeRecord(true, 3),
      makeRecord(true, 3),
      makeRecord(false, 3),
      makeRecord(false, 3),
    ];
    expect(calculateWeightedAccuracy(recentCorrect)).toBeGreaterThan(
      calculateWeightedAccuracy(recentIncorrect)
    );
  });

  it('normalizes malformed window sizes before calculating weighted accuracy', () => {
    const records = [
      makeRecord(false, 3),
      makeRecord(true, 3),
      makeRecord(true, 3),
    ];

    expect(Number.isFinite(calculateWeightedAccuracy(records, 0))).toBe(true);
    expect(calculateWeightedAccuracy(records, -2)).toBe(calculateWeightedAccuracy(records));
    expect(calculateWeightedAccuracy(records, Number.NaN)).toBe(calculateWeightedAccuracy(records));
    expect(calculateWeightedAccuracy(records, Number.POSITIVE_INFINITY)).toBe(
      calculateWeightedAccuracy(records),
    );
  });

  it('floors fractional window sizes before calculating weighted accuracy', () => {
    const records = [
      makeRecord(false, 3),
      makeRecord(false, 3),
      makeRecord(true, 3),
      makeRecord(true, 3),
    ];

    expect(calculateWeightedAccuracy(records, 2.8)).toBe(1);
  });
});

describe('computeTargetDifficulty', () => {
  it('returns default (3) for fewer than 3 records', () => {
    expect(computeTargetDifficulty([])).toBe(3);
    expect(computeTargetDifficulty([makeRecord(true, 3)])).toBe(3);
    expect(computeTargetDifficulty([makeRecord(true, 3), makeRecord(true, 3)])).toBe(3);
  });

  it('increases difficulty when accuracy is high', () => {
    const records = Array.from({ length: 10 }, () => makeRecord(true, 3));
    const target = computeTargetDifficulty(records);
    expect(target).toBeGreaterThan(3);
  });

  it('decreases difficulty when accuracy is low', () => {
    const records = Array.from({ length: 10 }, () => makeRecord(false, 3));
    const target = computeTargetDifficulty(records);
    expect(target).toBeLessThan(3);
  });

  it('stays near current difficulty with moderate accuracy', () => {
    // Interleave correct/incorrect so weighted accuracy is ~0.6 (moderate)
    const records = [
      makeRecord(true, 3), makeRecord(false, 3),
      makeRecord(true, 3), makeRecord(true, 3),
      makeRecord(false, 3), makeRecord(true, 3),
      makeRecord(true, 3), makeRecord(false, 3),
      makeRecord(true, 3), makeRecord(false, 3),
    ];
    const target = computeTargetDifficulty(records);
    // With interleaved pattern, weighted accuracy is moderate, stays at avgDifficulty or adjusts slightly
    expect(target).toBeGreaterThanOrEqual(2);
    expect(target).toBeLessThanOrEqual(4);
  });

  it('clamps between 1 and 5', () => {
    const veryEasy = Array.from({ length: 10 }, () => makeRecord(false, 1));
    expect(computeTargetDifficulty(veryEasy)).toBeGreaterThanOrEqual(1);

    const veryHard = Array.from({ length: 10 }, () => makeRecord(true, 5));
    expect(computeTargetDifficulty(veryHard)).toBeLessThanOrEqual(5);
  });

  it('ignores invalid recorded difficulty values when computing the target', () => {
    const records = [
      makeRecord(true, Number.NaN),
      makeRecord(true, Number.POSITIVE_INFINITY),
      makeRecord(false, 0),
      makeRecord(true, 9),
    ];

    const target = computeTargetDifficulty(records);

    expect(Number.isFinite(target)).toBe(true);
    expect(target).toBeGreaterThanOrEqual(1);
    expect(target).toBeLessThanOrEqual(5);
  });
});

describe('recommendDifficulty', () => {
  it('returns a valid range', () => {
    const records = Array.from({ length: 5 }, () => makeRecord(true, 3));
    const rec = recommendDifficulty(records);

    expect(rec.min).toBeGreaterThanOrEqual(1);
    expect(rec.max).toBeLessThanOrEqual(5);
    expect(rec.target).toBeGreaterThanOrEqual(rec.min);
    expect(rec.target).toBeLessThanOrEqual(rec.max);
  });

  it('returns default range for empty records', () => {
    const rec = recommendDifficulty([]);
    expect(rec.target).toBe(3);
    expect(rec.min).toBe(2);
    expect(rec.max).toBe(4);
  });

  it('keeps recommendations finite when records contain invalid difficulties', () => {
    const rec = recommendDifficulty([
      makeRecord(true, Number.NaN),
      makeRecord(false, Number.NEGATIVE_INFINITY),
      makeRecord(true, 999),
    ]);

    expect(Number.isFinite(rec.target)).toBe(true);
    expect(rec.min).toBeGreaterThanOrEqual(1);
    expect(rec.max).toBeLessThanOrEqual(5);
    expect(rec.target).toBeGreaterThanOrEqual(rec.min);
    expect(rec.target).toBeLessThanOrEqual(rec.max);
  });
});

describe('filterByDifficulty', () => {
  const items = [
    { id: 'a', difficulty: 1 },
    { id: 'b', difficulty: 2 },
    { id: 'c', difficulty: 3 },
    { id: 'd', difficulty: 4 },
    { id: 'e', difficulty: 5 },
  ];

  it('filters items within range', () => {
    const rec = { min: 2, max: 4, target: 3 };
    const filtered = filterByDifficulty(items, rec);
    expect(filtered.length).toBe(3);
    expect(filtered.every((i) => i.difficulty >= 2 && i.difficulty <= 4)).toBe(true);
  });

  it('returns closest items when range is too narrow', () => {
    const narrowItems = [
      { id: 'a', difficulty: 1 },
      { id: 'b', difficulty: 1 },
      { id: 'c', difficulty: 5 },
      { id: 'd', difficulty: 5 },
    ];
    const rec = { min: 3, max: 3, target: 3 };
    const filtered = filterByDifficulty(narrowItems, rec);
    expect(filtered.map((item) => item.id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('excludes malformed item difficulties from fallback recommendations', () => {
    const mixedItems = [
      { id: 'nan', difficulty: Number.NaN },
      { id: 'infinite', difficulty: Number.POSITIVE_INFINITY },
      { id: 'too-low', difficulty: 0 },
      { id: 'too-high', difficulty: 9 },
      { id: 'near-low', difficulty: 2 },
      { id: 'target', difficulty: 3 },
      { id: 'near-high', difficulty: 4 },
    ];
    const rec = { min: 3, max: 3, target: 3 };
    const filtered = filterByDifficulty(mixedItems, rec);

    expect(filtered.map((item) => item.id)).toEqual(['target', 'near-low', 'near-high']);
  });

  it('returns valid fallback items even when fewer than three valid candidates remain', () => {
    const mixedItems = [
      { id: 'nan', difficulty: Number.NaN },
      { id: 'too-low', difficulty: 0 },
      { id: 'near-low', difficulty: 2 },
      { id: 'near-high', difficulty: 4 },
    ];
    const rec = { min: 5, max: 5, target: 3 };
    const filtered = filterByDifficulty(mixedItems, rec);

    expect(filtered.map((item) => item.id)).toEqual(['near-low', 'near-high']);
  });

  it('normalizes malformed recommendation bounds before filtering', () => {
    const rec = {
      min: Number.NaN,
      max: Number.POSITIVE_INFINITY,
      target: Number.NEGATIVE_INFINITY,
    };
    const filtered = filterByDifficulty(items, rec);

    expect(filtered.map((item) => item.id)).toEqual(['b', 'c', 'd']);
  });

  it('normalizes inverted recommendation bounds before filtering', () => {
    const rec = { min: 5, max: 2, target: 3 };
    const filtered = filterByDifficulty(items, rec);

    expect(filtered.map((item) => item.id)).toEqual(['b', 'c', 'd']);
  });

  it('returns original items if fewer than 3 in pool', () => {
    const fewItems = [{ id: 'a', difficulty: 1 }];
    const rec = { min: 3, max: 5, target: 4 };
    const filtered = filterByDifficulty(fewItems, rec);
    expect(filtered.map((item) => item.id)).toEqual(['a']);
  });

  it('returns all items when pool matches range', () => {
    const fewItems = [{ id: 'a', difficulty: 3 }];
    const rec = { min: 3, max: 5, target: 4 };
    const filtered = filterByDifficulty(fewItems, rec);
    expect(filtered.length).toBe(1);
  });
});

describe('calculateTagAccuracy', () => {
  it('returns empty for empty records', () => {
    expect(calculateTagAccuracy([])).toEqual([]);
  });

  it('calculates per-tag accuracy', () => {
    const records: PerformanceRecord[] = [
      makeRecord(true, 3, ['grammar', 'subjunctive']),
      makeRecord(false, 3, ['grammar', 'tense']),
      makeRecord(true, 2, ['subjunctive']),
    ];
    const result = calculateTagAccuracy(records);

    const grammarTag = result.find((t) => t.tag === 'grammar');
    expect(grammarTag).toBeDefined();
    expect(grammarTag!.total).toBe(2);
    expect(grammarTag!.correct).toBe(1);
    expect(grammarTag!.accuracy).toBe(0.5);

    const subjTag = result.find((t) => t.tag === 'subjunctive');
    expect(subjTag).toBeDefined();
    expect(subjTag!.total).toBe(2);
    expect(subjTag!.correct).toBe(2);
    expect(subjTag!.accuracy).toBe(1);
  });

  it('sorts by accuracy ascending (weakest first)', () => {
    const records: PerformanceRecord[] = [
      makeRecord(true, 3, ['easy']),
      makeRecord(true, 3, ['easy']),
      makeRecord(false, 3, ['hard']),
      makeRecord(false, 3, ['hard']),
    ];
    const result = calculateTagAccuracy(records);
    expect(result[0]!.tag).toBe('hard');
    expect(result[1]!.tag).toBe('easy');
  });

  it('trims tags, ignores blanks, and counts duplicate tags once per record', () => {
    const records: PerformanceRecord[] = [
      makeRecord(true, 3, [' grammar ', 'grammar', '', '   ']),
      makeRecord(false, 3, ['grammar']),
    ];

    const result = calculateTagAccuracy(records);

    expect(result).toEqual([
      {
        tag: 'grammar',
        total: 2,
        correct: 1,
        accuracy: 0.5,
      },
    ]);
  });
});
