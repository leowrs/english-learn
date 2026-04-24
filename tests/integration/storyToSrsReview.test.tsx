import type { PropsWithChildren } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StoryScreen } from '../../src/screens/StoryScreen';
import { ReviewScreen } from '../../src/screens/ReviewScreen';
import { useSrsStore } from '../../src/stores/srsStore';
import { useStoryStore } from '../../src/stores/storyStore';
import type { ChapterData, Character } from '../../src/types/story';
import type { SkillProfile } from '../../src/types/game';
import type { VocabularyEntry } from '../../src/types/content';

const playerStore = vi.hoisted(() => ({
  addXp: vi.fn(),
  addSkillXp: vi.fn(),
  recordPerformance: vi.fn(),
  recordLearning: vi.fn(),
}));

const settingsStore = vi.hoisted(() => ({
  dailyNewWordLimit: 5,
}));

const vocabularyContentState = vi.hoisted(() => ({
  data: [] as readonly VocabularyEntry[],
  loading: false,
  error: null as string | null,
  validationErrors: [] as readonly unknown[],
}));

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

vi.mock('../../src/components/story/Background', () => ({
  Background: ({ imageUrl }: { readonly imageUrl: string }) => (
    <div data-testid="story-background">{imageUrl}</div>
  ),
}));

vi.mock('../../src/components/story/CharacterDisplay', () => ({
  CharacterDisplay: () => <div data-testid="character-display" />,
}));

vi.mock('../../src/components/story/DialogueBox', () => ({
  DialogueBox: ({ text, onAdvance }: { readonly text: string; readonly onAdvance: () => void }) => (
    <button data-testid="dialogue-box" onClick={onAdvance}>
      {text}
    </button>
  ),
}));

vi.mock('../../src/components/story/ChoicePanel', () => ({
  ChoicePanel: () => <div data-testid="choice-panel" />,
}));

vi.mock('../../src/components/mini-games/grammar/GrammarQuiz', () => ({
  GrammarQuiz: () => <div>grammar-quiz</div>,
}));

vi.mock('../../src/components/mini-games/vocabulary/VocabularyQuiz', () => ({
  VocabularyQuiz: () => <div>story-vocabulary-quiz</div>,
}));

vi.mock('../../src/components/mini-games/cloze/ClozeQuiz', () => ({
  ClozeQuiz: () => <div>cloze-quiz</div>,
}));

vi.mock('../../src/components/mini-games/listening/ListeningQuiz', () => ({
  ListeningQuiz: () => <div>listening-quiz</div>,
}));

vi.mock('../../src/components/mini-games/reading/ReadingChallenge', () => ({
  ReadingChallenge: () => <div>reading-challenge</div>,
}));

vi.mock('../../src/components/common/FlashCard', () => ({
  FlashCard: ({ front, back, onRate }: {
    readonly front: string;
    readonly back: string;
    readonly onRate: (grade: number) => void;
  }) => (
    <div>
      <div>{front}</div>
      <div>{back}</div>
      <button onClick={() => onRate(3)}>Good</button>
    </div>
  ),
}));

vi.mock('../../src/components/ui/ProgressBar', () => ({
  ProgressBar: ({ current, max }: { readonly current: number; readonly max: number }) => (
    <div>{`progress:${current}/${max}`}</div>
  ),
}));

vi.mock('../../src/systems/audio/audioManager', () => ({
  playSfx: vi.fn(),
}));

vi.mock('../../src/hooks/useContent', () => ({
  useGrammarQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useVocabulary: () => vocabularyContentState,
  useClozeQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useListeningQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useReadingPassages: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useReadingQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
}));

vi.mock('../../src/stores/playerStore', () => ({
  usePlayerStore: (selector?: (state: typeof playerStore) => unknown) => (
    selector ? selector(playerStore) : playerStore
  ),
}));

vi.mock('../../src/stores/settingsStore', () => ({
  useSettingsStore: (selector?: (state: typeof settingsStore) => unknown) => (
    selector ? selector(settingsStore) : settingsStore
  ),
}));

