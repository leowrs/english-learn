// ============================================================
// Leech Detection — Pure Functions
// ============================================================

import type { ReviewGrade } from './sm2';

/** Minimum fields needed for leech detection. */
export interface LeechInfo {
  repetitions: number;
  leechCount: number;
}

/** Threshold: a card becomes a leech after this many consecutive failures. */
const LEECH_THRESHOLD = 5;

/**
 * Determine whether a card is currently a leech.
 * A card is a leech if it has failed (leechCount) >= LEECH_THRESHOLD times
 * consecutively.
 */
export function isLeech(card: LeechInfo): boolean {
  return card.leechCount >= LEECH_THRESHOLD;
}

/**
 * Return updated leech tracking fields after a review.
 *
 * - Grade 0-2 (fail): increment leechCount.
 * - Grade 3-5 (pass): reset leechCount to 0.
 *
 * Pure function — does not mutate the input.
 */
export function updateLeechStatus(
  card: LeechInfo,
  grade: ReviewGrade,
): { isLeech: boolean; leechCount: number } {
  const newLeechCount = grade < 3 ? card.leechCount + 1 : 0;
  return {
    isLeech: newLeechCount >= LEECH_THRESHOLD,
    leechCount: newLeechCount,
  };
}
