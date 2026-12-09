/**
 * Tests for achievement checker — pure functions.
 */

import { describe, it, expect } from 'vitest';
import {
  checkNewAchievements,
  buildAchievementStats,
  getAllAchievementsWithStatus,
} from '../../../src/systems/achievement/achievementChecker';
import type { AchievementCheckStats } from '../../../src/systems/achievement/achievementDefs';

function makeStats(overrides: Partial<AchievementCheckStats> = {}): AchievementCheckStats {
  return {
    totalAnswered: 0,
    totalCorrect: 0,
    maxCorrectStreak: 0,
    streakDays: 0,
    completedChapters: [],
    skillLevels: { hearing: 1, reading: 1, grammar: 1, lexicon: 1, expression: 1, synthesis: 1 },
    grammarAnswered: 0,
    readingAnswered: 0,
    vocabularyAnswered: 0,
    clozeAnswered: 0,
    writingAnswered: 0,
    ...overrides,
  };
}

describe('checkNewAchievements', () => {
  it('returns empty for fresh stats', () => {
    const result = checkNewAchievements(makeStats(), []);
    expect(result.length).toBe(0);
  });

  it('unlocks first-steps after 1 answer', () => {
    const stats = makeStats({ totalAnswered: 1 });
    const result = checkNewAchievements(stats, []);
    const firstSteps = result.find((a) => a.id === 'first-steps');
    expect(firstSteps).toBeDefined();
  });

  it('does not re-unlock already unlocked achievements', () => {
    const stats = makeStats({ totalAnswered: 1 });
    const result = checkNewAchievements(stats, ['first-steps']);
    const firstSteps = result.find((a) => a.id === 'first-steps');
    expect(firstSteps).toBeUndefined();
  });

  it('unlocks streak achievements', () => {
    const stats = makeStats({ streakDays: 7 });
    const result = checkNewAchievements(stats, []);
    const streak3 = result.find((a) => a.id === 'streak-3');
    const streak7 = result.find((a) => a.id === 'streak-7');
    expect(streak3).toBeDefined();
    expect(streak7).toBeDefined();
  });

  it('unlocks chapter completion achievements', () => {
    const stats = makeStats({ completedChapters: ['chapter-01'] });
    const result = checkNewAchievements(stats, []);
    const ch1 = result.find((a) => a.id === 'chapter-1-complete');
    expect(ch1).toBeDefined();
  });

  it('unlocks skill-based achievements', () => {
    const stats = makeStats({
      skillLevels: { hearing: 5, reading: 1, grammar: 1, lexicon: 1, expression: 1, synthesis: 1 },
    });
    const result = checkNewAchievements(stats, []);
    const skillAch = result.find((a) => a.id === 'skill-level-5');
    expect(skillAch).toBeDefined();
  });

  it('unlocks mastery achievements for grammar', () => {
    const stats = makeStats({ grammarAnswered: 30, totalAnswered: 30 });
    const result = checkNewAchievements(stats, []);
    const grammarAce = result.find((a) => a.id === 'grammar-ace');
    expect(grammarAce).toBeDefined();
  });
});

describe('buildAchievementStats', () => {
  it('builds correct stats from learning history', () => {
    const learningHistory = [
      { type: 'grammar', correct: true },
      { type: 'grammar', correct: false },
      { type: 'reading', correct: true },
      { type: 'vocabulary', correct: true },
    ];
    const stats = buildAchievementStats({
      learningHistory,
      streakDays: 5,
      completedChapters: ['chapter-01'],
      skillLevels: { hearing: 2 },
    });

    expect(stats.totalAnswered).toBe(4);
    expect(stats.totalCorrect).toBe(3);
    expect(stats.grammarAnswered).toBe(1); // only correct count
    expect(stats.readingAnswered).toBe(1); // total for reading
    expect(stats.streakDays).toBe(5);
    expect(stats.completedChapters).toContain('chapter-01');
  });

  it('handles empty history', () => {
    const stats = buildAchievementStats({
      learningHistory: [],
      streakDays: 0,
      completedChapters: [],
      skillLevels: {},
    });
    expect(stats.totalAnswered).toBe(0);
    expect(stats.totalCorrect).toBe(0);
  });

  it('normalizes malformed streak days before achievement checks', () => {
    expect(buildAchievementStats({
      learningHistory: [],
      streakDays: Number.POSITIVE_INFINITY,
      completedChapters: [],
      skillLevels: {},
    }).streakDays).toBe(0);

    expect(buildAchievementStats({
      learningHistory: [],
      streakDays: Number.NaN,
      completedChapters: [],
      skillLevels: {},
    }).streakDays).toBe(0);

    expect(buildAchievementStats({
      learningHistory: [],
      streakDays: 7.9,
      completedChapters: [],
      skillLevels: {},
    }).streakDays).toBe(7);
  });

  it('normalizes malformed skill levels before achievement checks', () => {
    const stats = buildAchievementStats({
      learningHistory: [],
      streakDays: 0,
      completedChapters: [],
      skillLevels: {
        grammar: Number.POSITIVE_INFINITY,
        lexicon: Number.NaN,
        hearing: -2,
        reading: 4.9,
      },
    });

    expect(stats.skillLevels).toEqual({
      grammar: 0,
      lexicon: 0,
      hearing: 0,
      reading: 4,
    });

    const unlocked = checkNewAchievements(stats, []);
    expect(unlocked.find((achievement) => achievement.id === 'skill-level-5')).toBeUndefined();
  });

  it('normalizes completed chapter IDs before achievement checks', () => {
    const stats = buildAchievementStats({
      learningHistory: [],
      streakDays: 0,
      completedChapters: [' Chapter-01 ', 'chapter-01', '', ' CHAPTER-02 '],
      skillLevels: {},
    });

    expect(stats.completedChapters).toEqual(['chapter-01', 'chapter-02']);

    const unlocked = checkNewAchievements(stats, []);
    expect(unlocked.find((achievement) => achievement.id === 'chapter-1-complete')).toBeDefined();
    expect(unlocked.find((achievement) => achievement.id === 'chapter-2-complete')).toBeDefined();
  });

  it('unlocks a perfect round after ten consecutive correct answers following a mistake', () => {
    const stats = buildAchievementStats({
      learningHistory: [
        { type: 'grammar', correct: false },
        ...Array.from({ length: 10 }, () => ({ type: 'grammar', correct: true })),
      ],
      streakDays: 0,
      completedChapters: [],
      skillLevels: {},
    });

    expect(checkNewAchievements(stats, []).some((achievement) => achievement.id === 'perfect-accuracy')).toBe(true);
  });
});

describe('getAllAchievementsWithStatus', () => {
  it('returns all achievements with unlocked status', () => {
    const result = getAllAchievementsWithStatus(['first-steps', 'streak-3']);
    expect(result.length).toBeGreaterThan(0);

    const firstSteps = result.find((a) => a.def.id === 'first-steps');
    expect(firstSteps?.unlocked).toBe(true);

    const streak3 = result.find((a) => a.def.id === 'streak-3');
    expect(streak3?.unlocked).toBe(true);

    const diligent = result.find((a) => a.def.id === 'diligent-scholar');
    expect(diligent?.unlocked).toBe(false);
  });

  it('returns all unlocked=false for empty list', () => {
    const result = getAllAchievementsWithStatus([]);
    expect(result.every((a) => !a.unlocked)).toBe(true);
  });
});
