/**
 * ReviewScreen screen-level tests.
 */

import type { PropsWithChildren } from 'react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ReviewScreen } from '../../src/screens/ReviewScreen';
import type { SrsCard } from '../../src/types/srs';
import type { VocabularyEntry } from '../../src/data/contentLoader';
import { SFX_KEYS } from '../../src/systems/audio/audioKeys';

interface MockReviewStore {
  reviewQueue: readonly SrsCard[];
  currentIndex: number;
  sessionResults: { cardId: string; grade: 0 | 1 | 2 | 3 | 4 | 5; reviewedAt: string; responseTimeMs: number }[];
  isReviewActive: boolean;
  stats: {
    totalCards: number;
    dueToday: number;
    newToday: number;
    reviewedToday: number;
    correctRate: number;
  };
  startReview: (cards: readonly SrsCard[]) => void;
  recordResult: (result: { cardId: string; grade: 0 | 1 | 2 | 3 | 4 | 5; reviewedAt: string; responseTimeMs: number }) => void;
  advanceCard: () => void;
  endReview: () => void;
  updateStats: (stats: MockReviewStore['stats']) => void;
  setQueue: (cards: readonly SrsCard[]) => void;
  addCards: (cards: readonly SrsCard[]) => void;
  updateCard: (cardId: string, updates: Partial<Pick<SrsCard, 'easeFactor' | 'interval' | 'repetitions' | 'nextReviewDate' | 'lastReviewDate' | 'isLeech' | 'leechCount'>>) => void;
}

const {
  mockPlaySfx,
  mockCalculateSm2,
  mockSeedNewCards,
  mockUseVocabulary,
  mockFlashCard,
  reviewStore,
  playerStore,
  settingsStore,
  seededCard,
  seededVocab,
} = vi.hoisted(() => {
  function createReviewStore(): MockReviewStore {
    const store = {
      reviewQueue: [] as readonly SrsCard[],
      currentIndex: 0,
      sessionResults: [] as MockReviewStore['sessionResults'],
      isReviewActive: false,
      stats: {
        totalCards: 0,
        dueToday: 0,
        newToday: 0,
        reviewedToday: 0,
        correctRate: 0,
      },
    } as MockReviewStore;

    store.startReview = vi.fn((cards) => {
      store.reviewQueue = [...cards];
      store.currentIndex = 0;
      store.sessionResults = [];
      store.isReviewActive = true;
    });
    store.recordResult = vi.fn((result) => {
      store.sessionResults = [...store.sessionResults, result];
    });
    store.advanceCard = vi.fn(() => {
      store.currentIndex += 1;
    });
    store.endReview = vi.fn(() => {
      store.isReviewActive = false;
    });
    store.updateStats = vi.fn((stats) => {
      store.stats = stats;
    });
    store.setQueue = vi.fn((cards) => {
      store.reviewQueue = [...cards];
    });
    store.addCards = vi.fn((cards) => {
      const existingIds = new Set(store.reviewQueue.map((card) => card.id));
      const nextCards = cards.filter((card) => !existingIds.has(card.id));
      if (nextCards.length > 0) {
        store.reviewQueue = [...store.reviewQueue, ...nextCards];
      }
    });
    store.updateCard = vi.fn((cardId, updates) => {
      store.reviewQueue = store.reviewQueue.map((card) =>
        card.id === cardId ? { ...card, ...updates } : card,
      );
    });

    return store;
  }

  function createPlayerStore() {
    return {
      addXp: vi.fn(),
      addSkillXp: vi.fn(),
    };
  }

  const seededVocab: readonly VocabularyEntry[] = [
    {
      id: 'vocab-1',
      word: 'alpha',
      phonetic: '/ˈælfə/',
      partOfSpeech: 'noun',
      definitionEn: 'first letter',
      definitionZh: '首字母',
      examples: ['alpha example'],
      collocations: [],
      difficulty: 1,
      tags: ['basic'],
      source: 'test',
      chapterIds: [],
    },
    {
      id: 'vocab-2',
      word: 'beta',
      phonetic: '/ˈbeɪtə/',
      partOfSpeech: 'noun',
      definitionEn: 'second letter',
      definitionZh: '第二个字母',
      examples: ['beta example'],
      collocations: [],
      difficulty: 2,
      tags: ['basic'],
      source: 'test',
      chapterIds: [],
    },
  ];

  const seededCard: SrsCard = {
    id: 'srs-vocab-2',
    vocabularyId: 'vocab-2',
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate: '2026-04-18',
    lastReviewDate: null,
    isLeech: false,
    leechCount: 0,
    word: 'beta',
    definitionZh: '第二个字母',
    phonetic: '/ˈbeɪtə/',
    partOfSpeech: 'noun',
    examples: ['beta example'],
  };

  const mockFlashCard = vi.fn(({ front, back, onRate }: { front: string; back: string; onRate: (grade: number) => void }) => (
    <div>
      <div>{front}</div>
      <div>{back}</div>
      <button onClick={() => onRate(3)}>Good</button>
      <button onClick={() => onRate(0)}>Again</button>
    </div>
  ));

  return {
    mockPlaySfx: vi.fn(),
    mockCalculateSm2: vi.fn(),
    mockSeedNewCards: vi.fn(),
    mockUseVocabulary: vi.fn(),
    mockFlashCard,
    reviewStore: createReviewStore(),
    playerStore: createPlayerStore(),
    settingsStore: { dailyNewWordLimit: 2 },
    seededCard,
    seededVocab,
  };
});

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, exit, transition, whileHover, whileTap, ...rest } = props;
      return <div {...rest}>{children}</div>;
    },
    button: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, exit, transition, whileHover, whileTap, ...rest } = props;
      return <button {...rest}>{children}</button>;
    },
  },
  AnimatePresence: ({ children }: PropsWithChildren) => <>{children}</>,
}));

