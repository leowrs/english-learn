/**
 * Achievement checker — pure functions for evaluating achievement conditions.
 */

import { ACHIEVEMENTS, type AchievementCheckStats, type AchievementDef } from './achievementDefs';

/** An unlocked achievement with its timestamp. */
export interface UnlockedAchievement {
  readonly id: string;
  readonly unlockedAt: string;
}

function normalizeNonNegativeInteger(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

function normalizeSkillLevels(
  skillLevels: Readonly<Record<string, number>>,
): Readonly<Record<string, number>> {
  return Object.fromEntries(
    Object.entries(skillLevels).map(([skill, level]) => [
      skill,
      normalizeNonNegativeInteger(level),
    ]),
  );
}

function normalizeCompletedChapters(completedChapters: readonly string[]): readonly string[] {
  return Array.from(new Set(
    completedChapters
      .map((chapterId) => chapterId.trim().toLowerCase())
      .filter((chapterId) => chapterId.length > 0),
  ));
}

function calculateMaxCorrectStreak(history: readonly { readonly correct: boolean }[]): number {
  let currentStreak = 0;
  let maxStreak = 0;

  for (const entry of history) {
    currentStreak = entry.correct ? currentStreak + 1 : 0;
    maxStreak = Math.max(maxStreak, currentStreak);
  }

  return maxStreak;
}

/**
 * Check which new achievements have been unlocked.
 * Returns only newly unlocked achievements (not previously in unlockedIds).
 */
export function checkNewAchievements(
  stats: AchievementCheckStats,
  alreadyUnlocked: readonly string[],
): readonly AchievementDef[] {
  const unlockedSet = new Set(alreadyUnlocked);

  return ACHIEVEMENTS.filter(
    (achievement) => !unlockedSet.has(achievement.id) && achievement.condition(stats),
  );
}

/**
 * Build achievement check stats from player data.
 */
export function buildAchievementStats(params: {
  readonly learningHistory: readonly {
    readonly type: string;
    readonly correct: boolean;
  }[];
  readonly streakDays: number;
  readonly completedChapters: readonly string[];
  readonly skillLevels: Readonly<Record<string, number>>;
}): AchievementCheckStats {
  const { learningHistory, streakDays, completedChapters, skillLevels } = params;

  return {
    totalAnswered: learningHistory.length,
    totalCorrect: learningHistory.filter((e) => e.correct).length,
    maxCorrectStreak: calculateMaxCorrectStreak(learningHistory),
    streakDays: normalizeNonNegativeInteger(streakDays),
    completedChapters: normalizeCompletedChapters(completedChapters),
    skillLevels: normalizeSkillLevels(skillLevels),
    grammarAnswered: learningHistory.filter((e) => e.type === 'grammar' && e.correct).length,
    readingAnswered: learningHistory.filter((e) => e.type === 'reading').length,
    vocabularyAnswered: learningHistory.filter((e) => e.type === 'vocabulary' && e.correct).length,
    clozeAnswered: learningHistory.filter((e) => e.type === 'cloze').length,
    writingAnswered: learningHistory.filter((e) => e.type === 'writing').length,
  };
}

/**
 * Get all achievements with their unlock status.
 */
export function getAllAchievementsWithStatus(
  unlockedIds: readonly string[],
): readonly { def: AchievementDef; unlocked: boolean }[] {
  const unlockedSet = new Set(unlockedIds);
  return ACHIEVEMENTS.map((def) => ({
    def,
    unlocked: unlockedSet.has(def.id),
  }));
}
