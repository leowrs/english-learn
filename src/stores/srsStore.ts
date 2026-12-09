import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  ReviewGrade,
  SrsCard,
  SrsCardSourceContext,
  SrsSeedEntry,
  ReviewResult,
  SrsStats,
} from '../types/srs';
import { getDueCards } from '../systems/srs/reviewQueue';
import { createSrsCardsFromVocabulary } from '../systems/srs/cardSeeder';
import { getLocalDateKey } from '../utils/localDate';
import {
  asBoolean,
  asNonNegativeInteger,
  asNullableString,
  asNumber,
  asString,
  asStringArray,
  createVersionedStorage,
  isRecord,
} from './persistUtils';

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
  readonly captureVocabulary: (
    entries: readonly SrsSeedEntry[],
    sourceContext?: SrsCardSourceContext,
    today?: string,
  ) => void;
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

type SrsStore = SrsStoreState & SrsStoreActions;
type SrsPersistedState = Pick<SrsStoreState, 'cards'>;

const DEFAULT_STATS: SrsStats = {
  totalCards: 0,
  dueToday: 0,
  newToday: 0,
  reviewedToday: 0,
  correctRate: 0,
};
const SRS_STORE_VERSION = 1;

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

function normalizeReviewGrade(value: unknown): ReviewGrade | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 5
    ? (value as ReviewGrade)
    : null;
}

function normalizeSourceContext(value: unknown): SrsCardSourceContext | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const type = asString(value.type, '');
  if (type !== 'story') {
    return undefined;
  }

  const chapterId = asString(value.chapterId, '');
  const challengeId = asString(value.challengeId, '');
  const label = asString(value.label, '');
  const sentence = asString(value.sentence, '');

  return {
    type,
    ...(chapterId ? { chapterId } : {}),
    ...(challengeId ? { challengeId } : {}),
    ...(label ? { label } : {}),
    ...(sentence ? { sentence } : {}),
  };
}

function normalizeSrsCard(value: unknown): SrsCard | null {
  if (!isRecord(value)) {
    return null;
  }

  const id = asString(value.id, '');
  const vocabularyId = asString(value.vocabularyId, '');
  const nextReviewDate = asString(value.nextReviewDate, '');

  if (!id || !vocabularyId || !nextReviewDate) {
    return null;
  }

  const word = typeof value.word === 'string' ? value.word : undefined;
  const definitionZh = typeof value.definitionZh === 'string' ? value.definitionZh : undefined;
  const phonetic = typeof value.phonetic === 'string' ? value.phonetic : undefined;
  const partOfSpeech = typeof value.partOfSpeech === 'string' ? value.partOfSpeech : undefined;
  const examples = asStringArray(value.examples);
  const sourceContext = normalizeSourceContext(value.sourceContext);

  return {
    id,
    vocabularyId,
    easeFactor: Math.max(1.3, asNumber(value.easeFactor, 2.5)),
    interval: Math.max(1, asNonNegativeInteger(value.interval, 1)),
    repetitions: asNonNegativeInteger(value.repetitions, 0),
    nextReviewDate,
    lastReviewDate: asNullableString(value.lastReviewDate, null),
    lastGrade: normalizeReviewGrade(value.lastGrade),
    isLeech: asBoolean(value.isLeech, false),
    leechCount: asNonNegativeInteger(value.leechCount, 0),
    ...(word ? { word } : {}),
    ...(definitionZh ? { definitionZh } : {}),
    ...(phonetic ? { phonetic } : {}),
    ...(partOfSpeech ? { partOfSpeech } : {}),
    ...(examples.length > 0 ? { examples } : {}),
    ...(sourceContext ? { sourceContext } : {}),
  };
}

function normalizeSrsPersistedState(value: unknown): SrsPersistedState {
  if (!isRecord(value) || !Array.isArray(value.cards)) {
    return { cards: [] };
  }

  return {
    cards: dedupeCards(
      value.cards
        .map((card) => normalizeSrsCard(card))
        .filter((card): card is SrsCard => card !== null),
    ),
  };
}

function mergeSrsState(persistedState: unknown, currentState: SrsStore): SrsStore {
  return {
    ...currentState,
    ...normalizeSrsPersistedState(persistedState),
  };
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
          stats: deriveStats(state.cards, getLocalDateKey()),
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
          stats: deriveStats(state.cards, getLocalDateKey()),
        })),

      refreshStats: (today = getLocalDateKey()) =>
        set((state) => ({
          stats: deriveStats(state.cards, today),
        })),

      getDueCards: (today = getLocalDateKey()) => getDueCards(get().cards, today),

      setCards: (cards, today = getLocalDateKey()) =>
        set(() => {
          const nextCards = dedupeCards(cards);
          return {
            cards: nextCards,
            stats: deriveStats(nextCards, today),
          };
        }),

      addCards: (cards, today = getLocalDateKey()) =>
        set((state) => {
          const existingIds = new Set(state.cards.map((card) => card.id));
          const newCards = cards.filter((card) => !existingIds.has(card.id));
          const nextCards = newCards.length > 0 ? [...state.cards, ...newCards] : state.cards;

          return {
            cards: nextCards,
            stats: deriveStats(nextCards, today),
          };
        }),

      captureVocabulary: (entries, sourceContext, today = getLocalDateKey()) =>
        set((state) => {
          const existingVocabularyIds = new Set(state.cards.map((card) => card.vocabularyId));
          const newCards = createSrsCardsFromVocabulary(entries, existingVocabularyIds, {
            today,
            sourceContext,
          });
          const nextCards = newCards.length > 0 ? [...state.cards, ...newCards] : state.cards;

          return {
            cards: nextCards,
            stats: deriveStats(nextCards, today),
          };
        }),

      updateCard: (cardId, updates, today = getLocalDateKey()) =>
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
      version: SRS_STORE_VERSION,
      storage: createVersionedStorage<SrsPersistedState>(),
      partialize: (state): SrsPersistedState => ({
        cards: state.cards,
      }),
      migrate: (persistedState) => normalizeSrsPersistedState(persistedState),
      merge: (persistedState, currentState) => mergeSrsState(persistedState, currentState),
      onRehydrateStorage: () => (state, error) => {
        if (!error) {
          state?.refreshStats();
        }
      },
    },
  ),
);
