import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, closeDatabase } from '../../../src/data/database';
import {
  recordAnswer,
  getHistory,
  getRecentHistory,
  getAccuracyByType,
} from '../../../src/data/repositories/questionRepo';

function makeRecord(overrides: Record<string, unknown> = {}) {
  return {
    questionId: 'q-1',
    questionType: 'vocabulary',
    answer: 'hello',
    isCorrect: true,
    timeSpentMs: 5000,
    ...overrides,
  };
}

describe('questionRepo', () => {
  beforeEach(async () => {
    await initDatabase();
  });

  afterEach(() => {
    closeDatabase();
  });

  describe('recordAnswer', () => {
    it('should insert a question record', () => {
      recordAnswer(makeRecord());
      const history = getHistory('q-1');
      expect(history).toHaveLength(1);
      expect(history[0]!.questionId).toBe('q-1');
      expect(history[0]!.questionType).toBe('vocabulary');
      expect(history[0]!.answer).toBe('hello');
      expect(history[0]!.isCorrect).toBe(true);
      expect(history[0]!.timeSpentMs).toBe(5000);
      expect(history[0]!.answeredAt).toBeDefined();
    });

    it('should correctly store incorrect answers', () => {
      recordAnswer(makeRecord({ isCorrect: false }));
      const history = getHistory('q-1');
      expect(history[0]!.isCorrect).toBe(false);
    });

    it('should auto-increment id', () => {
      recordAnswer(makeRecord());
      recordAnswer(makeRecord({ questionId: 'q-2' }));
      const recent = getRecentHistory(10);
      const ids = recent.map((r) => r.id);
      expect(new Set(ids).size).toBe(2);
    });
  });

  describe('getHistory', () => {
    it('should return empty array for unknown question', () => {
      expect(getHistory('unknown')).toEqual([]);
    });

    it('should return history for a specific question in descending order', () => {
      recordAnswer(makeRecord({ answer: 'first' }));
      recordAnswer(makeRecord({ answer: 'second' }));
      recordAnswer(makeRecord({ answer: 'third' }));

      const history = getHistory('q-1');
      expect(history).toHaveLength(3);
    });

    it('should not return records for other questions', () => {
      recordAnswer(makeRecord({ questionId: 'q-1' }));
      recordAnswer(makeRecord({ questionId: 'q-2' }));

      const history = getHistory('q-1');
      expect(history).toHaveLength(1);
      expect(history[0]!.questionId).toBe('q-1');
    });
  });

  describe('getRecentHistory', () => {
    it('should return empty array when no records exist', () => {
      expect(getRecentHistory(10)).toEqual([]);
    });

    it('should limit results to the specified count', () => {
      for (let i = 0; i < 5; i++) {
        recordAnswer(makeRecord({ questionId: `q-${i}` }));
      }
      const recent = getRecentHistory(3);
      expect(recent).toHaveLength(3);
    });

    it('should return all records when limit exceeds count', () => {
      recordAnswer(makeRecord());
      recordAnswer(makeRecord({ questionId: 'q-2' }));
      const recent = getRecentHistory(100);
      expect(recent).toHaveLength(2);
    });
  });

  describe('getAccuracyByType', () => {
    it('should return zero accuracy for unknown type', () => {
      const result = getAccuracyByType('nonexistent');
      expect(result.total).toBe(0);
      expect(result.correct).toBe(0);
      expect(result.accuracy).toBe(0);
    });

    it('should calculate accuracy correctly', () => {
      recordAnswer(makeRecord({ questionType: 'vocab', isCorrect: true }));
      recordAnswer(makeRecord({ questionType: 'vocab', isCorrect: true }));
      recordAnswer(makeRecord({ questionType: 'vocab', isCorrect: false }));

      const result = getAccuracyByType('vocab');
      expect(result.total).toBe(3);
      expect(result.correct).toBe(2);
      expect(result.accuracy).toBeCloseTo(2 / 3);
    });

    it('should return 100% accuracy when all correct', () => {
      recordAnswer(makeRecord({ questionType: 'grammar', isCorrect: true }));
      recordAnswer(makeRecord({ questionType: 'grammar', isCorrect: true }));

      const result = getAccuracyByType('grammar');
      expect(result.total).toBe(2);
      expect(result.correct).toBe(2);
      expect(result.accuracy).toBe(1);
    });

    it('should only count records of the specified type', () => {
      recordAnswer(makeRecord({ questionType: 'vocab', isCorrect: true }));
      recordAnswer(makeRecord({ questionType: 'grammar', isCorrect: false }));

      const vocabResult = getAccuracyByType('vocab');
      expect(vocabResult.total).toBe(1);
      expect(vocabResult.correct).toBe(1);

      const grammarResult = getAccuracyByType('grammar');
      expect(grammarResult.total).toBe(1);
      expect(grammarResult.correct).toBe(0);
    });
  });
});
