/**
 * StoryScreen screen-level tests.
 */

import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StoryScreen } from '../../src/screens/StoryScreen';
import { useStoryStore } from '../../src/stores/storyStore';
import type { ChapterData, Character } from '../../src/types/story';
import type { SkillProfile } from '../../src/types/game';
import type { GrammarQuestion } from '../../src/data/schemas/grammarSchema';
import type { VocabularyEntry } from '../../src/types/content';
import { SFX_KEYS } from '../../src/systems/audio/audioKeys';

type MockChallengeSessionState =
  | { readonly phase: 'idle' }
  | { readonly phase: 'active'; readonly type: string; readonly challengeId: string }
  | { readonly phase: 'complete'; readonly score: number; readonly totalQuestions: number };

const challengeSession = vi.hoisted(() => ({
  session: { phase: 'idle' } as MockChallengeSessionState,
  startChallenge: vi.fn(),
  completeChallenge: vi.fn(),
  dismissChallenge: vi.fn(),
}));

const playerStore = vi.hoisted(() => ({
  addXp: vi.fn(),
  addSkillXp: vi.fn(),
  recordPerformance: vi.fn(),
  recordLearning: vi.fn(),
}));

const questStore = vi.hoisted(() => ({
  progressQuestByType: vi.fn(),
}));

const srsStore = vi.hoisted(() => ({
  captureVocabulary: vi.fn(),
}));

const mockPlaySfx = vi.hoisted(() => vi.fn());

const grammarContentState = vi.hoisted(() => ({
  data: [] as readonly GrammarQuestion[],
  loading: false,
  error: null as string | null,
  validationErrors: [] as readonly unknown[],
}));

const vocabularyContentState = vi.hoisted(() => ({
  data: [] as readonly VocabularyEntry[],
  loading: false,
  error: null as string | null,
  validationErrors: [] as readonly unknown[],
}));

vi.mock('../../src/components/story/Background', () => ({
  Background: ({ imageUrl }: { imageUrl: string }) => <div data-testid="story-background">{imageUrl}</div>,
}));

vi.mock('../../src/components/story/CharacterDisplay', () => ({
  CharacterDisplay: () => <div data-testid="character-display" />,
}));

vi.mock('../../src/components/story/DialogueBox', () => ({
  DialogueBox: ({
    text,
    textSpeed,
    onAdvance,
    onTextComplete,
  }: {
    readonly text: string;
    readonly textSpeed?: number;
    readonly onAdvance: () => void;
    readonly onTextComplete?: () => void;
  }) => (
    <div>
      <button data-testid="dialogue-box" onClick={onAdvance}>
        {text}
      </button>
      <div>{`speed:${textSpeed}`}</div>
      <button onClick={onAdvance}>advance-dialogue</button>
      <button onClick={onTextComplete}>complete-text</button>
    </div>
  ),
}));

vi.mock('../../src/components/story/ChoicePanel', () => ({
  ChoicePanel: ({
    choices,
    onChoose,
  }: {
    readonly choices: readonly { text: string }[];
    readonly onChoose: (index: number) => void;
  }) => (
    <div data-testid="choice-panel">
      {choices.map((choice, index) => (
        <button
          key={`${choice.text}-${index}`}
          data-testid="choice-option"
          onClick={() => onChoose(index)}
        >
          {choice.text}
        </button>
      ))}
    </div>
  ),
}));

vi.mock('../../src/components/mini-games/grammar/GrammarQuiz', () => ({
  GrammarQuiz: ({
    question,
    onComplete,
  }: {
    readonly question: { readonly id: string };
    readonly onComplete: (result: {
      readonly isCorrect: boolean;
      readonly score: number;
      readonly maxScore: number;
      readonly timeBonus: number;
    }) => void;
  }) => (
    <div>
      <div>{question.id}</div>
      <button
        onClick={() => onComplete({
          isCorrect: true,
          score: 12,
          maxScore: 15,
          timeBonus: 2,
        })}
      >
        answer-grammar
      </button>
    </div>
  ),
}));

