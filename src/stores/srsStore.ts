import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { SrsCard, ReviewResult, SrsStats } from '../types/srs';

interface SrsStoreState {
  readonly reviewQueue: readonly SrsCard[];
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
  readonly updateStats: (stats: SrsStats) => void;
  readonly setQueue: (cards: readonly SrsCard[]) => void;
  readonly addCards: (cards: readonly SrsCard[]) => void;
  readonly updateCard: (cardId: string, updates: Partial<Pick<SrsCard, 'easeFactor' | 'interval' | 'repetitions' | 'nextReviewDate' | 'lastReviewDate' | 'isLeech' | 'leechCount'>>) => void;
}

const DEFAULT_STATS: SrsStats = {
  totalCards: 0,
  dueToday: 0,
  newToday: 0,
  reviewedToday: 0,
  correctRate: 0,
};

export const useSrsStore = create<SrsStoreState & SrsStoreActions>()(
  persist(
  (set) => ({
  reviewQueue: [],
  currentIndex: 0,
  sessionResults: [],
  isReviewActive: false,
  stats: DEFAULT_STATS,

  startReview: (cards) =>
    set({
      reviewQueue: cards,
      currentIndex: 0,
      sessionResults: [],
      isReviewActive: true,
    }),

  recordResult: (result) =>
    set((state) => ({
      sessionResults: [...state.sessionResults, result],
    })),

  advanceCard: () =>
    set((state) => ({
      currentIndex: state.currentIndex + 1,
    })),

  endReview: () => set({ isReviewActive: false }),

  updateStats: (stats) => set({ stats }),

  setQueue: (cards) => set({ reviewQueue: cards }),

  addCards: (cards) =>
    set((state) => {
      const existingIds = new Set(state.reviewQueue.map((c) => c.id));
      const newCards = cards.filter((c) => !existingIds.has(c.id));
      return newCards.length > 0
        ? { reviewQueue: [...state.reviewQueue, ...newCards] }
        : {};
    }),

  updateCard: (cardId, updates) =>
    set((state) => ({
      reviewQueue: state.reviewQueue.map((card) =>
        card.id === cardId ? { ...card, ...updates } : card,
      ),
    })),
}),
    {
      name: 'wkc-srs-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        reviewQueue: state.reviewQueue,
        stats: state.stats,
      }),
    },
  ),
);
