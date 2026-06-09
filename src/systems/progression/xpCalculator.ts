/**
 * Pure functions for XP calculations in the Word Keeper's Chronicle.
 * All functions are side-effect free and return new values.
 */

/**
 * Calculate XP earned for answering a question.
 * Base: correct = 10 * difficulty, wrong = 2 * difficulty.
 * Speed bonus: under 10s => +20%, over 60s => -20%.
 */
export function calculateXpForAnswer(
  isCorrect: boolean,
  difficulty: number,
  timeSpentMs: number,
): number {
  const base = isCorrect ? 10 * difficulty : 2 * difficulty;
  const timeSeconds = timeSpentMs / 1000;

  if (timeSeconds < 10) {
    return Math.round(base * 1.2);
  }
  if (timeSeconds > 60) {
    return Math.round(base * 0.8);
  }
  return base;
}

/**
 * Calculate XP earned for a spaced-repetition review.
 * Grade 0-2: 5xp, grade 3: 10xp, grade 4: 15xp, grade 5: 20xp.
 * Leech bonus: +50%.
 */
export function calculateXpForReview(
  grade: number,
  isLeech: boolean,
): number {
  let xp: number;

  if (grade <= 2) {
    xp = 5;
  } else if (grade === 3) {
    xp = 10;
  } else if (grade === 4) {
    xp = 15;
  } else {
    xp = 20;
  }

  return isLeech ? Math.round(xp * 1.5) : xp;
}

/**
 * Calculate XP earned for completing a quest.
 * Pass-through for clarity and future extensibility.
 */
export function calculateXpForQuestCompletion(
  questXpReward: number,
): number {
  return questXpReward;
}

function normalizeTotalXp(totalXp: number): number {
  return Number.isFinite(totalXp) && totalXp > 0 ? totalXp : 0;
}

/**
 * Calculate player level from total accumulated XP.
 *
 * Each level n requires 500*n XP to complete (the band width).
 *   Level 1: 0-499     (width 500)
 *   Level 2: 500-1499  (width 1000)
 *   Level 3: 1500-2999 (width 1500)
 *
 * The threshold to enter level n is: (n-1)*n/2 * 500.
 * Solve (n-1)*n/2 * 500 <= totalXp for the largest n.
 */
export function calculateLevelFromTotalXp(totalXp: number): number {
  const normalizedTotalXp = normalizeTotalXp(totalXp);
  if (normalizedTotalXp === 0) {
    return 1;
  }
  // (n-1)*n*250 <= totalXp  =>  n^2 - n - totalXp/250 <= 0
  // n <= (1 + sqrt(1 + 4*totalXp/250)) / 2
  const level = Math.floor(
    (1 + Math.sqrt(1 + (4 * normalizedTotalXp) / 250)) / 2,
  );
  return Math.max(1, level);
}

/**
 * Returns XP needed for the next level: 500 * (currentLevel + 1).
 * This represents the XP band width of the next level.
 */
export function getXpForNextLevel(currentLevel: number): number {
  return 500 * (currentLevel + 1);
}

/**
 * Get XP progress within the current level.
 * - currentLevelXp: XP accumulated within this level
 * - neededForNext: total XP required to complete this level
 * - percentage: progress as 0-100
 */
export function getXpProgressInLevel(totalXp: number): {
  readonly currentLevelXp: number;
  readonly neededForNext: number;
  readonly percentage: number;
} {
  const normalizedTotalXp = normalizeTotalXp(totalXp);
  const level = calculateLevelFromTotalXp(normalizedTotalXp);
  const levelStart = ((level - 1) * level * 500) / 2;
  const currentLevelXp = normalizedTotalXp - levelStart;
  const neededForNext = 500 * level;
  const percentage =
    neededForNext > 0 ? (currentLevelXp / neededForNext) * 100 : 0;

  return { currentLevelXp, neededForNext, percentage };
}
