// ============================================================
// SM-2 Spaced Repetition Algorithm — Pure Functions
// ============================================================

/** State of an SRS card relevant to the SM-2 algorithm. */
export interface SrsCardState {
  easeFactor: number;
  interval: number;
  repetitions: number;
}

/** Grade assigned during review (0 = total blackout, 5 = perfect). */
export type ReviewGrade = 0 | 1 | 2 | 3 | 4 | 5;

/** Full SRS card with identity and scheduling metadata. */
export interface SrsCard extends SrsCardState {
  vocabularyId: string;
  nextReviewDate: string; // ISO date (YYYY-MM-DD)
  leechCount: number;
}

/** Result returned by calculateSm2 (card-state + next review date). */
export interface Sm2Result {
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewDate: string; // ISO date (YYYY-MM-DD)
}

// ---- helpers ------------------------------------------------

/** Add `days` to an ISO date string and return a new ISO date string. */
function addDays(isoDate: string, days: number): string {
  const d = new Date(isoDate);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split('T')[0]!;
}

/** Clamp a number to a minimum value. */
function clampMin(value: number, min: number): number {
  return value < min ? min : value;
}

function normalizeEaseFactor(easeFactor: number): number {
  return Number.isFinite(easeFactor) && easeFactor > 0 ? easeFactor : 1.3;
}

function normalizeNonNegativeInteger(value: number): number {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
}

// ---- public API ---------------------------------------------

/**
 * Pure SM-2 calculation.
 *
 * @param card    Current card state (easeFactor, interval, repetitions).
 * @param grade   Review grade 0-5.
 * @param reviewDate  ISO date string for "today" (no Date.now dependency).
 * @returns New Sm2Result with updated scheduling fields.
 */
export function calculateSm2(
  card: SrsCardState,
  grade: ReviewGrade,
  reviewDate: string,
): Sm2Result {
  let easeFactor = normalizeEaseFactor(card.easeFactor);
  let interval = normalizeNonNegativeInteger(card.interval);
  let repetitions = normalizeNonNegativeInteger(card.repetitions);

  if (grade < 3) {
    // ---- fail: reset ----
    repetitions = 0;
    interval = 1;
  } else {
    // ---- pass ----
    if (repetitions === 0) {
      interval = 1;
    } else if (repetitions === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }

    // Update ease factor (SM-2 formula)
    easeFactor =
      easeFactor + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02));

    // Floor at 1.3
    easeFactor = clampMin(easeFactor, 1.3);

    repetitions += 1;
  }

  const nextReviewDate = addDays(reviewDate, interval);

  return { easeFactor, interval, repetitions, nextReviewDate };
}

/**
 * Create a brand-new SRS card for a vocabulary item.
 *
 * @param vocabularyId  Unique identifier for the vocabulary word.
 * @param reviewDate    ISO date string representing "today".
 * @returns A fresh SrsCard ready for its first review.
 */
export function createNewCard(
  vocabularyId: string,
  reviewDate: string,
): SrsCard {
  return {
    vocabularyId,
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate: reviewDate, // due immediately
    leechCount: 0,
  };
}
