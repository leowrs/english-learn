import { beforeEach, describe, expect, it } from 'vitest';
import { useSrsStore } from '../../src/stores/srsStore';
import type { ReviewResult, SrsCard, SrsStats } from '../../src/types/srs';

type SrsPersistedState = {
  readonly reviewQueue: readonly SrsCard[];
  readonly stats: SrsStats;
};

const initialState = useSrsStore.getState();

function resetSrsStore(): void {
  useSrsStore.setState({
    reviewQueue: [],
    currentIndex: 0,
    sessionResults: [],
    isReviewActive: false,
    stats: initialState.stats,
  });
}

function makeCard(id: string, overrides: Partial<SrsCard> = {}): SrsCard {
  return {
    id,
    vocabularyId: `vocab-${id}`,
    easeFactor: 2.5,
    interval: 1,
    repetitions: 0,
    nextReviewDate: '2026-04-18',
    lastReviewDate: null,
    isLeech: false,
    leechCount: 0,
    ...overrides,
  };
}

function readPersistedSrsState(): SrsPersistedState {
  const raw = localStorage.getItem('wkc-srs-store');
  expect(raw).not.toBeNull();

  const parsed = JSON.parse(raw ?? 'null') as {
    readonly state?: SrsPersistedState;
  } | null;

  expect(parsed?.state).toBeDefined();
  return parsed!.state!;
}

beforeEach(() => {
  resetSrsStore();
  localStorage.clear();
});

describe('useSrsStore', () => {
  it('supports the review flow from start to finish', () => {
    const cards = [makeCard('card-1'), makeCard('card-2')];
    const store = useSrsStore.getState();

    store.startReview(cards);
    expect(useSrsStore.getState().isReviewActive).toBe(true);
    expect(useSrsStore.getState().reviewQueue).toHaveLength(2);
    expect(useSrsStore.getState().currentIndex).toBe(0);

    const result: ReviewResult = {
      cardId: 'card-1',
      grade: 4,
      reviewedAt: '2026-04-18T10:00:00.000Z',
      responseTimeMs: 1200,
    };

    store.recordResult(result);
    store.advanceCard();
    store.endReview();

    const state = useSrsStore.getState();
    expect(state.sessionResults).toEqual([result]);
    expect(state.currentIndex).toBe(1);
    expect(state.isReviewActive).toBe(false);
  });

  it('adds cards without duplicating existing ids and updates a card', () => {
    const store = useSrsStore.getState();
    const card1 = makeCard('card-1');
    const card2 = makeCard('card-2');

    store.setQueue([card1]);
    store.addCards([card1, card2]);
    store.updateCard('card-2', {
      easeFactor: 1.9,
      interval: 8,
      repetitions: 3,
      lastReviewDate: '2026-04-17',
      nextReviewDate: '2026-04-25',
      isLeech: true,
      leechCount: 2,
    });

    const state = useSrsStore.getState();
    expect(state.reviewQueue).toHaveLength(2);
    expect(state.reviewQueue.map((card) => card.id)).toEqual(['card-1', 'card-2']);
    expect(state.reviewQueue[1]).toMatchObject({
      easeFactor: 1.9,
      interval: 8,
      repetitions: 3,
      lastReviewDate: '2026-04-17',
      nextReviewDate: '2026-04-25',
      isLeech: true,
      leechCount: 2,
    });
  });

  it('persists reviewQueue and stats only', () => {
    const store = useSrsStore.getState();
    const card = makeCard('card-1');
    const stats: SrsStats = {
      totalCards: 24,
      dueToday: 6,
      newToday: 3,
      reviewedToday: 9,
      correctRate: 0.75,
    };

    store.setQueue([card]);
    store.updateStats(stats);

    const persisted = readPersistedSrsState();
    expect(persisted.reviewQueue).toHaveLength(1);
    expect(persisted.reviewQueue[0]?.id).toBe('card-1');
    expect(persisted.stats).toEqual(stats);
  });
});
