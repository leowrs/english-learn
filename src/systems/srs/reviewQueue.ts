// ============================================================
// Review Queue Management — Pure Functions
// ============================================================

import type { SrsCard } from '../../types/srs';

function normalizeIsoDate(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(value);
  if (!match) return null;

  const [, yearText, monthText, dayText] = match;
  const date = `${yearText}-${monthText}-${dayText}`;
  const parsed = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;

  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  if (
    parsed.getUTCFullYear() !== year
    || parsed.getUTCMonth() + 1 !== month
    || parsed.getUTCDate() !== day
  ) {
    return null;
  }

  return date;
}

/**
 * Return cards that are due for review on or before `today`.
 *
 * @param cards  All SRS cards.
 * @param today  ISO date string (YYYY-MM-DD).
 */
export function getDueCards(cards: readonly SrsCard[], today: string): SrsCard[] {
  const normalizedToday = normalizeIsoDate(today);
  if (normalizedToday === null) {
    return [];
  }

  return cards.filter((card) => {
    const nextReviewDate = normalizeIsoDate(card.nextReviewDate);
    return nextReviewDate !== null && nextReviewDate <= normalizedToday;
  });
}

/**
 * Select vocabulary IDs that have no existing SRS card yet,
 * up to the given `limit`.
 *
 * @param allVocabIds      Full list of vocabulary IDs in the course.
 * @param existingCardIds  Vocabulary IDs that already have an SRS card.
 * @param limit            Maximum number of new IDs to return.
 */
export function getNewCards(
  allVocabIds: readonly string[],
  existingCardIds: readonly string[],
  limit: number,
): string[] {
  const normalizedLimit = normalizeCardLimit(limit);
  const existing = new Set(existingCardIds);
  const result: string[] = [];

  for (const id of allVocabIds) {
    if (result.length >= normalizedLimit) break;
    if (!existing.has(id)) {
      result.push(id);
    }
  }

  return result;
}

function normalizeCardLimit(limit: number): number {
  if (Number.isNaN(limit) || limit <= 0) {
    return 0;
  }

  if (limit === Number.POSITIVE_INFINITY) {
    return limit;
  }

  return Math.floor(limit);
}

function normalizeEaseFactorForSort(easeFactor: number): number {
  return Number.isFinite(easeFactor) ? easeFactor : Number.POSITIVE_INFINITY;
}

/**
 * Sort a review queue so that:
 *   1. Overdue cards come first (earlier nextReviewDate = more overdue).
 *   2. Among cards with the same nextReviewDate, lower easeFactor first
 *      (harder words get priority).
 *
 * Returns a new array; the input is not mutated.
 */
export function sortReviewQueue(cards: readonly SrsCard[]): SrsCard[] {
  return [...cards].sort((a, b) => {
    const dateCompare = a.nextReviewDate.localeCompare(b.nextReviewDate);
    if (dateCompare !== 0) return dateCompare;
    return normalizeEaseFactorForSort(a.easeFactor) - normalizeEaseFactorForSort(b.easeFactor);
  });
}
