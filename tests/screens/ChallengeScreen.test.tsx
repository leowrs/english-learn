/**
 * ChallengeScreen screen-level tests.
 */

import type { PropsWithChildren } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChallengeScreen } from '../../src/screens/ChallengeScreen';
import type { GrammarQuestion } from '../../src/data/schemas/grammarSchema';

const useChallengeFlowMock = vi.hoisted(() => vi.fn());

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
  ReadingChallenge: () => <div>reading-challenge</div>,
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

describe('ChallengeScreen', () => {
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
    const props = {
      type: 'grammar' as const,
      questions: [grammarQuestion],
      onContinue: vi.fn(),
      onBack,
    } as unknown as Parameters<typeof ChallengeScreen>[0];

    render(<ChallengeScreen {...props} />);

    fireEvent.click(screen.getByRole('button', { name: 'Back to Menu' }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
