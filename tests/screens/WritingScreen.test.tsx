/**
 * WritingScreen screen-level tests.
 */

import type { PropsWithChildren } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { WritingScreen } from '../../src/screens/WritingScreen';
import { SFX_KEYS } from '../../src/systems/audio/audioKeys';
import type { WritingAnswerResult } from '../../src/systems/scoring/writingScorer';
import type { WritingPrompt } from '../../src/data/schemas/writingSchema';

const { mockPlaySfx, promptResults } = vi.hoisted(() => ({
  mockPlaySfx: vi.fn(),
  promptResults: new Map<string, WritingAnswerResult>(),
}));

const playerStore = vi.hoisted(() => ({
  addXp: vi.fn(),
  addSkillXp: vi.fn(),
  recordPerformance: vi.fn(),
  recordLearning: vi.fn(),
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

vi.mock('../../src/systems/audio/audioManager', () => ({
  playSfx: mockPlaySfx,
}));

vi.mock('../../src/stores/playerStore', () => ({
  usePlayerStore: (selector?: (state: typeof playerStore) => unknown) => (selector ? selector(playerStore) : playerStore),
}));

vi.mock('../../src/components/mini-games/writing/WritingExercise', () => ({
  WritingExercise: ({ prompt, onComplete }: { prompt: WritingPrompt; onComplete: (result: WritingAnswerResult) => void }) => (
    <div>
      <div>{prompt.id}</div>
      <div>{prompt.prompt}</div>
      <button onClick={() => onComplete(promptResults.get(prompt.id) ?? {
        score: 0,
        maxScore: 15,
        matchedKeywords: [],
        totalKeywords: prompt.keywords.length,
        meetsLengthRequirement: false,
      })}>
        Complete
      </button>
    </div>
  ),
}));

const prompts: readonly WritingPrompt[] = [
  {
    id: 'prompt-1',
    type: 'rewrite',
    prompt: 'Rewrite the sentence using the target words.',
    referenceAnswer: 'A rewritten sentence.',
    keywords: ['rewrite'],
    hints: ['Use the target word.', 'Keep the meaning.'],
    difficulty: 2,
    tags: ['grammar'],
  },
  {
    id: 'prompt-2',
    type: 'compose',
    prompt: 'Compose a short paragraph about school.',
    referenceAnswer: 'A paragraph about school.',
    keywords: ['school'],
    hints: ['Mention the classroom.', 'Mention learning.'],
    difficulty: 3,
    tags: ['composition'],
  },
];

function renderScreen(overrides: Partial<Parameters<typeof WritingScreen>[0]> = {}) {
  const onBack = vi.fn();

  render(
    <WritingScreen
      prompts={prompts}
      onBack={onBack}
      {...overrides}
    />,
  );

  return { onBack };
}

function setPromptResults(firstScore = 15, secondScore = 0) {
  promptResults.clear();
  promptResults.set('prompt-1', {
    score: firstScore,
    maxScore: 15,
    matchedKeywords: firstScore > 0 ? ['rewrite'] : [],
    totalKeywords: 1,
    meetsLengthRequirement: firstScore > 0,
  });
  promptResults.set('prompt-2', {
    score: secondScore,
    maxScore: 15,
    matchedKeywords: secondScore > 0 ? ['school'] : [],
    totalKeywords: 1,
    meetsLengthRequirement: secondScore > 0,
  });
}

describe('WritingScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setPromptResults();
  });

  it('shows the empty state when no prompts are available', () => {
    render(<WritingScreen prompts={[]} onBack={vi.fn()} />);

    expect(screen.getByText('No writing prompts available.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Back to Menu' })).toBeInTheDocument();
  });

  it('calls onBack from the empty-state button', () => {
    const onBack = vi.fn();

    render(<WritingScreen prompts={[]} onBack={onBack} />);
    fireEvent.click(screen.getByRole('button', { name: 'Back to Menu' }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('calls onBack when Escape is pressed in the empty state', () => {
    const onBack = vi.fn();

    render(<WritingScreen prompts={[]} onBack={onBack} />);
    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('renders the first prompt and the progress counter', () => {
    renderScreen();

    expect(screen.getByText('prompt-1')).toBeInTheDocument();
    expect(screen.getByText('Rewrite the sentence using the target words.')).toBeInTheDocument();
    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(screen.getByText('Writing Workshop')).toBeInTheDocument();
  });

  it('calls onBack from the playing-phase back button', () => {
    const { onBack } = renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('calls onBack when Escape is pressed during play', () => {
    const { onBack } = renderScreen();

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('advances to the second prompt after the first completion', () => {
    renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));

    expect(screen.getByText('prompt-2')).toBeInTheDocument();
    expect(screen.getByText('Compose a short paragraph about school.')).toBeInTheDocument();
    expect(screen.getByText('2/2')).toBeInTheDocument();
  });

  it('plays the correct sound for a positive writing score', () => {
    renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));

    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.CORRECT);
  });

  it('records writing progress and awards XP for successful prompts', () => {
    renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));

    expect(playerStore.recordPerformance).toHaveBeenCalledWith(expect.objectContaining({
      isCorrect: true,
      difficulty: 2,
      tags: ['grammar'],
    }));
    expect(playerStore.recordLearning).toHaveBeenCalledWith(expect.objectContaining({
      type: 'writing',
      correct: true,
      difficulty: 2,
      score: 15,
      tags: ['grammar'],
    }));
    expect(playerStore.addXp).toHaveBeenCalledWith(15);
    expect(playerStore.addSkillXp).toHaveBeenCalledWith('expression', 8);
  });

  it('records incorrect writing attempts without awarding XP', () => {
    setPromptResults(0, 0);

    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));

    expect(playerStore.recordPerformance).toHaveBeenCalledWith(expect.objectContaining({
      isCorrect: false,
      difficulty: 2,
      tags: ['grammar'],
    }));
    expect(playerStore.recordLearning).toHaveBeenCalledWith(expect.objectContaining({
      type: 'writing',
      correct: false,
      difficulty: 2,
      score: 0,
      tags: ['grammar'],
    }));
    expect(playerStore.addXp).not.toHaveBeenCalled();
    expect(playerStore.addSkillXp).not.toHaveBeenCalled();
  });

  it('plays the incorrect sound for a zero writing score', () => {
    setPromptResults(0, 0);

    renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));

    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.INCORRECT);
  });

  it('shows the summary after the final prompt is completed', () => {
    renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));

    expect(screen.getByText('Writing Workshop Complete')).toBeInTheDocument();
    expect(screen.getByText('Exercises')).toBeInTheDocument();
    expect(screen.getByText('XP')).toBeInTheDocument();
  });

  it('shows the combined score and percentage in the summary', () => {
    renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));

    expect(screen.getByText('50%')).toBeInTheDocument();
    expect(screen.getByText('15/30')).toBeInTheDocument();
    expect(screen.getByText('+15')).toBeInTheDocument();
  });

  it('plays the challenge-complete sound at the end of the session', () => {
    renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));

    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.CHALLENGE_COMPLETE);
  });

  it('calls onBack from the summary button', () => {
    const { onBack } = renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Back to Menu' }));

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('calls onBack when Escape is pressed in the summary state', () => {
    const { onBack } = renderScreen();

    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('updates the prompt identifier between exercises', () => {
    renderScreen();

    expect(screen.getByText('prompt-1')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    expect(screen.getByText('prompt-2')).toBeInTheDocument();
  });

  it('keeps the top bar visible while stepping through prompts', () => {
    renderScreen();

    expect(screen.getByText('Writing Workshop')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    expect(screen.getByText('Writing Workshop')).toBeInTheDocument();
  });

  it('shows the summary counts for a single successful attempt', () => {
    promptResults.set('prompt-1', {
      score: 15,
      maxScore: 15,
      matchedKeywords: ['rewrite'],
      totalKeywords: 1,
      meetsLengthRequirement: true,
    });
    promptResults.set('prompt-2', {
      score: 0,
      maxScore: 15,
      matchedKeywords: [],
      totalKeywords: 1,
      meetsLengthRequirement: false,
    });

    renderScreen();
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));

    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('15/30')).toBeInTheDocument();
    expect(screen.getByText('50%')).toBeInTheDocument();
  });
});
