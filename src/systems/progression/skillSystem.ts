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
  return isCorrect ? 5 * difficulty : 1 * difficulty;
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
  if (currentState.xp < currentState.maxXp) {
    return null;
  }

  const newLevel = currentState.level + 1;

  return {
    level: newLevel,
    xp: currentState.xp - currentState.maxXp,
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