vi.mock('../../src/components/common/FlashCard', () => ({
  FlashCard: mockFlashCard,
}));

vi.mock('../../src/components/ui/ProgressBar', () => ({
  ProgressBar: ({ current, max }: { current: number; max: number }) => (
    <div>{`progress:${current}/${max}`}</div>
  ),
}));

vi.mock('../../src/systems/audio/audioManager', () => ({
  playSfx: mockPlaySfx,
}));

vi.mock('../../src/systems/srs/cardSeeder', () => ({
  seedNewCards: mockSeedNewCards,
}));

vi.mock('../../src/systems/srs/sm2', () => ({
  calculateSm2: mockCalculateSm2,
}));

vi.mock('../../src/hooks/useContent', () => ({
  useVocabulary: mockUseVocabulary,
}));

vi.mock('../../src/stores/srsStore', () => ({
  useSrsStore: (selector?: (state: MockReviewStore) => unknown) => (selector ? selector(reviewStore) : reviewStore),
}));

vi.mock('../../src/stores/playerStore', () => ({
  usePlayerStore: (selector?: (state: typeof playerStore) => unknown) => (selector ? selector(playerStore) : playerStore),
}));

vi.mock('../../src/stores/settingsStore', () => ({
  useSettingsStore: (selector?: (state: typeof settingsStore) => unknown) => (selector ? selector(settingsStore) : settingsStore),
}));

function makeCard(id: string, word: string, definitionZh: string): SrsCard {
  return {
    id,
    vocabularyId: id,
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate: '2026-04-18',
    lastReviewDate: null,
    isLeech: false,
    leechCount: 0,
    word,
    definitionZh,
    phonetic: '/phonetic/',
    partOfSpeech: 'noun',
    examples: [`${word} example`],
  };
}

function resetStores() {
  reviewStore.reviewQueue = [];
  reviewStore.currentIndex = 0;
  reviewStore.sessionResults = [];
  reviewStore.isReviewActive = false;
  reviewStore.stats = {
    totalCards: 0,
    dueToday: 0,
    newToday: 0,
    reviewedToday: 0,
    correctRate: 0,
  };
  reviewStore.startReview.mockClear();
  reviewStore.recordResult.mockClear();
  reviewStore.advanceCard.mockClear();
  reviewStore.endReview.mockClear();
  reviewStore.updateStats.mockClear();
  reviewStore.setQueue.mockClear();
  reviewStore.addCards.mockClear();
  reviewStore.updateCard.mockClear();

  playerStore.addXp.mockClear();
  playerStore.addSkillXp.mockClear();

  settingsStore.dailyNewWordLimit = 2;

  mockPlaySfx.mockClear();
  mockCalculateSm2.mockReset();
  mockCalculateSm2.mockReturnValue({
    easeFactor: 2.6,
    interval: 1,
    repetitions: 1,
    nextReviewDate: '2026-04-19',
  });
  mockSeedNewCards.mockReset();
  mockSeedNewCards.mockReturnValue([seededCard]);
  mockUseVocabulary.mockReturnValue({
    data: seededVocab,
    loading: false,
    error: null,
    validationErrors: [],
  });
}

function setEmptyVocabulary() {
  mockUseVocabulary.mockReturnValue({
    data: [],
    loading: false,
    error: null,
    validationErrors: [],
  });
}

