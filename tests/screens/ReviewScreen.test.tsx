/**
 * ReviewScreen screen-level tests.
 */

import type { PropsWithChildren } from 'react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { ReviewScreen } from '../../src/screens/ReviewScreen';
import { useSrsStore } from '../../src/stores/srsStore';
import type { SrsCard } from '../../src/types/srs';
import type { VocabularyEntry } from '../../src/data/contentLoader';
import { SFX_KEYS } from '../../src/systems/audio/audioKeys';

const {
  mockPlaySfx,
  mockCalculateSm2,
  mockSeedNewCards,
  mockUseVocabulary,
  playerStore,
  questStore,
  settingsStore,
  seededCard,
  seededVocab,
} = vi.hoisted(() => {
  function createPlayerStore() {
    return {
      addXp: vi.fn(),
      addSkillXp: vi.fn(),
      recordLearning: vi.fn(),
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
      source: 'manual',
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
      source: 'manual',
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
    lastGrade: null,
    isLeech: false,
    leechCount: 0,
    word: 'beta',
    definitionZh: '第二个字母',
    phonetic: '/ˈbeɪtə/',
    partOfSpeech: 'noun',
    examples: ['beta example'],
  };

  return {
    mockPlaySfx: vi.fn(),
    mockCalculateSm2: vi.fn(),
    mockSeedNewCards: vi.fn(),
    mockUseVocabulary: vi.fn(),
    playerStore: createPlayerStore(),
    questStore: { progressQuestByType: vi.fn() },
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
  FlashCard: ({ front, back, onRate }: { front: string; back: string; onRate: (grade: number) => void }) => (
    <div>
      <div>{front}</div>
      <div>{back}</div>
      <button onClick={() => onRate(3)}>Good</button>
      <button onClick={() => onRate(0)}>Again</button>
    </div>
  ),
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

vi.mock('../../src/stores/playerStore', () => ({
  usePlayerStore: (selector?: (state: typeof playerStore) => unknown) => (selector ? selector(playerStore) : playerStore),
}));

vi.mock('../../src/stores/settingsStore', () => ({
  useSettingsStore: (selector?: (state: typeof settingsStore) => unknown) => (selector ? selector(settingsStore) : settingsStore),
}));

vi.mock('../../src/stores/questStore', () => ({
  useQuestStore: (selector?: (state: typeof questStore) => unknown) => (selector ? selector(questStore) : questStore),
}));

function makeCard(id: string, word: string, definitionZh: string, overrides: Partial<SrsCard> = {}): SrsCard {
  return {
    id,
    vocabularyId: id,
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate: '2026-04-18',
    lastReviewDate: null,
    lastGrade: null,
    isLeech: false,
    leechCount: 0,
    word,
    definitionZh,
    phonetic: '/phonetic/',
    partOfSpeech: 'noun',
    examples: [`${word} example`],
    ...overrides,
  };
}

function resetStores() {
  useSrsStore.setState({
    cards: [],
    activeCardIds: [],
    currentIndex: 0,
    sessionResults: [],
    isReviewActive: false,
    stats: {
      totalCards: 0,
      dueToday: 0,
      newToday: 0,
      reviewedToday: 0,
      correctRate: 0,
    },
  });

  playerStore.addXp.mockClear();
  playerStore.addSkillXp.mockClear();
  playerStore.recordLearning.mockClear();
  questStore.progressQuestByType.mockReset();
  questStore.progressQuestByType.mockReturnValue(0);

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

async function flushEffects() {
  await act(async () => {
    await Promise.resolve();
  });
}

describe('ReviewScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-18T10:00:00.000Z'));
    resetStores();
    localStorage.clear();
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

  it('seeds cards from vocabulary when nothing is due and starts a session', async () => {
    render(<ReviewScreen onBack={vi.fn()} />);
    await flushEffects();

    expect(mockSeedNewCards).toHaveBeenCalledWith(seededVocab, new Set<string>(), 2);
    expect(screen.getByText('Card 1 of 1')).toBeInTheDocument();
    expect(useSrsStore.getState().cards).toEqual([seededCard]);
    expect(useSrsStore.getState().activeCardIds).toEqual([seededCard.id]);
    expect(screen.getByText('beta')).toBeInTheDocument();
  });

  it('starts a due-card session from persisted cards when re-entering without an active session', async () => {
    useSrsStore.getState().setCards([
      makeCard('card-late', 'late', '迟', { nextReviewDate: '2026-04-18', easeFactor: 2.5 }),
      makeCard('card-early', 'early', '早', { nextReviewDate: '2026-04-17', easeFactor: 2.1 }),
      makeCard('card-future', 'future', '未来', { nextReviewDate: '2026-04-20' }),
    ]);

    render(<ReviewScreen onBack={vi.fn()} />);
    await flushEffects();

    expect(screen.getByText('Card 1 of 2')).toBeInTheDocument();
    expect(useSrsStore.getState().activeCardIds).toEqual(['card-early', 'card-late']);
    expect(screen.getByText('early')).toBeInTheDocument();
  });

  it('resumes a partial active session across remounts', () => {
    const first = makeCard('card-1', 'alpha', '首字母');
    const second = makeCard('card-2', 'beta', '第二个字母');
    const store = useSrsStore.getState();
    store.setCards([first, second]);
    store.startReview([first, second]);
    store.advanceCard();

    const { unmount } = render(<ReviewScreen onBack={vi.fn()} />);
    expect(screen.getByText('beta')).toBeInTheDocument();
    expect(screen.getByText('Card 2 of 2')).toBeInTheDocument();

    unmount();

    render(<ReviewScreen onBack={vi.fn()} />);
    expect(screen.getByText('beta')).toBeInTheDocument();
    expect(screen.getByText('Card 2 of 2')).toBeInTheDocument();
  });

  it('records a correct review, updates card scheduling, and feeds review history', () => {
    questStore.progressQuestByType.mockReturnValueOnce(15);
    const card = makeCard('card-1', 'alpha', '首字母');
    const store = useSrsStore.getState();
    store.setCards([card]);
    store.startReview([card]);

    render(<ReviewScreen onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Good' }));

    const updatedCard = useSrsStore.getState().cards[0]!;
    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.CORRECT);
    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.QUEST_REWARD);
    expect(mockCalculateSm2).toHaveBeenCalledWith({ easeFactor: 2.5, interval: 0, repetitions: 0 }, 3, '2026-04-18');
    expect(updatedCard).toMatchObject({
      easeFactor: 2.6,
      interval: 1,
      repetitions: 1,
      nextReviewDate: '2026-04-19',
      lastReviewDate: '2026-04-18',
      lastGrade: 3,
    });
    expect(useSrsStore.getState().stats).toMatchObject({
      dueToday: 0,
      reviewedToday: 1,
      correctRate: 1,
    });
    expect(playerStore.addXp).toHaveBeenCalledWith(10);
    expect(playerStore.addXp).toHaveBeenCalledWith(15);
    expect(playerStore.addSkillXp).toHaveBeenCalledWith('lexicon', 5);
    expect(questStore.progressQuestByType).toHaveBeenCalledWith('review', 1);
    expect(playerStore.recordLearning).toHaveBeenCalledWith({
      date: '2026-04-18',
      type: 'review',
      correct: true,
      tags: [],
      difficulty: 1,
      score: 10,
    });
  });

  it('marks a repeatedly failed card as a leech', () => {
    const card = { ...makeCard('card-1', 'alpha', '首字母'), leechCount: 4 };
    const store = useSrsStore.getState();
    store.setCards([card]);
    store.startReview([card]);

    render(<ReviewScreen onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Again' }));

    expect(useSrsStore.getState().cards[0]).toMatchObject({
      leechCount: 5,
      isLeech: true,
    });
  });

  it('ignores repeated ratings emitted for the same active card', () => {
    const card = makeCard('card-1', 'alpha', '首字母');
    const store = useSrsStore.getState();
    store.setCards([card]);
    store.startReview([card]);

    render(<ReviewScreen onBack={vi.fn()} />);
    const goodButton = screen.getByRole('button', { name: 'Good' });
    fireEvent.click(goodButton);
    fireEvent.click(goodButton);

    expect(useSrsStore.getState().sessionResults).toHaveLength(1);
    expect(playerStore.recordLearning).toHaveBeenCalledTimes(1);
  });

  it('renders a visible back button during an active review session', () => {
    const onBack = vi.fn();
    const card = makeCard('card-1', 'alpha', '首字母');
    const store = useSrsStore.getState();
    store.setCards([card]);
    store.startReview([card]);

    render(<ReviewScreen onBack={onBack} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back to Menu' }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('shows the summary after the last review card', () => {
    const card = makeCard('card-1', 'alpha', '首字母');
    const store = useSrsStore.getState();
    store.setCards([card]);
    store.startReview([card]);

    render(<ReviewScreen onBack={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Good' }));

    expect(screen.getByText('Review Complete')).toBeInTheDocument();
    expect(screen.getByText('Cards Reviewed').parentElement).toHaveTextContent('1');
    expect(screen.getByText('Accuracy').parentElement).toHaveTextContent('100%');
  });

  it('calls onBack when Escape is pressed in the empty state', () => {
    const onBack = vi.fn();
    setEmptyVocabulary();

    render(<ReviewScreen onBack={onBack} />);
    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
