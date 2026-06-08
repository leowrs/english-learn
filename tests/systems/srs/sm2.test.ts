import { describe, it, expect } from 'vitest';
import {
  calculateSm2,
  createNewCard,
  type SrsCardState,
  type ReviewGrade,
} from '../../../src/systems/srs/sm2';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Convenience: default card state for a brand-new review. */
function freshState(): SrsCardState {
  return { easeFactor: 2.5, interval: 0, repetitions: 0 };
}

/** Run N successful reviews (grade 4) starting from a fresh card. */
function reviewNTimes(n: number, grade: ReviewGrade = 4): SrsCardState {
  let state: SrsCardState = freshState();
  let date = '2024-01-01';
  for (let i = 0; i < n; i++) {
    const result = calculateSm2(state, grade, date);
    state = {
      easeFactor: result.easeFactor,
      interval: result.interval,
      repetitions: result.repetitions,
    };
    date = result.nextReviewDate;
  }
  return state;
}

// ---------------------------------------------------------------------------
// calculateSm2
// ---------------------------------------------------------------------------

describe('calculateSm2', () => {
  // ---- Failure grades (0, 1, 2) -----------------------------------------

  describe('failure grades (0-2)', () => {
    it.each([0, 1, 2] as ReviewGrade[])('grade %i resets repetitions and interval', (grade) => {
      const card: SrsCardState = { easeFactor: 2.5, interval: 10, repetitions: 5 };
      const result = calculateSm2(card, grade, '2024-06-01');

      expect(result.repetitions).toBe(0);
      expect(result.interval).toBe(1);
      expect(result.nextReviewDate).toBe('2024-06-02');
      // ease factor stays unchanged on failure
      expect(result.easeFactor).toBe(2.5);
    });

    it('resets after a long successful streak', () => {
      const streakState = reviewNTimes(10);
      expect(streakState.repetitions).toBe(10);

      const fail = calculateSm2(streakState, 0, '2024-06-01');
      expect(fail.repetitions).toBe(0);
      expect(fail.interval).toBe(1);
    });
  });

  // ---- First review (rep=0) ---------------------------------------------

  describe('first review (repetitions=0)', () => {
    it.each([3, 4, 5] as ReviewGrade[])('grade %i sets interval to 1', (grade) => {
      const result = calculateSm2(freshState(), grade, '2024-01-01');
      expect(result.interval).toBe(1);
      expect(result.repetitions).toBe(1);
      expect(result.nextReviewDate).toBe('2024-01-02');
    });
  });

  // ---- Second review (rep=1) --------------------------------------------

  describe('second review (repetitions=1)', () => {
    it('sets interval to 6', () => {
      const afterFirst = calculateSm2(freshState(), 4, '2024-01-01');
      const state: SrsCardState = {
        easeFactor: afterFirst.easeFactor,
        interval: afterFirst.interval,
        repetitions: afterFirst.repetitions,
      };
      const result = calculateSm2(state, 4, afterFirst.nextReviewDate);

      expect(result.interval).toBe(6);
      expect(result.repetitions).toBe(2);
    });
  });

  // ---- Subsequent reviews (rep >= 2) ------------------------------------

  describe('subsequent reviews (repetitions >= 2)', () => {
    it('calculates interval as round(prevInterval * easeFactor)', () => {
      // After 2 successful grade-4 reviews: rep=2, interval=6, EF=2.5
      const state = reviewNTimes(2);
      expect(state.repetitions).toBe(2);
      expect(state.interval).toBe(6);

      const result = calculateSm2(state, 4, '2024-01-08');
      // interval = round(6 * EF). EF after two grade-4 = 2.5 (no change at grade 4)
      expect(result.interval).toBe(Math.round(6 * state.easeFactor));
      expect(result.repetitions).toBe(3);
    });

    it('grows interval over multiple correct reviews', () => {
      const intervals: number[] = [];
      let state: SrsCardState = freshState();
      let date = '2024-01-01';

      for (let i = 0; i < 6; i++) {
        const r = calculateSm2(state, 5, date);
        intervals.push(r.interval);
        state = { easeFactor: r.easeFactor, interval: r.interval, repetitions: r.repetitions };
        date = r.nextReviewDate;
      }

      // Intervals should be monotonically non-decreasing
      for (let i = 1; i < intervals.length; i++) {
        expect(intervals[i]).toBeGreaterThanOrEqual(intervals[i - 1]!);
      }
    });
  });

  // ---- Ease factor -------------------------------------------------------

  describe('ease factor', () => {
    it('increases for grade 5', () => {
      const result = calculateSm2(freshState(), 5, '2024-01-01');
      expect(result.easeFactor).toBeGreaterThan(2.5);
    });

    it('stays the same for grade 4', () => {
      const result = calculateSm2(freshState(), 4, '2024-01-01');
      expect(result.easeFactor).toBe(2.5);
    });

    it('decreases for grade 3', () => {
      const result = calculateSm2(freshState(), 3, '2024-01-01');
      expect(result.easeFactor).toBeLessThan(2.5);
    });

    it('never drops below 1.3', () => {
      // Repeatedly give grade 3 to drive ease factor down
      let state: SrsCardState = freshState();
      let date = '2024-01-01';

      for (let i = 0; i < 50; i++) {
        const r = calculateSm2(state, 3, date);
        expect(r.easeFactor).toBeGreaterThanOrEqual(1.3);
        state = { easeFactor: r.easeFactor, interval: r.interval, repetitions: r.repetitions };
        date = r.nextReviewDate;
      }
    });

    it('is unchanged on failure grades', () => {
      const card: SrsCardState = { easeFactor: 1.8, interval: 10, repetitions: 5 };
      const result = calculateSm2(card, 1, '2024-06-01');
      expect(result.easeFactor).toBe(1.8);
    });
  });

  // ---- Edge cases --------------------------------------------------------

  describe('edge cases', () => {
    it('borderline pass (grade 3) still advances repetitions', () => {
      const result = calculateSm2(freshState(), 3, '2024-01-01');
      expect(result.repetitions).toBe(1);
      expect(result.interval).toBe(1);
    });

    it('rapid succession of failures keeps resetting', () => {
      let state: SrsCardState = freshState();
      let date = '2024-01-01';

      for (let i = 0; i < 5; i++) {
        const r = calculateSm2(state, 0, date);
        expect(r.repetitions).toBe(0);
        expect(r.interval).toBe(1);
        state = { easeFactor: r.easeFactor, interval: r.interval, repetitions: r.repetitions };
        date = r.nextReviewDate;
      }
    });

    it('handles year boundary correctly', () => {
      const result = calculateSm2(freshState(), 4, '2024-12-31');
      expect(result.nextReviewDate).toBe('2025-01-01');
    });

    it('handles leap year correctly', () => {
      const card: SrsCardState = { easeFactor: 2.5, interval: 0, repetitions: 0 };
      const result = calculateSm2(card, 4, '2024-02-28');
      expect(result.nextReviewDate).toBe('2024-02-29');
    });

    it('normalizes malformed card state before scheduling reviews', () => {
      const malformed: SrsCardState = {
        easeFactor: Number.NaN,
        interval: Number.POSITIVE_INFINITY,
        repetitions: Number.NaN,
      };
      const result = calculateSm2(malformed, 5, '2024-06-01');

      expect(result.easeFactor).toBeGreaterThanOrEqual(1.3);
      expect(result.interval).toBe(1);
      expect(result.repetitions).toBe(1);
      expect(result.nextReviewDate).toBe('2024-06-02');
    });

    it('floors fractional state values and clamps negative state values', () => {
      const fractional = calculateSm2(
        { easeFactor: 2.9, interval: 6.8, repetitions: 2.9 },
        4,
        '2024-06-01',
      );
      expect(fractional.interval).toBe(17);
      expect(fractional.repetitions).toBe(3);

      const negative = calculateSm2(
        { easeFactor: -3, interval: -6, repetitions: -2 },
        4,
        '2024-06-01',
      );
      expect(negative.easeFactor).toBe(1.3);
      expect(negative.interval).toBe(1);
      expect(negative.repetitions).toBe(1);
      expect(negative.nextReviewDate).toBe('2024-06-02');
    });
  });

  // ---- All grade levels --------------------------------------------------

  describe('all grade levels produce valid output', () => {
    it.each([0, 1, 2, 3, 4, 5] as ReviewGrade[])('grade %i returns valid result', (grade) => {
      const result = calculateSm2(freshState(), grade, '2024-06-15');

      expect(result.easeFactor).toBeGreaterThanOrEqual(1.3);
      expect(result.interval).toBeGreaterThanOrEqual(1);
      expect(result.repetitions).toBeGreaterThanOrEqual(0);
      expect(result.nextReviewDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });
});

// ---------------------------------------------------------------------------
// createNewCard
// ---------------------------------------------------------------------------

describe('createNewCard', () => {
  it('creates a card with default values', () => {
    const card = createNewCard('vocab-001', '2024-03-15');

    expect(card.vocabularyId).toBe('vocab-001');
    expect(card.easeFactor).toBe(2.5);
    expect(card.interval).toBe(0);
    expect(card.repetitions).toBe(0);
    expect(card.nextReviewDate).toBe('2024-03-15');
    expect(card.leechCount).toBe(0);
  });

  it('uses the provided review date as next review date', () => {
    const card = createNewCard('vocab-xyz', '2025-12-25');
    expect(card.nextReviewDate).toBe('2025-12-25');
  });

  it('preserves the vocabulary ID exactly', () => {
    const card = createNewCard('some/complex:id-123', '2024-01-01');
    expect(card.vocabularyId).toBe('some/complex:id-123');
  });
});
