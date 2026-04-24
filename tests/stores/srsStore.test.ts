import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSrsStore } from '../../src/stores/srsStore';
import type { ReviewResult, SrsCard } from '../../src/types/srs';

type SrsPersistedState = {
  readonly cards: readonly SrsCard[];
};

const initialState = useSrsStore.getState();

function resetSrsStore(): void {
  useSrsStore.setState({
    cards: [],
    activeCardIds: [],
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
    lastGrade: null,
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
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-04-18T10:00:00.000Z'));
  resetSrsStore();
  localStorage.clear();
});

describe('useSrsStore', () => {
  it('supports the review flow while keeping the full card collection persisted', () => {
    const cards = [
      makeCard('card-1'),
      makeCard('card-2', { nextReviewDate: '2026-04-20' }),
    ];
    const store = useSrsStore.getState();

    store.setCards(cards);
    store.startReview([cards[0]!]);

    expect(useSrsStore.getState().isReviewActive).toBe(true);
    expect(useSrsStore.getState().activeCardIds).toEqual(['card-1']);
    expect(useSrsStore.getState().cards).toHaveLength(2);
    expect(useSrsStore.getState().stats).toMatchObject({
      totalCards: 2,
      dueToday: 1,
      newToday: 1,
      reviewedToday: 0,
      correctRate: 0,
    });

    const result: ReviewResult = {
      cardId: 'card-1',
      grade: 4,
      reviewedAt: '2026-04-18T10:00:00.000Z',
      responseTimeMs: 1200,
    };

    store.updateCard('card-1', {
      lastReviewDate: '2026-04-18',
      nextReviewDate: '2026-04-19',
      lastGrade: 4,
      repetitions: 1,
    });
    store.recordResult(result);
    store.endReview();

    const state = useSrsStore.getState();
    expect(state.sessionResults).toEqual([result]);
    expect(state.activeCardIds).toEqual([]);
    expect(state.isReviewActive).toBe(false);
    expect(state.stats).toMatchObject({
      totalCards: 2,
      dueToday: 0,
      newToday: 0,
      reviewedToday: 1,
      correctRate: 1,
    });
  });

  it('adds cards without duplicating existing ids and updates stats from card dates', () => {
    const store = useSrsStore.getState();
    const card1 = makeCard('card-1');
    const card2 = makeCard('card-2', { nextReviewDate: '2026-04-20' });

    store.setCards([card1]);
    store.addCards([card1, card2]);
    store.updateCard('card-2', {
      easeFactor: 1.9,
      interval: 8,
      repetitions: 3,
      lastReviewDate: '2026-04-18',
      lastGrade: 0,
      nextReviewDate: '2026-04-26',
      isLeech: true,
      leechCount: 2,
    });

    const state = useSrsStore.getState();
    expect(state.cards).toHaveLength(2);
    expect(state.cards.map((card) => card.id)).toEqual(['card-1', 'card-2']);
    expect(state.cards[1]).toMatchObject({
      easeFactor: 1.9,
      interval: 8,
      repetitions: 3,
      lastReviewDate: '2026-04-18',
      lastGrade: 0,
      nextReviewDate: '2026-04-26',
      isLeech: true,
      leechCount: 2,
    });
    expect(state.stats).toMatchObject({
      totalCards: 2,
      dueToday: 1,
      reviewedToday: 1,
      correctRate: 0,
    });
  });

  it('captures explicit vocabulary entries by vocabulary id and keeps source context persisted', () => {
    const store = useSrsStore.getState();

    store.setCards([makeCard('existing', { vocabularyId: 'v-001' })], '2026-04-18');
    store.captureVocabulary(
      [
        {
          id: 'v-001',
          word: 'abandon',
          phonetic: '/əˈbændən/',
          partOfSpeech: 'verb',
          definitionZh: '放弃',
          examples: ['He abandoned the project.'],
          difficulty: 1,
        },
        {
          id: 'v-002',
          word: 'benevolent',
          phonetic: '/bɪˈnevələnt/',
          partOfSpeech: 'adjective',
          definitionZh: '仁慈的',
          examples: ['A benevolent leader.'],
          difficulty: 3,
        },
      ],
      {
        type: 'story',
        chapterId: 'chapter-02',
        challengeId: 'vocab-story-1',
        label: 'Library vocabulary challenge',
      },
      '2026-04-18',
    );

    const state = useSrsStore.getState();
    expect(state.cards.map((card) => card.vocabularyId)).toEqual(['v-001', 'v-002']);
    expect(state.cards[1]).toMatchObject({
      id: 'srs-v-002',
      nextReviewDate: '2026-04-18',
      word: 'benevolent',
      sourceContext: {
        type: 'story',
        chapterId: 'chapter-02',
        challengeId: 'vocab-story-1',
        label: 'Library vocabulary challenge',
        sentence: 'A benevolent leader.',
      },
    });
    expect(state.stats).toMatchObject({
      totalCards: 2,
      dueToday: 2,
      newToday: 2,
    });

    const persisted = readPersistedSrsState();
    expect(persisted.cards[1]?.sourceContext).toEqual({
      type: 'story',
      chapterId: 'chapter-02',
      challengeId: 'vocab-story-1',
      label: 'Library vocabulary challenge',
      sentence: 'A benevolent leader.',
    });
  });

  it('persists cards only and rebuilds due stats after a fresh hydration', () => {
    const store = useSrsStore.getState();
    store.setCards([
      makeCard('card-1', { nextReviewDate: '2026-04-18' }),
      makeCard('card-2', { nextReviewDate: '2026-04-25' }),
    ]);

    const persisted = readPersistedSrsState();
    expect(persisted.cards).toHaveLength(2);
    expect(persisted.cards.map((card) => card.id)).toEqual(['card-1', 'card-2']);

    useSrsStore.setState({
      cards: persisted.cards,
      activeCardIds: [],
      currentIndex: 0,
      sessionResults: [],
      isReviewActive: false,
      stats: initialState.stats,
    });
    useSrsStore.getState().refreshStats('2026-04-18');

    expect(useSrsStore.getState().stats).toMatchObject({
      totalCards: 2,
      dueToday: 1,
      newToday: 1,
      reviewedToday: 0,
      correctRate: 0,
    });
  });
});