vi.mock('../../src/components/mini-games/vocabulary/VocabularyQuiz', () => ({
  VocabularyQuiz: () => <div>vocabulary-quiz</div>,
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

vi.mock('../../src/hooks/useChallengeSession', () => ({
  useChallengeSession: () => challengeSession,
}));

vi.mock('../../src/hooks/useContent', () => ({
  useGrammarQuestions: () => grammarContentState,
  useVocabulary: () => vocabularyContentState,
  useClozeQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useListeningQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useReadingPassages: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useReadingQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
}));

vi.mock('../../src/systems/audio/audioManager', () => ({
  playSfx: mockPlaySfx,
}));

vi.mock('../../src/stores/playerStore', () => ({
  usePlayerStore: (selector?: (state: typeof playerStore) => unknown) => (selector ? selector(playerStore) : playerStore),
}));

vi.mock('../../src/stores/srsStore', () => ({
  useSrsStore: (selector?: (state: typeof srsStore) => unknown) => (selector ? selector(srsStore) : srsStore),
}));

vi.mock('../../src/stores/questStore', () => ({
  useQuestStore: (selector?: (state: typeof questStore) => unknown) => (selector ? selector(questStore) : questStore),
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

function makeChapter(id: string, title: string, firstText: string): ChapterData {
  return {
    id,
    number: id === 'chapter-01' ? 1 : 2,
    title,
    titleZh: title,
    requiredSkills: {},
    characters: ['mentor'],
    nodes: [
      {
        id: `${id}-start`,
        text: firstText,
        characterId: 'mentor',
        nextNodeId: `${id}-next`,
      },
      {
        id: `${id}-next`,
        text: `${title} continues`,
        characterId: 'mentor',
      },
    ],
  };
}

const autoPlayChapter: ChapterData = {
  id: 'chapter-auto',
  number: 1,
  title: 'Auto Advance',
  titleZh: '自动推进',
  requiredSkills: {},
  characters: ['mentor'],
  nodes: [
    {
      id: 'node-1',
      characterId: 'mentor',
      text: 'First line',
      nextNodeId: 'node-2',
    },
    {
      id: 'node-2',
      characterId: 'mentor',
      text: 'Second line',
    },
  ],
};

const grammarChallengeChapter: ChapterData = {
  id: 'chapter-grammar',
  number: 1,
  title: 'Grammar Trial',
  titleZh: '语法试炼',
  requiredSkills: {},
  characters: ['mentor'],
  nodes: [
    {
      id: 'challenge-node',
      characterId: 'mentor',
      text: 'Face the grammar test.',
      triggerChallenge: {
        type: 'grammar',
        challengeId: 'grammar-1',
      },
      nextNodeId: 'after-challenge',
    },
    {
      id: 'after-challenge',
      characterId: 'mentor',
      text: 'You passed the test.',
    },
  ],
};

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

const branchingChapter: ChapterData = {
  id: 'chapter-choice',
  number: 1,
  title: 'Choice Chapter',
  titleZh: '分支章节',
  requiredSkills: {},
  characters: ['mentor'],
  nodes: [
    {
      id: 'choice-node',
      characterId: 'mentor',
      text: 'Choose your path.',
      choices: [
        { text: 'Path A', nextNodeId: 'path-a' },
        { text: 'Path B', nextNodeId: 'path-b' },
      ],
    },
    {
      id: 'path-a',
      characterId: 'mentor',
      text: 'You chose path A.',
    },
    {
      id: 'path-b',
      characterId: 'mentor',
      text: 'You chose path B.',
    },
  ],
};

const completionChapter: ChapterData = {
  id: 'chapter-complete',
  number: 3,
  title: 'Completion Chapter',
  titleZh: '完成章节',
  requiredSkills: {},
  characters: ['mentor'],
  nodes: [
    {
      id: 'final-node',
      characterId: 'mentor',
      text: 'The chapter resolves.',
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

function makeChapterVocabularyEntry(id: string, word: string, chapterId: string): VocabularyEntry {
  return {
    ...makeVocabularyEntry(id, word),
    chapterIds: [chapterId],
  };
}

function resetStoryStore() {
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

describe('StoryScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    localStorage.clear();
    resetStoryStore();
    challengeSession.session = { phase: 'idle' };
    challengeSession.startChallenge.mockImplementation((type: string, challengeId: string) => {
      challengeSession.session = {
        phase: 'active',
        type,
        challengeId,
      };
    });
    challengeSession.completeChallenge.mockImplementation((score: number, totalQuestions: number) => {
      challengeSession.session = {
        phase: 'complete',
        score,
        totalQuestions,
      };
    });
    challengeSession.dismissChallenge.mockImplementation(() => {
      challengeSession.session = { phase: 'idle' };
    });
    vocabularyContentState.data = [];
    questStore.progressQuestByType.mockReset();
    questStore.progressQuestByType.mockReturnValue(0);
    grammarContentState.data = [
      {
        id: 'grammar-1',
        category: 'clause',
        stem: 'Choose the correct answer.',
        options: ['a', 'b', 'c', 'd'],
        correctIndex: 0,
        explanationEn: 'Because it fits.',
        explanationZh: '因为它正确。',
        difficulty: 3,
        relatedRule: 'clause',
        source: 'manual',
        tags: ['syntax'],
      },
    ];
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('falls back to the first valid node when the persisted node is stale', () => {
    const chapter = makeChapter('chapter-01', 'Chapter One', 'The real opening node');

    useStoryStore.setState({
      currentChapterId: 'chapter-01',
      currentNodeId: 'missing-node',
      visitedNodes: ['missing-node'],
      choicesMade: {},
      isDialogueActive: true,
      completedChapters: [],
    });

    render(
      <StoryScreen
        chapter={chapter}
        characters={characters}
        skills={skills}
        onChapterEnd={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    expect(screen.getByTestId('dialogue-box')).toHaveTextContent('The real opening node');
  });

  it('reinitializes when the selected chapter changes', () => {
    const chapterOne = makeChapter('chapter-01', 'Chapter One', 'Chapter one opening');
    const chapterTwo = makeChapter('chapter-02', 'Chapter Two', 'Chapter two opening');

    const { rerender } = render(
      <StoryScreen
        chapter={chapterOne}
        characters={characters}
        skills={skills}
        onChapterEnd={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    expect(screen.getByTestId('dialogue-box')).toHaveTextContent('Chapter one opening');

    rerender(
      <StoryScreen
        chapter={chapterTwo}
        characters={characters}
        skills={skills}
        onChapterEnd={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    expect(screen.getByTestId('dialogue-box')).toHaveTextContent('Chapter two opening');
  });

  it('does not snap back to the saved start node after advancing dialogue', () => {
    const chapter = makeChapter('chapter-01', 'Chapter One', 'Chapter one opening');

    render(
      <StoryScreen
        chapter={chapter}
        characters={characters}
        skills={skills}
        onChapterEnd={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByTestId('dialogue-box'));

    expect(screen.getByTestId('dialogue-box')).toHaveTextContent('Chapter One continues');
  });

  it('renders a recoverable error state when the chapter has no valid opening node', () => {
    const brokenChapter: ChapterData = {
      id: 'chapter-broken',
      number: 9,
      title: 'Broken Chapter',
      titleZh: 'Broken Chapter',
      requiredSkills: {},
      characters: [],
      nodes: [],
    };

    render(
      <StoryScreen
        chapter={brokenChapter}
        characters={characters}
        skills={skills}
        onChapterEnd={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    expect(screen.getByTestId('story-load-error')).toBeInTheDocument();
    expect(screen.getByText('Unable to Load Chapter')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Restart Chapter' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back to Menu' })).toBeInTheDocument();
  });

  it('passes the configured text speed into the dialogue box', () => {
    render(
      <StoryScreen
        chapter={autoPlayChapter}
        characters={characters}
        skills={skills}
        textSpeed={5}
        onChapterEnd={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    expect(screen.getByText('speed:5')).toBeInTheDocument();
  });

  it('auto-advances to the next line after dialogue text completes', () => {
    render(
      <StoryScreen
        chapter={autoPlayChapter}
        characters={characters}
        skills={skills}
        textSpeed={5}
        autoPlayDialogue
        onChapterEnd={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'complete-text' }));

    act(() => {
      vi.advanceTimersByTime(900);
    });

    expect(screen.getByText('Second line')).toBeInTheDocument();
  });

  it('records inline grammar challenge progress and rewards when completed', () => {
    questStore.progressQuestByType.mockReturnValueOnce(20);

    render(
      <StoryScreen
        chapter={grammarChallengeChapter}
        characters={characters}
        skills={skills}
        onChapterEnd={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'advance-dialogue' }));
    const answerButton = screen.getByRole('button', { name: 'answer-grammar' });
    fireEvent.click(answerButton);
    fireEvent.click(answerButton);

    expect(playerStore.recordPerformance).toHaveBeenCalledWith(expect.objectContaining({
      isCorrect: true,
      difficulty: 3,
      tags: ['syntax'],
    }));
    expect(playerStore.recordLearning).toHaveBeenCalledWith(expect.objectContaining({
      type: 'grammar',
      correct: true,
      difficulty: 3,
      score: 12,
      tags: ['syntax'],
    }));
    expect(playerStore.addXp).toHaveBeenCalledWith(12);
    expect(playerStore.addXp).toHaveBeenCalledWith(20);
    expect(playerStore.addSkillXp).toHaveBeenCalledWith('grammar', 6);
    expect(questStore.progressQuestByType).toHaveBeenCalledWith('grammar', 1);
    expect(playerStore.recordLearning).toHaveBeenCalledTimes(1);
    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.QUEST_REWARD);
  });

  it('captures vocabulary challenge words into the SRS queue when story challenge starts', () => {
    vocabularyContentState.data = [
      makeVocabularyEntry('v-001', 'accord'),
      makeVocabularyEntry('v-002', 'benevolent'),
      makeVocabularyEntry('v-003', 'cascade'),
      makeVocabularyEntry('v-004', 'diligent'),
      makeVocabularyEntry('v-005', 'ephemeral'),
    ];

    render(
      <StoryScreen
        chapter={vocabularyChallengeChapter}
        characters={characters}
        skills={skills}
        onChapterEnd={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'advance-dialogue' }));

    expect(srsStore.captureVocabulary).toHaveBeenCalledTimes(1);
    const [capturedEntries, sourceContext] = srsStore.captureVocabulary.mock.calls[0]!;
    expect(capturedEntries).toHaveLength(5);
    expect(capturedEntries.map((entry: VocabularyEntry) => entry.id).sort()).toEqual([
      'v-001',
      'v-002',
      'v-003',
      'v-004',
      'v-005',
    ]);
    expect(sourceContext).toEqual({
      type: 'story',
      chapterId: 'chapter-vocabulary',
      challengeId: 'vocab-story-1',
      label: 'Vocabulary Trial',
    });
  });

  it('syncs branching progress into the story store after making a choice', () => {
    render(
      <StoryScreen
        chapter={branchingChapter}
        characters={characters}
        skills={skills}
        onChapterEnd={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    fireEvent.click(screen.getAllByTestId('choice-option')[0]!);

    expect(useStoryStore.getState()).toMatchObject({
      currentChapterId: 'chapter-choice',
      currentNodeId: 'path-a',
      choicesMade: { 'choice-node': 0 },
      visitedNodes: ['choice-node', 'path-a'],
      isDialogueActive: true,
    });
  });

  it('renders save and settings controls for story mode', () => {
    const onBack = vi.fn();
    const onOpenSettings = vi.fn();

    render(
      <StoryScreen
        chapter={autoPlayChapter}
        characters={characters}
        skills={skills}
        onChapterEnd={vi.fn()}
        onBack={onBack}
        onOpenSettings={onOpenSettings}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save & Exit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));

    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('saves the current story state into a manual slot', () => {
    render(
      <StoryScreen
        chapter={branchingChapter}
        characters={characters}
        skills={skills}
        onChapterEnd={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Save Slot' }));
    fireEvent.click(screen.getByRole('button', { name: /Save to Slot 1/i }));

    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.SAVE_SLOT);
    expect(useStoryStore.getState().saveSlots).toEqual([
      expect.objectContaining({
        id: 'slot-1',
        chapterId: 'chapter-choice',
        chapterTitle: 'Choice Chapter',
        currentNodeId: 'choice-node',
        previewText: 'Choose your path.',
      }),
    ]);
  });

  it('shows a chapter recap and captures mapped chapter vocabulary before returning to menu', () => {
    const onChapterEnd = vi.fn();
    vocabularyContentState.data = [
      makeChapterVocabularyEntry('v-101', 'threshold', 'chapter-complete'),
      makeChapterVocabularyEntry('v-102', 'inscription', 'chapter-complete'),
      makeVocabularyEntry('v-103', 'unmapped'),
    ];

    render(
      <StoryScreen
        chapter={completionChapter}
        characters={characters}
        skills={skills}
        onChapterEnd={onChapterEnd}
        onBack={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'advance-dialogue' }));

    expect(onChapterEnd).not.toHaveBeenCalled();
    expect(screen.getByText('Chapter Complete')).toBeInTheDocument();
    expect(screen.getByText('Target Words')).toBeInTheDocument();
    expect(screen.getByText('threshold')).toBeInTheDocument();
    expect(screen.getByText('inscription')).toBeInTheDocument();
    expect(srsStore.captureVocabulary).toHaveBeenCalledWith(
      [vocabularyContentState.data[0], vocabularyContentState.data[1]],
      {
        type: 'story',
        chapterId: 'chapter-complete',
        label: 'Completion Chapter',
      },
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(useStoryStore.getState().isDialogueActive).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Return to Menu' }));

    expect(onChapterEnd).toHaveBeenCalledTimes(1);
  });
});
