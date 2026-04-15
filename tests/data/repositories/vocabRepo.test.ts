import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, closeDatabase } from '../../../src/data/database';
import {
  getCard,
  upsertCard,
  getDueCards,
  getLeechCards,
  getCardCount,
} from '../../../src/data/repositories/vocabRepo';

function makeCard(overrides: Record<string, unknown> = {}) {
  return {
    id: 'card-1',
    vocabularyId: 'vocab-1',
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate: '2024-01-15',
    lastReviewDate: null,
    isLeech: false,
    leechCount: 0,
    ...overrides,
  };
}

describe('vocabRepo', () => {
  beforeEach(async () => {
    await initDatabase();
  });

  afterEach(() => {
    closeDatabase();
  });

  describe('getCard', () => {
    it('should return null for a non-existent card', () => {
      expect(getCard('non-existent')).toBeNull();
    });

    it('should return a card after it has been inserted', () => {
      upsertCard(makeCard());
      const card = getCard('vocab-1');
      expect(card).not.toBeNull();
      expect(card!.id).toBe('card-1');
      expect(card!.vocabularyId).toBe('vocab-1');
      expect(card!.easeFactor).toBe(2.5);
      expect(card!.interval).toBe(0);
      expect(card!.repetitions).toBe(0);
      expect(card!.nextReviewDate).toBe('2024-01-15');
      expect(card!.lastReviewDate).toBeNull();
      expect(card!.isLeech).toBe(false);
      expect(card!.leechCount).toBe(0);
      expect(card!.createdAt).toBeDefined();
    });
  });

  describe('upsertCard', () => {
    it('should insert a new card', () => {
      upsertCard(makeCard());
      expect(getCardCount()).toBe(1);
    });

    it('should update an existing card on vocabulary_id conflict', () => {
      upsertCard(makeCard());
      upsertCard(
        makeCard({
          id: 'card-1-v2',
          easeFactor: 2.0,
          interval: 3,
          repetitions: 2,
          nextReviewDate: '2024-01-18',
          lastReviewDate: '2024-01-15',
        })
      );

      const card = getCard('vocab-1');
      expect(card).not.toBeNull();
      expect(card!.easeFactor).toBe(2.0);
      expect(card!.interval).toBe(3);
      expect(card!.repetitions).toBe(2);
      expect(card!.nextReviewDate).toBe('2024-01-18');
      expect(card!.lastReviewDate).toBe('2024-01-15');
      expect(getCardCount()).toBe(1);
    });

    it('should correctly map boolean isLeech to integer', () => {
      upsertCard(makeCard({ isLeech: true, leechCount: 5 }));
      const card = getCard('vocab-1');
      expect(card!.isLeech).toBe(true);
      expect(card!.leechCount).toBe(5);
    });
  });

  describe('getDueCards', () => {
    it('should return empty array when no cards exist', () => {
      expect(getDueCards('2024-01-15')).toEqual([]);
    });

    it('should return cards due on or before the given date', () => {
      upsertCard(makeCard({ id: 'c1', vocabularyId: 'v1', nextReviewDate: '2024-01-14' }));
      upsertCard(makeCard({ id: 'c2', vocabularyId: 'v2', nextReviewDate: '2024-01-15' }));
      upsertCard(makeCard({ id: 'c3', vocabularyId: 'v3', nextReviewDate: '2024-01-16' }));

      const due = getDueCards('2024-01-15');
      expect(due).toHaveLength(2);
      expect(due[0]!.vocabularyId).toBe('v1');
      expect(due[1]!.vocabularyId).toBe('v2');
    });

    it('should return empty when all cards are in the future', () => {
      upsertCard(makeCard({ nextReviewDate: '2024-12-31' }));
      expect(getDueCards('2024-01-01')).toEqual([]);
    });
  });

  describe('getLeechCards', () => {
    it('should return empty array when no leech cards exist', () => {
      upsertCard(makeCard());
      expect(getLeechCards()).toEqual([]);
    });

    it('should return only leech cards', () => {
      upsertCard(makeCard({ id: 'c1', vocabularyId: 'v1', isLeech: false }));
      upsertCard(makeCard({ id: 'c2', vocabularyId: 'v2', isLeech: true, leechCount: 3 }));
      upsertCard(makeCard({ id: 'c3', vocabularyId: 'v3', isLeech: true, leechCount: 5 }));

      const leeches = getLeechCards();
      expect(leeches).toHaveLength(2);
      expect(leeches.every((c) => c.isLeech)).toBe(true);
    });
  });

  describe('getCardCount', () => {
    it('should return 0 when no cards exist', () => {
      expect(getCardCount()).toBe(0);
    });

    it('should return correct count after insertions', () => {
      upsertCard(makeCard({ id: 'c1', vocabularyId: 'v1' }));
      upsertCard(makeCard({ id: 'c2', vocabularyId: 'v2' }));
      upsertCard(makeCard({ id: 'c3', vocabularyId: 'v3' }));
      expect(getCardCount()).toBe(3);
    });
  });
});
