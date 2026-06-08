import { describe, it, expect } from 'vitest';
import {
  isLeech,
  updateLeechStatus,
  type LeechInfo,
} from '../../../src/systems/srs/leechDetector';
import type { ReviewGrade } from '../../../src/systems/srs/sm2';

// ---------------------------------------------------------------------------
// isLeech
// ---------------------------------------------------------------------------

describe('isLeech', () => {
  it('returns false when leechCount is 0', () => {
    expect(isLeech({ repetitions: 0, leechCount: 0 })).toBe(false);
  });

  it('returns false when leechCount is below threshold (4)', () => {
    expect(isLeech({ repetitions: 0, leechCount: 4 })).toBe(false);
  });

  it('returns true when leechCount reaches threshold (5)', () => {
    expect(isLeech({ repetitions: 0, leechCount: 5 })).toBe(true);
  });

  it('returns true when leechCount exceeds threshold', () => {
    expect(isLeech({ repetitions: 0, leechCount: 10 })).toBe(true);
  });

  it('is independent of repetitions', () => {
    expect(isLeech({ repetitions: 100, leechCount: 5 })).toBe(true);
    expect(isLeech({ repetitions: 100, leechCount: 3 })).toBe(false);
  });

  it('normalizes malformed leech counts before threshold checks', () => {
    expect(isLeech({ repetitions: 0, leechCount: Number.NaN })).toBe(false);
    expect(isLeech({ repetitions: 0, leechCount: Number.POSITIVE_INFINITY })).toBe(false);
    expect(isLeech({ repetitions: 0, leechCount: Number.NEGATIVE_INFINITY })).toBe(false);
    expect(isLeech({ repetitions: 0, leechCount: -3 })).toBe(false);
    expect(isLeech({ repetitions: 0, leechCount: 4.9 })).toBe(false);
    expect(isLeech({ repetitions: 0, leechCount: 5.1 })).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// updateLeechStatus
// ---------------------------------------------------------------------------

describe('updateLeechStatus', () => {
  describe('on failure (grade 0-2)', () => {
    it.each([0, 1, 2] as ReviewGrade[])('grade %i increments leechCount', (grade) => {
      const card: LeechInfo = { repetitions: 0, leechCount: 2 };
      const result = updateLeechStatus(card, grade);
      expect(result.leechCount).toBe(3);
      expect(result.isLeech).toBe(false);
    });

    it('becomes leech on 5th consecutive failure', () => {
      const card: LeechInfo = { repetitions: 0, leechCount: 4 };
      const result = updateLeechStatus(card, 0);
      expect(result.leechCount).toBe(5);
      expect(result.isLeech).toBe(true);
    });

    it('stays leech when already above threshold', () => {
      const card: LeechInfo = { repetitions: 0, leechCount: 7 };
      const result = updateLeechStatus(card, 1);
      expect(result.leechCount).toBe(8);
      expect(result.isLeech).toBe(true);
    });

    it('normalizes malformed leech counts before incrementing', () => {
      expect(updateLeechStatus({ repetitions: 0, leechCount: Number.NaN }, 0)).toEqual({
        isLeech: false,
        leechCount: 1,
      });
      expect(updateLeechStatus({ repetitions: 0, leechCount: Number.POSITIVE_INFINITY }, 0)).toEqual({
        isLeech: false,
        leechCount: 1,
      });
      expect(updateLeechStatus({ repetitions: 0, leechCount: -2 }, 0)).toEqual({
        isLeech: false,
        leechCount: 1,
      });
      expect(updateLeechStatus({ repetitions: 0, leechCount: 4.9 }, 0)).toEqual({
        isLeech: true,
        leechCount: 5,
      });
    });
  });

  describe('on success (grade 3-5)', () => {
    it.each([3, 4, 5] as ReviewGrade[])('grade %i resets leechCount to 0', (grade) => {
      const card: LeechInfo = { repetitions: 0, leechCount: 3 };
      const result = updateLeechStatus(card, grade);
      expect(result.leechCount).toBe(0);
      expect(result.isLeech).toBe(false);
    });

    it('un-leeches a card that was a leech', () => {
      const card: LeechInfo = { repetitions: 0, leechCount: 10 };
      const result = updateLeechStatus(card, 4);
      expect(result.leechCount).toBe(0);
      expect(result.isLeech).toBe(false);
    });
  });

  describe('does not mutate input', () => {
    it('returns new object, original unchanged', () => {
      const card: LeechInfo = { repetitions: 5, leechCount: 3 };
      const result = updateLeechStatus(card, 0);
      expect(card.leechCount).toBe(3); // unchanged
      expect(result.leechCount).toBe(4); // new value
    });
  });

  describe('integration: progressive failure to leech', () => {
    it('reaches leech after 5 consecutive failures from zero', () => {
      let card: LeechInfo = { repetitions: 0, leechCount: 0 };

      for (let i = 1; i <= 4; i++) {
        const result = updateLeechStatus(card, 0);
        expect(result.isLeech).toBe(false);
        card = { ...card, leechCount: result.leechCount };
      }

      const finalResult = updateLeechStatus(card, 0);
      expect(finalResult.isLeech).toBe(true);
      expect(finalResult.leechCount).toBe(5);
    });

    it('resets progress on a single success', () => {
      let card: LeechInfo = { repetitions: 0, leechCount: 0 };

      // Fail 4 times
      for (let i = 0; i < 4; i++) {
        const r = updateLeechStatus(card, 0);
        card = { ...card, leechCount: r.leechCount };
      }
      expect(card.leechCount).toBe(4);

      // One success resets
      const success = updateLeechStatus(card, 4);
      expect(success.leechCount).toBe(0);
      expect(success.isLeech).toBe(false);
    });
  });
});
