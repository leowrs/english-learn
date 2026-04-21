import { beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StoryScreen } from '../../src/screens/StoryScreen';
import type { ChapterData, Character } from '../../src/types/story';
import type { SkillProfile } from '../../src/types/game';

const playerStore = vi.hoisted(() => ({
  addXp: vi.fn(),
  addSkillXp: vi.fn(),
  recordPerformance: vi.fn(),
  recordLearning: vi.fn(),
}));

const storyStore = vi.hoisted(() => ({
  currentChapterId: '',
  currentNodeId: '',
  completedChapters: [],
  startChapter: vi.fn(),
  advanceToNode: vi.fn(),
  completeChapter: vi.fn(),
}));

const playSfx = vi.hoisted(() => vi.fn());

const grammarContentState = vi.hoisted(() => ({
  data: [] as readonly {
    readonly id: string;
    readonly stem: string;
    readonly options: readonly [string, string, string, string];
    readonly correctIndex: 0 | 1 | 2 | 3;
    readonly explanationEn: string;
    readonly explanationZh: string;
    readonly difficulty: number;
    readonly tags: readonly string[];
    readonly category: 'tense' | 'voice' | 'subjunctive' | 'preposition' | 'article' | 'modal' | 'clause' | 'agreement' | 'situational-grammar' | 'contextual-tense' | 'pragmatic-grammar' | 'conditional-in-context' | 'relative-clauses-in-context';
  }[],
  loading: false,
  error: null as string | null,
  validationErrors: [] as readonly unknown[],
}));

vi.mock('../../src/components/story/Background', () => ({
  Background: ({ imageUrl }: { imageUrl: string }) => <div>{`background:${imageUrl}`}</div>,
}));

vi.mock('../../src/components/story/CharacterDisplay', () => ({
  CharacterDisplay: () => <div>character-display</div>,
}));

vi.mock('../../src/components/story/ChoicePanel', () => ({
  ChoicePanel: () => <div>choice-panel</div>,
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
      <div>{text}</div>
      <div>{`speed:${textSpeed}`}</div>
      <button onClick={onAdvance}>advance-dialogue</button>
      <button onClick={onTextComplete}>complete-text</button>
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

vi.mock('../../src/systems/audio/audioManager', () => ({
  playSfx,
}));

vi.mock('../../src/stores/storyStore', () => ({
  useStoryStore: (selector?: (state: typeof storyStore) => unknown) => (selector ? selector(storyStore) : storyStore),
}));

vi.mock('../../src/stores/playerStore', () => ({
  usePlayerStore: (selector?: (state: typeof playerStore) => unknown) => (selector ? selector(playerStore) : playerStore),
}));

vi.mock('../../src/hooks/useContent', () => ({
  useGrammarQuestions: () => grammarContentState,
  useVocabulary: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useClozeQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useListeningQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useReadingPassages: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useReadingQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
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

describe('StoryScreen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    storyStore.currentChapterId = '';
    storyStore.currentNodeId = '';
    storyStore.completedChapters = [];
    grammarContentState.data = [
      {
        id: 'grammar-1',
        stem: 'Choose the correct answer.',
        options: ['a', 'b', 'c', 'd'],
        correctIndex: 0,
        explanationEn: 'Because it fits.',
        explanationZh: '因为它正确。',
        difficulty: 3,
        tags: ['syntax'],
        category: 'clause',
      },
    ];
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
    fireEvent.click(screen.getByRole('button', { name: 'answer-grammar' }));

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
    expect(playerStore.addSkillXp).toHaveBeenCalledWith('grammar', 6);
  });
});
