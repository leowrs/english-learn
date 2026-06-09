import { describe, it, expect } from 'vitest';
import {
  calculateXpForAnswer,
  calculateXpForReview,
  calculateXpForQuestCompletion,
  calculateLevelFromTotalXp,
  getXpForNextLevel,
  getXpProgressInLevel,
} from '../../../src/systems/progression/xpCalculator';

describe('xpCalculator', () => {
  describe('calculateXpForAnswer', () => {
    it('returns base XP for correct answer at normal speed', () => {
      // 10 * difficulty, between 10s and 60s
      expect(calculateXpForAnswer(true, 1, 15_000)).toBe(10);
      expect(calculateXpForAnswer(true, 3, 30_000)).toBe(30);
      expect(calculateXpForAnswer(true, 5, 45_000)).toBe(50);
    });

    it('returns base XP for wrong answer at normal speed', () => {
      // 2 * difficulty, between 10s and 60s
      expect(calculateXpForAnswer(false, 1, 15_000)).toBe(2);
      expect(calculateXpForAnswer(false, 3, 30_000)).toBe(6);
      expect(calculateXpForAnswer(false, 5, 45_000)).toBe(10);
    });

    it('applies +20% speed bonus when under 10 seconds', () => {
      // 10 * 3 * 1.2 = 36
      expect(calculateXpForAnswer(true, 3, 5_000)).toBe(36);
      // 2 * 3 * 1.2 = 7.2 => rounded to 7
      expect(calculateXpForAnswer(false, 3, 5_000)).toBe(7);
    });

    it('applies -20% penalty when over 60 seconds', () => {
      // 10 * 3 * 0.8 = 24
      expect(calculateXpForAnswer(true, 3, 90_000)).toBe(24);
      // 2 * 3 * 0.8 = 4.8 => rounded to 5
      expect(calculateXpForAnswer(false, 3, 90_000)).toBe(5);
    });

    it('treats exactly 10 seconds as normal speed', () => {
      expect(calculateXpForAnswer(true, 2, 10_000)).toBe(20);
    });

    it('treats exactly 60 seconds as normal speed', () => {
      expect(calculateXpForAnswer(true, 2, 60_000)).toBe(20);
    });

    it('handles difficulty 0', () => {
      expect(calculateXpForAnswer(true, 0, 15_000)).toBe(0);
      expect(calculateXpForAnswer(false, 0, 15_000)).toBe(0);
    });

    it('handles very fast answers', () => {
      expect(calculateXpForAnswer(true, 1, 0)).toBe(12);
      expect(calculateXpForAnswer(true, 1, 1)).toBe(12);
    });
  });

  describe('calculateXpForReview', () => {
    it('returns 5 XP for grade 0, 1, or 2', () => {
      expect(calculateXpForReview(0, false)).toBe(5);
      expect(calculateXpForReview(1, false)).toBe(5);
      expect(calculateXpForReview(2, false)).toBe(5);
    });

    it('returns 10 XP for grade 3', () => {
      expect(calculateXpForReview(3, false)).toBe(10);
    });

    it('returns 15 XP for grade 4', () => {
      expect(calculateXpForReview(4, false)).toBe(15);
    });

    it('returns 20 XP for grade 5', () => {
      expect(calculateXpForReview(5, false)).toBe(20);
    });

    it('applies +50% leech bonus', () => {
      expect(calculateXpForReview(0, true)).toBe(8);   // 5 * 1.5 = 7.5 => 8
      expect(calculateXpForReview(3, true)).toBe(15);  // 10 * 1.5
      expect(calculateXpForReview(4, true)).toBe(23);  // 15 * 1.5 = 22.5 => 23
      expect(calculateXpForReview(5, true)).toBe(30);  // 20 * 1.5
    });

    it('handles grades above 5 as grade 5', () => {
      expect(calculateXpForReview(6, false)).toBe(20);
      expect(calculateXpForReview(10, false)).toBe(20);
    });
  });

  describe('calculateXpForQuestCompletion', () => {
    it('returns the quest reward as-is', () => {
      expect(calculateXpForQuestCompletion(50)).toBe(50);
      expect(calculateXpForQuestCompletion(100)).toBe(100);
      expect(calculateXpForQuestCompletion(0)).toBe(0);
    });
  });

  describe('calculateLevelFromTotalXp', () => {
    it('returns level 1 for 0 XP', () => {
      expect(calculateLevelFromTotalXp(0)).toBe(1);
    });

    it('returns level 1 for 0-499 XP', () => {
      expect(calculateLevelFromTotalXp(0)).toBe(1);
      expect(calculateLevelFromTotalXp(250)).toBe(1);
      expect(calculateLevelFromTotalXp(499)).toBe(1);
    });

    it('returns level 2 for 500-1499 XP', () => {
      expect(calculateLevelFromTotalXp(500)).toBe(2);
      expect(calculateLevelFromTotalXp(1000)).toBe(2);
      expect(calculateLevelFromTotalXp(1499)).toBe(2);
    });

    it('returns level 3 for 1500-2999 XP', () => {
      expect(calculateLevelFromTotalXp(1500)).toBe(3);
      expect(calculateLevelFromTotalXp(2000)).toBe(3);
      expect(calculateLevelFromTotalXp(2999)).toBe(3);
    });

    it('returns level 4 for 3000-4999 XP', () => {
      expect(calculateLevelFromTotalXp(3000)).toBe(4);
      expect(calculateLevelFromTotalXp(4999)).toBe(4);
    });

    it('returns level 1 for negative XP', () => {
      expect(calculateLevelFromTotalXp(-1)).toBe(1);
      expect(calculateLevelFromTotalXp(-100)).toBe(1);
    });

    it('returns level 1 for non-finite XP', () => {
      expect(calculateLevelFromTotalXp(Number.NaN)).toBe(1);
      expect(calculateLevelFromTotalXp(Number.POSITIVE_INFINITY)).toBe(1);
      expect(calculateLevelFromTotalXp(Number.NEGATIVE_INFINITY)).toBe(1);
    });

    it('handles very large XP values', () => {
      // Level 10 starts at (9*10/2)*500 = 22500
      expect(calculateLevelFromTotalXp(22500)).toBe(10);
    });
  });

  describe('getXpForNextLevel', () => {
    it('returns 500 * (currentLevel + 1)', () => {
      expect(getXpForNextLevel(1)).toBe(1000);
      expect(getXpForNextLevel(2)).toBe(1500);
      expect(getXpForNextLevel(3)).toBe(2000);
      expect(getXpForNextLevel(5)).toBe(3000);
    });
  });

  describe('getXpProgressInLevel', () => {
    it('returns zero progress at level start', () => {
      const result = getXpProgressInLevel(0);
      expect(result.currentLevelXp).toBe(0);
      expect(result.neededForNext).toBe(500);
      expect(result.percentage).toBe(0);
    });

    it('returns correct progress mid-level 1', () => {
      const result = getXpProgressInLevel(250);
      expect(result.currentLevelXp).toBe(250);
      expect(result.neededForNext).toBe(500);
      expect(result.percentage).toBe(50);
    });

    it('returns correct progress at level 2 boundary', () => {
      const result = getXpProgressInLevel(500);
      expect(result.currentLevelXp).toBe(0);
      expect(result.neededForNext).toBe(1000);
      expect(result.percentage).toBe(0);
    });

    it('returns correct progress mid-level 2', () => {
      const result = getXpProgressInLevel(1000);
      expect(result.currentLevelXp).toBe(500);
      expect(result.neededForNext).toBe(1000);
      expect(result.percentage).toBe(50);
    });

    it('returns correct progress at level 3 boundary', () => {
      const result = getXpProgressInLevel(1500);
      expect(result.currentLevelXp).toBe(0);
      expect(result.neededForNext).toBe(1500);
      expect(result.percentage).toBe(0);
    });

    it('returns near-100% just before leveling up', () => {
      const result = getXpProgressInLevel(499);
      expect(result.currentLevelXp).toBe(499);
      expect(result.neededForNext).toBe(500);
      expect(result.percentage).toBeCloseTo(99.8, 1);
    });

    it('clamps negative total XP to zero progress', () => {
      const result = getXpProgressInLevel(-100);
      expect(result.currentLevelXp).toBe(0);
      expect(result.neededForNext).toBe(500);
      expect(result.percentage).toBe(0);
    });

    it('clamps non-finite total XP to zero progress', () => {
      for (const totalXp of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
        const result = getXpProgressInLevel(totalXp);
        expect(result.currentLevelXp).toBe(0);
        expect(result.neededForNext).toBe(500);
        expect(result.percentage).toBe(0);
      }
    });
  });
});
