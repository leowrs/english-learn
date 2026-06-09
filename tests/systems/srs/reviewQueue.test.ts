import { describe, it, expect } from 'vitest';
import {
  getDueCards,
  getNewCards,
  sortReviewQueue,
} from '../../../src/systems/srs/reviewQueue';
import type { SrsCard } from '../../../src/types/srs';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeCard(overrides: Partial<SrsCard> & { vocabularyId: string }): SrsCard {
  return {
    id: `card-${overrides.vocabularyId}`,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewDate: '2024-06-01',
    lastReviewDate: null,
    lastGrade: null,
    isLeech: false,
    leechCount: 0,
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// getDueCards
// ---------------------------------------------------------------------------

describe('getDueCards', () => {
  const cards: SrsCard[] = [
    makeCard({ vocabularyId: 'a', nextReviewDate: '2024-05-30' }),
    makeCard({ vocabularyId: 'b', nextReviewDate: '2024-06-01' }),
    makeCard({ vocabularyId: 'c', nextReviewDate: '2024-06-02' }),
    makeCard({ vocabularyId: 'd', nextReviewDate: '2024-06-10' }),
  ];

  it('returns cards whose nextReviewDate is on or before today', () => {
    const due = getDueCards(cards, '2024-06-01');
    const ids = due.map((c) => c.vocabularyId);
    expect(ids).toEqual(['a', 'b']);
  });

  it('returns all cards when today is far in the future', () => {
    const due = getDueCards(cards, '2099-01-01');
    expect(due).toHaveLength(4);
  });

  it('returns empty when no cards are due', () => {
    const due = getDueCards(cards, '2024-01-01');
    expect(due).toHaveLength(0);
  });

  it('returns empty for empty input', () => {
    expect(getDueCards([], '2024-06-01')).toEqual([]);
  });

  it('normalizes persisted review datetimes before checking due cards', () => {
    const cardsWithTimes: SrsCard[] = [
      makeCard({ vocabularyId: 'morning', nextReviewDate: '2024-06-01T08:30:00Z' }),
      makeCard({ vocabularyId: 'late', nextReviewDate: '2024-06-01T23:59:59Z' }),
      makeCard({ vocabularyId: 'tomorrow', nextReviewDate: '2024-06-02T00:00:00Z' }),
    ];

    const due = getDueCards(cardsWithTimes, '2024-06-01');

    expect(due.map((card) => card.vocabularyId)).toEqual(['morning', 'late']);
  });

  it('ignores cards with malformed persisted review dates', () => {
    const cardsWithMalformedDates: SrsCard[] = [
      makeCard({ vocabularyId: 'blank', nextReviewDate: '' }),
      makeCard({ vocabularyId: 'nonsense', nextReviewDate: 'not-a-date' }),
      makeCard({ vocabularyId: 'impossible-day', nextReviewDate: '2024-02-30' }),
      makeCard({ vocabularyId: 'bad-suffix', nextReviewDate: '2024-06-01-not-iso' }),
      makeCard({ vocabularyId: 'due', nextReviewDate: '2024-06-01' }),
    ];

    const due = getDueCards(cardsWithMalformedDates, '2024-06-01');

    expect(due.map((card) => card.vocabularyId)).toEqual(['due']);
  });
});

// ---------------------------------------------------------------------------
// getNewCards
// ---------------------------------------------------------------------------

describe('getNewCards', () => {
  it('returns IDs not yet in existing cards, up to limit', () => {
    const result = getNewCards(
      ['a', 'b', 'c', 'd', 'e'],
      ['b', 'd'],
      2,
    );
    expect(result).toEqual(['a', 'c']);
  });

  it('returns fewer than limit when not enough new cards', () => {
    const result = getNewCards(['a', 'b'], ['a', 'b'], 5);
    expect(result).toEqual([]);
  });

  it('respects limit', () => {
    const result = getNewCards(['a', 'b', 'c', 'd'], [], 2);
    expect(result).toEqual(['a', 'b']);
  });

  it('preserves order of allVocabIds', () => {
    const result = getNewCards(['z', 'y', 'x'], [], 3);
    expect(result).toEqual(['z', 'y', 'x']);
  });

  it('returns empty for empty vocab list', () => {
    expect(getNewCards([], [], 10)).toEqual([]);
  });

  it('handles limit of 0', () => {
    expect(getNewCards(['a', 'b'], [], 0)).toEqual([]);
  });

  it('returns empty for NaN, negative infinity, and negative limits', () => {
    expect(getNewCards(['a', 'b'], [], Number.NaN)).toEqual([]);
    expect(getNewCards(['a', 'b'], [], Number.NEGATIVE_INFINITY)).toEqual([]);
    expect(getNewCards(['a', 'b'], [], -1)).toEqual([]);
  });

  it('treats positive infinity as an unbounded limit', () => {
    expect(getNewCards(['a', 'b', 'c'], ['b'], Number.POSITIVE_INFINITY)).toEqual(['a', 'c']);
  });

  it('floors fractional limits before selecting new card IDs', () => {
    expect(getNewCards(['a', 'b', 'c'], [], 1.8)).toEqual(['a']);
  });
});

// ---------------------------------------------------------------------------
// sortReviewQueue
// ---------------------------------------------------------------------------

describe('sortReviewQueue', () => {
  it('sorts overdue cards first (earlier date first)', () => {
    const cards: SrsCard[] = [
      makeCard({ vocabularyId: 'late', nextReviewDate: '2024-06-05' }),
      makeCard({ vocabularyId: 'early', nextReviewDate: '2024-05-01' }),
      makeCard({ vocabularyId: 'mid', nextReviewDate: '2024-05-20' }),
    ];

    const sorted = sortReviewQueue(cards);
    expect(sorted.map((c) => c.vocabularyId)).toEqual(['early', 'mid', 'late']);
  });

  it('sorts by easeFactor (ascending) when dates are equal', () => {
    const cards: SrsCard[] = [
      makeCard({ vocabularyId: 'easy', nextReviewDate: '2024-06-01', easeFactor: 2.8 }),
      makeCard({ vocabularyId: 'hard', nextReviewDate: '2024-06-01', easeFactor: 1.5 }),
      makeCard({ vocabularyId: 'medium', nextReviewDate: '2024-06-01', easeFactor: 2.2 }),
    ];

    const sorted = sortReviewQueue(cards);
    expect(sorted.map((c) => c.vocabularyId)).toEqual(['hard', 'medium', 'easy']);
  });

  it('sorts non-finite ease factors after valid finite ease factors for the same date', () => {
    const cards: SrsCard[] = [
      makeCard({ vocabularyId: 'nan', nextReviewDate: '2024-06-01', easeFactor: Number.NaN }),
      makeCard({ vocabularyId: 'easy', nextReviewDate: '2024-06-01', easeFactor: 2.8 }),
      makeCard({ vocabularyId: 'negative-infinity', nextReviewDate: '2024-06-01', easeFactor: Number.NEGATIVE_INFINITY }),
      makeCard({ vocabularyId: 'hard', nextReviewDate: '2024-06-01', easeFactor: 1.5 }),
      makeCard({ vocabularyId: 'positive-infinity', nextReviewDate: '2024-06-01', easeFactor: Number.POSITIVE_INFINITY }),
    ];

    const sorted = sortReviewQueue(cards);
    expect(sorted.map((c) => c.vocabularyId)).toEqual([
      'hard',
      'easy',
      'nan',
      'negative-infinity',
      'positive-infinity',
    ]);
  });

  it('does not mutate the input array', () => {
    const cards: SrsCard[] = [
      makeCard({ vocabularyId: 'b', nextReviewDate: '2024-06-02' }),
      makeCard({ vocabularyId: 'a', nextReviewDate: '2024-06-01' }),
    ];
    const original = [...cards];
    sortReviewQueue(cards);

    expect(cards.map((c) => c.vocabularyId)).toEqual(original.map((c) => c.vocabularyId));
  });

  it('handles empty array', () => {
    expect(sortReviewQueue([])).toEqual([]);
  });

  it('handles single card', () => {
    const cards = [makeCard({ vocabularyId: 'only' })];
    expect(sortReviewQueue(cards)).toHaveLength(1);
  });
});
