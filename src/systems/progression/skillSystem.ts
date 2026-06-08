/**
 * Skill dimension system for the Word Keeper's Chronicle.
 * Tracks and calculates XP/levels for the six learning dimensions.
 * All functions are pure with zero side effects.
 */

import type { SkillDimension, SkillProfile, SkillState } from '../../types/game';

/** All six skill dimensions in canonical order. */
const ALL_DIMENSIONS: readonly SkillDimension[] = [
  'hearing',
  'reading',
  'grammar',
  'lexicon',
  'expression',
  'synthesis',
] as const;

function normalizeDifficulty(value: number): number {
  if (value === 0) {
    return 0;
  }

  if (!Number.isFinite(value) || value < 0) {
    return 1;
  }

  return Math.max(1, Math.floor(value));
}

function normalizePositiveInteger(value: number): number {
  if (!Number.isFinite(value) || value < 1) {
    return 1;
  }

  return Math.floor(value);
}

function normalizeNonNegativeFinite(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }

  return value;
}

function normalizeSkillXp(value: number, maxXp: number): number {
  if (value === Number.POSITIVE_INFINITY) {
    return maxXp;
  }

  return normalizeNonNegativeFinite(value);
}

/**
 * Calculate XP gain for a specific skill dimension.
 * Base: correct = 5 * difficulty, wrong = 1 * difficulty.
 * The dimension parameter enables future per-dimension scaling.
 */
export function calculateSkillXpGain(
  _dimension: SkillDimension,
  isCorrect: boolean,
  difficulty: number,
): number {
  const normalizedDifficulty = normalizeDifficulty(difficulty);
  return isCorrect ? 5 * normalizedDifficulty : normalizedDifficulty;
}

/**
 * Attempt to level up a skill dimension.
 * If xp >= maxXp, returns a new SkillState with:
 *   level + 1, xp - maxXp, maxXp = 100 * newLevel.
 * Otherwise returns null (no level up).
 */
export function calculateSkillLevelUp(
  currentState: SkillState,
): SkillState | null {
  if (!Number.isFinite(currentState.maxXp) || currentState.maxXp < 1) {
    return null;
  }

  const level = normalizePositiveInteger(currentState.level);
  const maxXp = Math.floor(currentState.maxXp);
  const xp = normalizeSkillXp(currentState.xp, maxXp);

  if (xp < maxXp) {
    return null;
  }

  const newLevel = level + 1;

  return {
    level: newLevel,
    xp: xp - maxXp,
    maxXp: 100 * newLevel,
  };
}

/**
 * Calculate the overall skill level as the average of all six dimensions.
 */
export function getOverallSkillLevel(profile: SkillProfile): number {
  const total = ALL_DIMENSIONS.reduce(
    (sum, dim) => sum + profile[dim].level,
    0,
  );
  return total / ALL_DIMENSIONS.length;
}

/**
 * Find the dimension with the lowest level.
 * On ties, returns the first dimension in canonical order.
 */
export function getWeakestSkill(
  profile: SkillProfile,
): SkillDimension {
  return ALL_DIMENSIONS.reduce((weakest, dim) =>
    profile[dim].level < profile[weakest].level ? dim : weakest,
  );
}

/**
 * Find the dimension with the highest level.
 * On ties, returns the first dimension in canonical order.
 */
export function getStrongestSkill(
  profile: SkillProfile,
): SkillDimension {
  return ALL_DIMENSIONS.reduce((strongest, dim) =>
    profile[dim].level > profile[strongest].level ? dim : strongest,
  );
}

/**
 * Check whether a skill profile meets all given requirements.
 * Each requirement maps a dimension to a minimum level.
 */
export function meetsSkillRequirements(
  profile: SkillProfile,
  requirements: Partial<Record<SkillDimension, number>>,
): boolean {
  return (Object.entries(requirements) as [SkillDimension, number][]).every(
    ([dim, requiredLevel]) => profile[dim].level >= requiredLevel,
  );
}