describe('ReviewScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-18T10:00:00.000Z'));
    resetStores();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows the empty state when no cards are due and no vocabulary can be seeded', () => {
    setEmptyVocabulary();

    render(<ReviewScreen onBack={vi.fn()} />);

    expect(screen.getByText('Morning Meditation')).toBeInTheDocument();
    expect(screen.getByText('All caught up! No cards due for review right now. Keep exploring challenges to add new vocabulary to your review queue.')).toBeInTheDocument();
    expect(screen.getByText('Start in the Challenge Arena, learn new words, then return here to lock them in with spaced repetition.')).toBeInTheDocument();
  });

  it('renders the back button in the empty state when onBack is provided', () => {
    setEmptyVocabulary();

    render(<ReviewScreen onBack={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Back to Menu' })).toBeInTheDocument();
  });

  it('renders a challenge CTA in the empty state when provided', () => {
    setEmptyVocabulary();

    render(<ReviewScreen onBack={vi.fn()} onStartChallenge={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Start a Challenge' })).toBeInTheDocument();
  });

  it('calls onStartChallenge from the empty-state CTA', () => {
    const onStartChallenge = vi.fn();
    setEmptyVocabulary();

    render(<ReviewScreen onBack={vi.fn()} onStartChallenge={onStartChallenge} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start a Challenge' }));

    expect(onStartChallenge).toHaveBeenCalledTimes(1);
  });

  it('calls onBack when Escape is pressed in the empty state', () => {
    const onBack = vi.fn();
    setEmptyVocabulary();

    render(<ReviewScreen onBack={onBack} />);

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('seeds cards from vocabulary when the queue is empty', () => {
    const { rerender } = render(<ReviewScreen onBack={vi.fn()} />);

    expect(mockSeedNewCards).toHaveBeenCalledWith(seededVocab, new Set<string>(), 2);
    expect(reviewStore.addCards).toHaveBeenCalledWith([seededCard]);
    expect(reviewStore.startReview).toHaveBeenCalledWith([seededCard]);

    rerender(<ReviewScreen onBack={vi.fn()} />);

    expect(screen.getByText('Card 1 of 1')).toBeInTheDocument();
    expect(screen.getByText('beta')).toBeInTheDocument();
    expect(screen.queryByText('Morning Meditation')).not.toBeInTheDocument();
  });

  it('does not seed cards when vocabulary is unavailable', () => {
    setEmptyVocabulary();

    render(<ReviewScreen onBack={vi.fn()} />);

    expect(mockSeedNewCards).not.toHaveBeenCalled();
    expect(reviewStore.addCards).not.toHaveBeenCalled();
  });

  it('does not seed cards when a review session is already active', () => {
    reviewStore.reviewQueue = [makeCard('card-1', 'alpha', '首字母')];
    reviewStore.isReviewActive = true;

    render(<ReviewScreen onBack={vi.fn()} />);

    expect(mockSeedNewCards).not.toHaveBeenCalled();
  });

  it('does not seed cards when the queue already has entries', () => {
    reviewStore.reviewQueue = [makeCard('existing-card', 'omega', '最后一个字母')];

    render(<ReviewScreen onBack={vi.fn()} />);

    expect(mockSeedNewCards).not.toHaveBeenCalled();
  });

  it('renders the active review card and progress', () => {
    reviewStore.reviewQueue = [makeCard('card-1', 'alpha', '首字母')];
    reviewStore.isReviewActive = true;

    render(<ReviewScreen onBack={vi.fn()} />);

    expect(screen.getByText('Card 1 of 1')).toBeInTheDocument();
    expect(screen.getByText('progress:0/1')).toBeInTheDocument();
    expect(screen.getByText('alpha')).toBeInTheDocument();
    expect(screen.getByText('首字母')).toBeInTheDocument();
  });

  it('renders a visible back button during an active review session', () => {
    const onBack = vi.fn();
    reviewStore.reviewQueue = [makeCard('card-1', 'alpha', '首字母')];
    reviewStore.isReviewActive = true;

    render(<ReviewScreen onBack={onBack} />);

    fireEvent.click(screen.getByRole('button', { name: 'Back to Menu' }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('records a correct review and awards XP', () => {
    reviewStore.reviewQueue = [makeCard('card-1', 'alpha', '首字母')];
    reviewStore.isReviewActive = true;

    render(<ReviewScreen onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Good' }));

    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.CORRECT);
    expect(mockCalculateSm2).toHaveBeenCalledWith({ easeFactor: 2.5, interval: 0, repetitions: 0 }, 3, '2026-04-18');
    expect(reviewStore.updateCard).toHaveBeenCalledWith('card-1', {
      easeFactor: 2.6,
      interval: 1,
      repetitions: 1,
      nextReviewDate: '2026-04-19',
      lastReviewDate: '2026-04-18',
    });
    expect(reviewStore.recordResult).toHaveBeenCalledWith(expect.objectContaining({ cardId: 'card-1', grade: 3, responseTimeMs: 0 }));
    expect(playerStore.addXp).toHaveBeenCalledWith(10);
    expect(playerStore.addSkillXp).toHaveBeenCalledWith('lexicon', 5);
  });

  it('records an incorrect review without awarding XP', () => {
    reviewStore.reviewQueue = [makeCard('card-1', 'alpha', '首字母')];
    reviewStore.isReviewActive = true;
    mockFlashCard.mockImplementationOnce(({ onRate }: { onRate: (grade: number) => void }) => (
      <button onClick={() => onRate(0)}>Again</button>
    ));

    render(<ReviewScreen onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Again' }));

    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.INCORRECT);
    expect(reviewStore.recordResult).toHaveBeenCalledWith(expect.objectContaining({ cardId: 'card-1', grade: 0 }));
    expect(playerStore.addXp).not.toHaveBeenCalled();
    expect(playerStore.addSkillXp).not.toHaveBeenCalled();
  });

  it('advances to the next card after a correct answer', () => {
    reviewStore.reviewQueue = [makeCard('card-1', 'alpha', '首字母'), makeCard('card-2', 'beta', '第二个字母')];
    reviewStore.isReviewActive = true;

    render(<ReviewScreen onBack={vi.fn()} />);

    expect(screen.getByText('alpha')).toBeInTheDocument();
    vi.setSystemTime(new Date('2026-04-18T10:00:02.000Z'));
    fireEvent.click(screen.getByRole('button', { name: 'Good' }));

    expect(reviewStore.advanceCard).toHaveBeenCalledTimes(1);
    expect(screen.getByText('beta')).toBeInTheDocument();
    expect(screen.getByText('Card 2 of 2')).toBeInTheDocument();
  });

  it('shows the review summary after the last card', () => {
    reviewStore.reviewQueue = [makeCard('card-1', 'alpha', '首字母')];
    reviewStore.isReviewActive = true;

    render(<ReviewScreen onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Good' }));

    expect(screen.getByText('Review Complete')).toBeInTheDocument();
    expect(screen.getByText('Cards Reviewed').parentElement).toHaveTextContent('1');
    expect(screen.getByText('Accuracy').parentElement).toHaveTextContent('100%');
  });

  it('builds a summary from multiple cards', () => {
    reviewStore.reviewQueue = [makeCard('card-1', 'alpha', '首字母'), makeCard('card-2', 'beta', '第二个字母')];
    reviewStore.isReviewActive = true;

    render(<ReviewScreen onBack={vi.fn()} />);

    vi.setSystemTime(new Date('2026-04-18T10:00:02.000Z'));
    fireEvent.click(screen.getByRole('button', { name: 'Good' }));
    vi.setSystemTime(new Date('2026-04-18T10:00:06.000Z'));
    fireEvent.click(screen.getByRole('button', { name: 'Again' }));

    expect(screen.getByText('Review Complete')).toBeInTheDocument();
    expect(screen.getByText('Cards Reviewed').parentElement).toHaveTextContent('2');
    expect(screen.getByText('Correct').parentElement).toHaveTextContent('1');
    expect(screen.getByText('Incorrect').parentElement).toHaveTextContent('1');
    expect(screen.getByText('Accuracy').parentElement).toHaveTextContent('50%');
    expect(screen.getByText('XP Earned').parentElement).toHaveTextContent('+10');
    expect(screen.getByText('Avg. Time').parentElement).toHaveTextContent('3.0s');
  });

  it('calls onBack from the summary button', () => {
    const onBack = vi.fn();
    reviewStore.reviewQueue = [makeCard('card-1', 'alpha', '首字母')];
    reviewStore.isReviewActive = true;

    render(<ReviewScreen onBack={onBack} />);
    fireEvent.click(screen.getByRole('button', { name: 'Good' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back to Menu' }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('calls onBack when Escape is pressed during the summary state', () => {
    const onBack = vi.fn();
    reviewStore.reviewQueue = [makeCard('card-1', 'alpha', '首字母')];
    reviewStore.isReviewActive = true;

    render(<ReviewScreen onBack={onBack} />);
    fireEvent.click(screen.getByRole('button', { name: 'Good' }));
    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('uses the seeded cards returned from the seeder', () => {
    const secondaryCard = makeCard('seeded-card-2', 'gamma', '第三个字母');
    mockSeedNewCards.mockReturnValue([seededCard, secondaryCard]);

    render(<ReviewScreen onBack={vi.fn()} />);

    expect(reviewStore.addCards).toHaveBeenCalledWith([seededCard, secondaryCard]);
    expect(reviewStore.startReview).toHaveBeenCalledWith([seededCard, secondaryCard]);
  });
});
