import { describe, it, expect } from 'vitest';
import {
  checkStreak,
  getStreakMilestone,
  getStreakBonusXp,
} from '@/systems/quest/streakManager';

describe('checkStreak', () => {
  it('should return streakDays=1 and isNewDay=true when lastCheckIn is null', () => {
    const result = checkStreak(null, '2026-04-14');
    expect(result).toEqual({
      streakDays: 1,
      isNewDay: true,
      streakBroken: false,
    });
  });

  it('should continue streak when lastCheckIn was yesterday', () => {
    const result = checkStreak('2026-04-13', '2026-04-14');
    expect(result).toEqual({
      streakDays: 1,
      isNewDay: true,
      streakBroken: false,
    });
  });

  it('should not be a new day when lastCheckIn is today', () => {
    const result = checkStreak('2026-04-14', '2026-04-14');
    expect(result).toEqual({
      streakDays: 0,
      isNewDay: false,
      streakBroken: false,
    });
  });

  it('should break streak when gap is more than 1 day', () => {
    const result = checkStreak('2026-04-10', '2026-04-14');
    expect(result).toEqual({
      streakDays: 1,
      isNewDay: true,
      streakBroken: true,
    });
  });

  it('should break streak when gap is 2 days', () => {
    const result = checkStreak('2026-04-12', '2026-04-14');
    expect(result).toEqual({
      streakDays: 1,
      isNewDay: true,
      streakBroken: true,
    });
  });

  it('should handle month boundary correctly (Apr 1 -> Mar 31)', () => {
    const result = checkStreak('2026-03-31', '2026-04-01');
    expect(result).toEqual({
      streakDays: 1,
      isNewDay: true,
      streakBroken: false,
    });
  });

  it('should handle year boundary correctly (Jan 1 -> Dec 31)', () => {
    const result = checkStreak('2025-12-31', '2026-01-01');
    expect(result).toEqual({
      streakDays: 1,
      isNewDay: true,
      streakBroken: false,
    });
  });

  it('should handle future lastCheckIn as same-day (no new day)', () => {
    const result = checkStreak('2026-04-15', '2026-04-14');
    expect(result).toEqual({
      streakDays: 0,
      isNewDay: false,
      streakBroken: false,
    });
  });

  it('should normalize ISO datetimes before checking streak dates', () => {
    expect(checkStreak('2026-04-13T23:59:59Z', '2026-04-14T08:30:00Z')).toEqual({
      streakDays: 1,
      isNewDay: true,
      streakBroken: false,
    });
    expect(checkStreak('2026-04-14T00:00:00Z', '2026-04-14T23:59:59Z')).toEqual({
      streakDays: 0,
      isNewDay: false,
      streakBroken: false,
    });
  });

  it('should reject malformed today values without granting a new day', () => {
    expect(checkStreak('2026-04-13', 'not-a-date')).toEqual({
      streakDays: 0,
      isNewDay: false,
      streakBroken: false,
    });
    expect(checkStreak('2026-04-13', '2026-02-30')).toEqual({
      streakDays: 0,
      isNewDay: false,
      streakBroken: false,
    });
  });

  it('should reject malformed ISO datetime suffixes without granting a new day', () => {
    expect(checkStreak('2026-04-13', '2026-04-14Tnot-a-time')).toEqual({
      streakDays: 0,
      isNewDay: false,
      streakBroken: false,
    });
    expect(checkStreak('2026-04-13Tnot-a-time', '2026-04-14')).toEqual({
      streakDays: 1,
      isNewDay: true,
      streakBroken: false,
    });
  });

  it('should treat malformed previous check-ins as no previous valid check-in', () => {
    expect(checkStreak('2026-02-30', '2026-03-01')).toEqual({
      streakDays: 1,
      isNewDay: true,
      streakBroken: false,
    });
    expect(checkStreak('2026-03-01-not-iso', '2026-03-02')).toEqual({
      streakDays: 1,
      isNewDay: true,
      streakBroken: false,
    });
  });
});

describe('getStreakMilestone', () => {
  it('should return 7 for a 7-day streak', () => {
    expect(getStreakMilestone(7)).toBe(7);
  });

  it('should return 30 for a 30-day streak', () => {
    expect(getStreakMilestone(30)).toBe(30);
  });

  it('should return 100 for a 100-day streak', () => {
    expect(getStreakMilestone(100)).toBe(100);
  });

  it('should return 365 for a 365-day streak', () => {
    expect(getStreakMilestone(365)).toBe(365);
  });

  it('should return null for non-milestone values', () => {
    expect(getStreakMilestone(1)).toBeNull();
    expect(getStreakMilestone(6)).toBeNull();
    expect(getStreakMilestone(8)).toBeNull();
    expect(getStreakMilestone(29)).toBeNull();
    expect(getStreakMilestone(50)).toBeNull();
    expect(getStreakMilestone(99)).toBeNull();
    expect(getStreakMilestone(200)).toBeNull();
  });

  it('should return null for 0', () => {
    expect(getStreakMilestone(0)).toBeNull();
  });

  it('should return null for non-finite and fractional streak values', () => {
    expect(getStreakMilestone(Number.NaN)).toBeNull();
    expect(getStreakMilestone(Number.POSITIVE_INFINITY)).toBeNull();
    expect(getStreakMilestone(Number.NEGATIVE_INFINITY)).toBeNull();
    expect(getStreakMilestone(7.5)).toBeNull();
  });
});

describe('getStreakBonusXp', () => {
  it('should return 0 for 0 days', () => {
    expect(getStreakBonusXp(0)).toBe(0);
  });

  it('should return 0 for 1 day', () => {
    expect(getStreakBonusXp(1)).toBe(0);
  });

  it('should return 10 for 2-6 days', () => {
    expect(getStreakBonusXp(2)).toBe(10);
    expect(getStreakBonusXp(3)).toBe(10);
    expect(getStreakBonusXp(6)).toBe(10);
  });

  it('should return 25 for 7-29 days', () => {
    expect(getStreakBonusXp(7)).toBe(25);
    expect(getStreakBonusXp(15)).toBe(25);
    expect(getStreakBonusXp(29)).toBe(25);
  });

  it('should return 50 for 30-99 days', () => {
    expect(getStreakBonusXp(30)).toBe(50);
    expect(getStreakBonusXp(50)).toBe(50);
    expect(getStreakBonusXp(99)).toBe(50);
  });

  it('should return 100 for 100+ days', () => {
    expect(getStreakBonusXp(100)).toBe(100);
    expect(getStreakBonusXp(200)).toBe(100);
    expect(getStreakBonusXp(365)).toBe(100);
    expect(getStreakBonusXp(1000)).toBe(100);
  });

  it('should return 0 for non-finite and negative streak values', () => {
    expect(getStreakBonusXp(Number.NaN)).toBe(0);
    expect(getStreakBonusXp(Number.POSITIVE_INFINITY)).toBe(0);
    expect(getStreakBonusXp(Number.NEGATIVE_INFINITY)).toBe(0);
    expect(getStreakBonusXp(-7)).toBe(0);
  });

  it('should floor positive fractional streak values before awarding bonus XP', () => {
    expect(getStreakBonusXp(1.9)).toBe(0);
    expect(getStreakBonusXp(6.9)).toBe(10);
    expect(getStreakBonusXp(29.9)).toBe(25);
  });
});