const skills: SkillProfile = {
  hearing: { level: 1, xp: 0, maxXp: 100 },
  reading: { level: 1, xp: 0, maxXp: 100 },
  grammar: { level: 1, xp: 0, maxXp: 100 },
  lexicon: { level: 1, xp: 0, maxXp: 100 },
  expression: { level: 1, xp: 0, maxXp: 100 },
  synthesis: { level: 1, xp: 0, maxXp: 100 },
};

const characters: readonly Character[] = [
  {
    id: 'mentor',
    name: 'Mentor',
    nameZh: '导师',
    role: 'guide',
    description: 'guides the player',
    portraits: { default: 'mentor-default' },
  },
];

const vocabularyChallengeChapter: ChapterData = {
  id: 'chapter-vocabulary',
  number: 2,
  title: 'Vocabulary Trial',
  titleZh: '词汇试炼',
  requiredSkills: {},
  characters: ['mentor'],
  nodes: [
    {
      id: 'vocabulary-node',
      characterId: 'mentor',
      text: 'Name the echoing words.',
      triggerChallenge: {
        type: 'vocabulary',
        challengeId: 'vocab-story-1',
      },
      nextNodeId: 'after-vocabulary',
    },
    {
      id: 'after-vocabulary',
      characterId: 'mentor',
      text: 'The words settle into memory.',
    },
  ],
};

function makeVocabularyEntry(id: string, word: string): VocabularyEntry {
  return {
    id,
    word,
    phonetic: `/${word}/`,
    partOfSpeech: 'noun',
    definitionEn: `${word} definition`,
    definitionZh: `${word} 中文`,
    examples: [`Example for ${word}.`],
    collocations: [],
    difficulty: 2,
    tags: ['story'],
    source: 'manual',
    chapterIds: [],
  };
}

function resetStores(): void {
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

  useStoryStore.setState({
    currentChapterId: '',
    currentNodeId: '',
    visitedNodes: [],
    choicesMade: {},
    isDialogueActive: false,
    completedChapters: [],
    saveSlots: [],
  });
}

async function flushEffects(): Promise<void> {
  await act(async () => {
    await Promise.resolve();
  });
}

describe('story vocabulary to SRS review integration', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-18T10:00:00.000Z'));
    localStorage.clear();
    resetStores();
    vi.clearAllMocks();
    vocabularyContentState.data = [
      makeVocabularyEntry('v-001', 'accord'),
      makeVocabularyEntry('v-002', 'benevolent'),
      makeVocabularyEntry('v-003', 'cascade'),
      makeVocabularyEntry('v-004', 'diligent'),
      makeVocabularyEntry('v-005', 'ephemeral'),
    ];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('makes story vocabulary challenge words immediately reviewable', async () => {
    const { unmount } = render(
      <StoryScreen
        chapter={vocabularyChallengeChapter}
        characters={characters}
        skills={skills}
        onChapterEnd={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('dialogue-box'));

    const capturedCards = useSrsStore.getState().cards;
    expect(capturedCards).toHaveLength(5);
    expect(capturedCards.every((card) => card.nextReviewDate === '2026-04-18')).toBe(true);
    expect(capturedCards.every((card) => card.sourceContext?.chapterId === 'chapter-vocabulary')).toBe(true);

    unmount();

    render(<ReviewScreen onBack={vi.fn()} />);
    await flushEffects();

    const reviewState = useSrsStore.getState();
    expect(reviewState.activeCardIds).toHaveLength(5);
    expect(screen.getByText('Card 1 of 5')).toBeInTheDocument();

    const activeCard = reviewState.cards.find((card) => card.id === reviewState.activeCardIds[0]);
    expect(activeCard?.word).toBeTruthy();
    expect(screen.getByText(activeCard!.word!)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Good' }));

    expect(useSrsStore.getState().sessionResults[0]).toMatchObject({
      cardId: activeCard!.id,
      grade: 3,
    });
  });
});
