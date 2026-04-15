import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, closeDatabase } from '../../../src/data/database';
import {
  getTodayProgress,
  upsertDailyProgress,
  incrementProgress,
  getProgressRange,
} from '../../../src/data/repositories/progressRepo';

describe('progressRepo', () => {
  beforeEach(async () => {
    await initDatabase();
  });

  afterEach(() => {
    closeDatabase();
  });

  describe('getTodayProgress', () => {
    it('should return null when no progress exists for the date', () => {
      expect(getTodayProgress('2024-01-15')).toBeNull();
    });

    it('should return progress after it has been created', () => {
      upsertDailyProgress('2024-01-15', { wordsReviewed: 10 });
      const progress = getTodayProgress('2024-01-15');
      expect(progress).not.toBeNull();
      expect(progress!.date).toBe('2024-01-15');
      expect(progress!.wordsReviewed).toBe(10);
    });
  });

  describe('upsertDailyProgress', () => {
    it('should create a new entry with default values', () => {
      upsertDailyProgress('2024-01-15', {});
      const progress = getTodayProgress('2024-01-15');
      expect(progress).not.toBeNull();
      expect(progress!.wordsReviewed).toBe(0);
      expect(progress!.wordsCorrect).toBe(0);
      expect(progress!.questionsAnswered).toBe(0);
      expect(progress!.questionsCorrect).toBe(0);
      expect(progress!.xpEarned).toBe(0);
      expect(progress!.timeSpentMinutes).toBe(0);
      expect(progress!.questsCompleted).toBe(0);
    });

    it('should create an entry with specified values', () => {
      upsertDailyProgress('2024-01-15', {
        wordsReviewed: 20,
        wordsCorrect: 15,
        xpEarned: 100,
      });
      const progress = getTodayProgress('2024-01-15');
      expect(progress!.wordsReviewed).toBe(20);
      expect(progress!.wordsCorrect).toBe(15);
      expect(progress!.xpEarned).toBe(100);
      expect(progress!.questionsAnswered).toBe(0);
    });

    it('should update an existing entry', () => {
      upsertDailyProgress('2024-01-15', { wordsReviewed: 10 });
      upsertDailyProgress('2024-01-15', { wordsReviewed: 25, xpEarned: 50 });

      const progress = getTodayProgress('2024-01-15');
      expect(progress!.wordsReviewed).toBe(25);
      expect(progress!.xpEarned).toBe(50);
    });

    it('should not affect other dates', () => {
      upsertDailyProgress('2024-01-15', { wordsReviewed: 10 });
      upsertDailyProgress('2024-01-16', { wordsReviewed: 20 });

      expect(getTodayProgress('2024-01-15')!.wordsReviewed).toBe(10);
      expect(getTodayProgress('2024-01-16')!.wordsReviewed).toBe(20);
    });
  });

  describe('incrementProgress', () => {
    it('should create entry and increment from zero', () => {
      incrementProgress('2024-01-15', 'wordsReviewed', 5);
      const progress = getTodayProgress('2024-01-15');
      expect(progress).not.toBeNull();
      expect(progress!.wordsReviewed).toBe(5);
    });

    it('should increment an existing value', () => {
      upsertDailyProgress('2024-01-15', { wordsReviewed: 10 });
      incrementProgress('2024-01-15', 'wordsReviewed', 5);
      const progress = getTodayProgress('2024-01-15');
      expect(progress!.wordsReviewed).toBe(15);
    });

    it('should increment multiple different fields independently', () => {
      incrementProgress('2024-01-15', 'wordsReviewed', 3);
      incrementProgress('2024-01-15', 'questionsAnswered', 7);
      incrementProgress('2024-01-15', 'xpEarned', 50);

      const progress = getTodayProgress('2024-01-15');
      expect(progress!.wordsReviewed).toBe(3);
      expect(progress!.questionsAnswered).toBe(7);
      expect(progress!.xpEarned).toBe(50);
    });

    it('should support incrementing timeSpentMinutes with fractional amounts', () => {
      incrementProgress('2024-01-15', 'timeSpentMinutes', 1.5);
      incrementProgress('2024-01-15', 'timeSpentMinutes', 2.5);
      const progress = getTodayProgress('2024-01-15');
      expect(progress!.timeSpentMinutes).toBe(4);
    });
  });

  describe('getProgressRange', () => {
    it('should return empty array when no data exists in range', () => {
      expect(getProgressRange('2024-01-01', '2024-01-31')).toEqual([]);
    });

    it('should return entries within the date range inclusive', () => {
      upsertDailyProgress('2024-01-14', { wordsReviewed: 5 });
      upsertDailyProgress('2024-01-15', { wordsReviewed: 10 });
      upsertDailyProgress('2024-01-16', { wordsReviewed: 15 });
      upsertDailyProgress('2024-01-17', { wordsReviewed: 20 });

      const range = getProgressRange('2024-01-15', '2024-01-16');
      expect(range).toHaveLength(2);
      expect(range[0]!.date).toBe('2024-01-15');
      expect(range[0]!.wordsReviewed).toBe(10);
      expect(range[1]!.date).toBe('2024-01-16');
      expect(range[1]!.wordsReviewed).toBe(15);
    });

    it('should return entries sorted by date ascending', () => {
      upsertDailyProgress('2024-01-17', { wordsReviewed: 3 });
      upsertDailyProgress('2024-01-15', { wordsReviewed: 1 });
      upsertDailyProgress('2024-01-16', { wordsReviewed: 2 });

      const range = getProgressRange('2024-01-15', '2024-01-17');
      expect(range).toHaveLength(3);
      expect(range[0]!.date).toBe('2024-01-15');
      expect(range[1]!.date).toBe('2024-01-16');
      expect(range[2]!.date).toBe('2024-01-17');
    });
  });
});
