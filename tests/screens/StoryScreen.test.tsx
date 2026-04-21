import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { StoryScreen } from '../../src/screens/StoryScreen';
import { useStoryStore } from '../../src/stores/storyStore';
import type { ChapterData, Character } from '../../src/types/story';
import type { SkillProfile } from '../../src/types/game';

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
  Background: ({ imageUrl }: { imageUrl: string }) => <div data-testid="story-background">{imageUrl}</div>,
}));

vi.mock('../../src/components/story/CharacterDisplay', () => ({
  CharacterDisplay: () => <div data-testid="character-display" />,
}));

vi.mock('../../src/components/story/DialogueBox', () => ({
  DialogueBox: ({ text, onAdvance }: { text: string; onAdvance: () => void }) => (
    <button data-testid="dialogue-box" onClick={onAdvance}>
      {text}
    </button>
  ),
}));

vi.mock('../../src/components/story/ChoicePanel', () => ({
  ChoicePanel: ({ choices }: { choices: readonly { text: string }[] }) => (
    <div data-testid="choice-panel">{choices.map((choice) => choice.text).join(', ')}</div>
  ),
}));

vi.mock('../../src/hooks/useChallengeSession', () => ({
  useChallengeSession: () => ({
    session: { phase: 'idle' },
    startChallenge: vi.fn(),
    completeChallenge: vi.fn(),
    dismissChallenge: vi.fn(),
  }),
}));

vi.mock('../../src/hooks/useContent', () => ({
  useGrammarQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useVocabulary: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useClozeQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useListeningQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useReadingPassages: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
  useReadingQuestions: () => ({ data: [], loading: false, error: null, validationErrors: [] }),
}));

vi.mock('../../src/systems/audio/audioManager', () => ({
  playSfx: vi.fn(),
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
    id: 'shenhe',
    name: 'Shen He',
    nameZh: '沈鹤',
    role: 'mentor',
    description: 'Mentor',
    portraits: { default: '' },
  },
];

function makeChapter(id: string, title: string, firstText: string): ChapterData {
  return {
    id,
    number: id === 'chapter-01' ? 1 : 2,
    title,
    titleZh: title,
    requiredSkills: {},
    characters: ['shenhe'],
    nodes: [
      {
        id: `${id}-start`,
        text: firstText,
        characterId: 'shenhe',
        nextNodeId: `${id}-next`,
      },
      {
        id: `${id}-next`,
        text: `${title} continues`,
      },
    ],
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
  });
}

describe('StoryScreen', () => {
  beforeEach(() => {
    resetStoryStore();
    localStorage.clear();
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
});
