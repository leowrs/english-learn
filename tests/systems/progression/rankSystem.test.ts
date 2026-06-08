import { describe, it, expect } from 'vitest';
import {
  calculateRank,
  getRankDisplayName,
  getNextRank,
  isRankUp,
} from '../../../src/systems/progression/rankSystem';

describe('rankSystem', () => {
  describe('calculateRank', () => {
    it('returns novice for level 1', () => {
      expect(calculateRank(1)).toBe('novice');
    });

    it('returns apprentice for level 2', () => {
      expect(calculateRank(2)).toBe('apprentice');
    });

    it('returns scholar for level 3', () => {
      expect(calculateRank(3)).toBe('scholar');
    });

    it('returns adept for level 4', () => {
      expect(calculateRank(4)).toBe('adept');
    });

    it('returns master for level 5', () => {
      expect(calculateRank(5)).toBe('master');
    });

    it('returns wordKeeper for level 6', () => {
      expect(calculateRank(6)).toBe('wordKeeper');
    });

    it('returns wordKeeper for levels above 6', () => {
      expect(calculateRank(7)).toBe('wordKeeper');
      expect(calculateRank(10)).toBe('wordKeeper');
      expect(calculateRank(100)).toBe('wordKeeper');
    });

    it('returns novice for level 0 or below', () => {
      expect(calculateRank(0)).toBe('novice');
      expect(calculateRank(-1)).toBe('novice');
    });

    it('returns novice for non-finite levels', () => {
      expect(calculateRank(Number.NaN)).toBe('novice');
      expect(calculateRank(Number.POSITIVE_INFINITY)).toBe('novice');
      expect(calculateRank(Number.NEGATIVE_INFINITY)).toBe('novice');
    });

    it('floors positive fractional levels before ranking', () => {
      expect(calculateRank(1.9)).toBe('novice');
      expect(calculateRank(2.9)).toBe('apprentice');
      expect(calculateRank(5.9)).toBe('master');
    });
  });

  describe('getRankDisplayName', () => {
    it('returns correct display names for each rank', () => {
      expect(getRankDisplayName('novice')).toEqual({
        en: 'Novice',
        zh: '见习生',
      });
      expect(getRankDisplayName('apprentice')).toEqual({
        en: 'Apprentice',
        zh: '学徒',
      });
      expect(getRankDisplayName('scholar')).toEqual({
        en: 'Scholar',
        zh: '学者',
      });
      expect(getRankDisplayName('adept')).toEqual({
        en: 'Adept',
        zh: '行家',
      });
      expect(getRankDisplayName('master')).toEqual({
        en: 'Master',
        zh: '大师',
      });
      expect(getRankDisplayName('wordKeeper')).toEqual({
        en: 'Word Keeper',
        zh: '词语守护者',
      });
    });
  });

  describe('getNextRank', () => {
    it('returns the next rank in sequence', () => {
      expect(getNextRank('novice')).toBe('apprentice');
      expect(getNextRank('apprentice')).toBe('scholar');
      expect(getNextRank('scholar')).toBe('adept');
      expect(getNextRank('adept')).toBe('master');
      expect(getNextRank('master')).toBe('wordKeeper');
    });

    it('returns null for the highest rank', () => {
      expect(getNextRank('wordKeeper')).toBeNull();
    });
  });

  describe('isRankUp', () => {
    it('returns true when rank changes', () => {
      expect(isRankUp(1, 2)).toBe(true);
      expect(isRankUp(2, 3)).toBe(true);
      expect(isRankUp(5, 6)).toBe(true);
    });

    it('returns false when rank stays the same', () => {
      expect(isRankUp(1, 1)).toBe(false);
      expect(isRankUp(6, 7)).toBe(false);
      expect(isRankUp(6, 10)).toBe(false);
    });

    it('returns true for multi-level jumps crossing rank boundaries', () => {
      expect(isRankUp(1, 3)).toBe(true);
      expect(isRankUp(1, 6)).toBe(true);
    });

    it('detects rank down as a rank change', () => {
      expect(isRankUp(3, 1)).toBe(true);
    });

    it('uses normalized levels when comparing rank changes', () => {
      expect(isRankUp(Number.NaN, Number.POSITIVE_INFINITY)).toBe(false);
      expect(isRankUp(1.2, 1.9)).toBe(false);
      expect(isRankUp(1.9, 2.1)).toBe(true);
    });
  });
});
