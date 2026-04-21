import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { SrsCard, ReviewResult, SrsStats } from '../types/srs';
import { getDueCards } from '../systems/srs/reviewQueue';

interface SrsStoreState {
  readonly cards: readonly SrsCard[];
  readonly activeCardIds: readonly string[];
  readonly currentIndex: number;
  readonly sessionResults: readonly ReviewResult[];
  readonly isReviewActive: boolean;
  readonly stats: SrsStats;
}

interface SrsStoreActions {
  readonly startReview: (cards: readonly SrsCard[]) => void;
  readonly recordResult: (result: ReviewResult) => void;
  readonly advanceCard: () => void;
  readonly endReview: () => void;
  readonly refreshStats: (today?: string) => void;
  readonly getDueCards: (today?: string) => readonly SrsCard[];
  readonly setCards: (cards: readonly SrsCard[], today?: string) => void;
  readonly addCards: (cards: readonly SrsCard[], today?: string) => void;
  readonly updateCard: (
    cardId: string,
    updates: Partial<
      Pick<
        SrsCard,
        | 'easeFactor'
        | 'interval'
        | 'repetitions'
        | 'nextReviewDate'
        | 'lastReviewDate'
        | 'lastGrade'
        | 'isLeech'
        | 'leechCount'
      >
    >,
    today?: string,
  ) => void;
}

const DEFAULT_STATS: SrsStats = {
  totalCards: 0,
  dueToday: 0,
  newToday: 0,
  reviewedToday: 0,
  correctRate: 0,
};

function getToday(): string {
  return new Date().toISOString().split('T')[0]!;
}

function deriveStats(cards: readonly SrsCard[], today: string): SrsStats {
  const reviewedTodayCards = cards.filter((card) => card.lastReviewDate === today);
  const correctToday = reviewedTodayCards.filter((card) => (card.lastGrade ?? -1) >= 3).length;

  return {
    totalCards: cards.length,
    dueToday: getDueCards(cards, today).length,
    newToday: cards.filter((card) => card.lastReviewDate === null && card.nextReviewDate <= today).length,
    reviewedToday: reviewedTodayCards.length,
    correctRate: reviewedTodayCards.length > 0 ? correctToday / reviewedTodayCards.length : 0,
  };
}

function dedupeCards(cards: readonly SrsCard[]): readonly SrsCard[] {
  const seen = new Set<string>();
  const unique: SrsCard[] = [];

  for (const card of cards) {
    if (seen.has(card.id)) {
      continue;
    }
    seen.add(card.id);
    unique.push(card);
  }

  return unique;
}

export const useSrsStore = create<SrsStoreState & SrsStoreActions>()(
  persist(
    (set, get) => ({
      cards: [],
      activeCardIds: [],
      currentIndex: 0,
      sessionResults: [],
      isReviewActive: false,
      stats: DEFAULT_STATS,

      startReview: (cards) =>
        set({
          activeCardIds: cards.map((card) => card.id),
          currentIndex: 0,
          sessionResults: [],
          isReviewActive: cards.length > 0,
        }),

      recordResult: (result) =>
        set((state) => ({
          sessionResults: [...state.sessionResults, result],
          stats: deriveStats(state.cards, getToday()),
        })),

      advanceCard: () =>
        set((state) => ({
          currentIndex: state.currentIndex + 1,
        })),

      endReview: () =>
        set((state) => ({
          activeCardIds: [],
          currentIndex: 0,
          isReviewActive: false,
          stats: deriveStats(state.cards, getToday()),
        })),

      refreshStats: (today = getToday()) =>
        set((state) => ({
          stats: deriveStats(state.cards, today),
        })),

      getDueCards: (today = getToday()) => getDueCards(get().cards, today),

      setCards: (cards, today = getToday()) =>
        set(() => {
          const nextCards = dedupeCards(cards);
          return {
            cards: nextCards,
            stats: deriveStats(nextCards, today),
          };
        }),

      addCards: (cards, today = getToday()) =>
        set((state) => {
          const existingIds = new Set(state.cards.map((card) => card.id));
          const newCards = cards.filter((card) => !existingIds.has(card.id));
          const nextCards = newCards.length > 0 ? [...state.cards, ...newCards] : state.cards;

          return {
            cards: nextCards,
            stats: deriveStats(nextCards, today),
          };
        }),

      updateCard: (cardId, updates, today = getToday()) =>
        set((state) => {
          const nextCards = state.cards.map((card) =>
            card.id === cardId ? { ...card, ...updates } : card,
          );

          return {
            cards: nextCards,
            stats: deriveStats(nextCards, today),
          };
        }),
    }),
    {
      name: 'wkc-srs-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        cards: state.cards,
      }),
      onRehydrateStorage: () => (state, error) => {
        if (!error) {
          state?.refreshStats();
        }
      },
    },
  ),
);
