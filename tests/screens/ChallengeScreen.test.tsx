/**
 * ChallengeScreen screen-level tests.
 */

import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChallengeScreen, type ChallengeScreenProps } from '../../src/screens/ChallengeScreen';
import type { GrammarQuestion } from '../../src/data/schemas/grammarSchema';
import type { ReadingPassage, ReadingQuestion } from '../../src/data/schemas/readingSchema';
import { SFX_KEYS } from '../../src/systems/audio/audioKeys';

const useChallengeFlowMock = vi.hoisted(() => vi.fn());
const mockPlaySfx = vi.hoisted(() => vi.fn());
const mockRecordPerformance = vi.hoisted(() => vi.fn());
const mockRecordLearning = vi.hoisted(() => vi.fn());
const mockAddXp = vi.hoisted(() => vi.fn());
const mockAddSkillXp = vi.hoisted(() => vi.fn());
const mockProgressQuestByType = vi.hoisted(() => vi.fn());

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
}));

vi.mock('../../src/hooks/useChallengeFlow', () => ({
  useChallengeFlow: useChallengeFlowMock,
}));

vi.mock('../../src/systems/audio/audioManager', () => ({
  playSfx: mockPlaySfx,
}));

vi.mock('../../src/stores/playerStore', () => ({
  usePlayerStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({
      recordPerformance: mockRecordPerformance,
      recordLearning: mockRecordLearning,
      addXp: mockAddXp,
      addSkillXp: mockAddSkillXp,
    }),
}));

vi.mock('../../src/stores/questStore', () => ({
  useQuestStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({
      progressQuestByType: mockProgressQuestByType,
    }),
}));

vi.mock('../../src/components/challenge/ProgressHeader', () => ({
  ProgressHeader: ({ title, onBack }: { title: string; onBack?: () => void }) => (
    <div>
      {onBack && <button onClick={onBack}>Back to Menu</button>}
      <span>{title}</span>
    </div>
  ),
}));

vi.mock('../../src/components/challenge/ChallengeSummary', () => ({
  ChallengeSummary: () => <div>challenge-summary</div>,
}));

vi.mock('../../src/components/mini-games/grammar/GrammarQuiz', () => ({
  GrammarQuiz: () => <div>grammar-quiz</div>,
}));

vi.mock('../../src/components/mini-games/reading/ReadingChallenge', () => ({
  ReadingChallenge: ({ onComplete }: { readonly onComplete: (results: readonly { readonly isCorrect: boolean; readonly score: number; readonly maxScore: number }[]) => void }) => (
    <button onClick={() => onComplete([{ isCorrect: true, score: 10, maxScore: 10 }])}>
      complete-reading
    </button>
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

const grammarQuestion: GrammarQuestion = {
  id: 'grammar-1',
  category: 'tense',
  stem: 'Choose the correct verb form for the sentence.',
  options: ['A', 'B', 'C', 'D'],
  correctIndex: 0,
  explanationEn: 'This sentence requires the present perfect tense.',
  explanationZh: '这个句子需要使用现在完成时。',
  difficulty: 2,
  relatedRule: 'present-perfect',
  source: 'manual',
  tags: ['tense'],
};

const readingPassage: ReadingPassage = {
  id: 'passage-1',
  title: 'A Day at the Academy',
  content: 'A diligent student entered the academy library before dawn. '.repeat(4),
  difficulty: 3,
  genre: 'narrative',
  wordCount: 44,
  source: 'manual',
};

const readingQuestion: ReadingQuestion = {
  id: 'reading-1',
  passageId: 'passage-1',
  stem: 'What does the student do before dawn?',
  options: ['Enters the library', 'Leaves the city', 'Closes the gate', 'Writes a letter'],
  correctIndex: 0,
  explanationEn: 'The passage says the student entered the academy library before dawn.',
  explanationZh: '文章说学生在黎明前进入学院图书馆。',
  questionType: 'detail',
};

describe('ChallengeScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProgressQuestByType.mockReturnValue(0);
  });

  it('shows a visible back button during an active challenge session', () => {
    useChallengeFlowMock.mockReturnValue({
      currentIndex: 0,
      records: [],
      session: null,
      totalTimeMs: 0,
      phase: 'playing',
      handleAnswer: vi.fn(),
    });

    const onBack = vi.fn();
    const props: ChallengeScreenProps = {
      type: 'grammar' as const,
      questions: [grammarQuestion],
      onContinue: vi.fn(),
      onBack,
    };

    render(<ChallengeScreen {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'Back to Menu' }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('plays quest reward feedback after completing a reading challenge', () => {
    mockProgressQuestByType.mockReturnValueOnce(25);

    render(
      <ChallengeScreen
        type="reading"
        passage={readingPassage}
        readingQuestions={[readingQuestion]}
        onContinue={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'complete-reading' }));

    expect(mockRecordPerformance).toHaveBeenCalledWith(expect.objectContaining({
      isCorrect: true,
      difficulty: 3,
    }));
    expect(mockRecordLearning).toHaveBeenCalledWith(expect.objectContaining({
      type: 'reading',
      correct: true,
      score: 10,
    }));
    expect(mockAddXp).toHaveBeenCalledWith(10);
    expect(mockAddSkillXp).toHaveBeenCalledWith('reading', 5);
    expect(mockProgressQuestByType).toHaveBeenCalledWith('reading', 1);
    expect(mockAddXp).toHaveBeenCalledWith(25);
    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.QUEST_REWARD);
    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.CHALLENGE_COMPLETE);
  });
});
