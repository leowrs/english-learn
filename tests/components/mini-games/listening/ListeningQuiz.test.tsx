/**
 * ListeningQuiz component tests.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor, act } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { ListeningQuiz } from '../../../../src/components/mini-games/listening/ListeningQuiz';
import type { ListeningQuestion } from '../../../../src/data/schemas/listeningSchema';

const { mockSpeak, mockIsSupported, mockShuffle } = vi.hoisted(() => ({
  mockSpeak: vi.fn(),
  mockIsSupported: vi.fn(),
  mockShuffle: vi.fn((items: readonly unknown[]) => [...items]),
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

vi.mock('../../../../src/systems/audio/speechService', () => ({
  speak: mockSpeak,
  isSupported: mockIsSupported,
}));

vi.mock('../../../../src/utils/shuffle', () => ({
  shuffle: mockShuffle,
}));

const question: ListeningQuestion = {
  id: 'listen-1',
  sentence: 'I am hungry.',
  translation: '我饿了。',
  distractors: ['我很开心。', '我很累。', '我在学习。'],
  difficulty: 3,
  tags: ['daily'],
};

function createDeferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe('ListeningQuiz', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsSupported.mockReturnValue(true);
  });

  it('autoplays on mount and supports replay', async () => {
    const first = createDeferred();
    const second = createDeferred();
    mockSpeak
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    render(<ListeningQuiz question={question} onComplete={() => {}} />);

    expect(mockSpeak).toHaveBeenCalledWith('I am hungry.', 'en-US', 0.85);
    expect(screen.getByRole('button', { name: /playing/i })).toBeInTheDocument();

    await act(async () => {
      first.resolve();
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /replay/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /replay/i }));
    expect(mockSpeak).toHaveBeenCalledTimes(2);
    expect(screen.getByText('× 1')).toBeInTheDocument();

    await act(async () => {
      second.resolve();
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /replay/i })).toBeInTheDocument();
    });
  });

  it('lets the user select an answer and complete the quiz', async () => {
    const autoplay = createDeferred();
    mockSpeak.mockReturnValueOnce(autoplay.promise);

    const onComplete = vi.fn();
    render(<ListeningQuiz question={question} onComplete={onComplete} />);

    await act(async () => {
      autoplay.resolve();
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /replay/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /^A我饿了。$/i }));

    expect(screen.getByText('Correct!')).toBeInTheDocument();
    expect(screen.getByText('Score: 30 / 30')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /continue/i }));

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        isCorrect: true,
        score: 30,
        maxScore: 30,
        replaysUsed: 0,
      }),
    );
  });

  it('pads short distractor lists to keep four answer choices', async () => {
    const autoplay = createDeferred();
    mockSpeak.mockReturnValueOnce(autoplay.promise);
    const shortQuestion: ListeningQuestion = {
      ...question,
      distractors: ['我很开心。'],
    };

    render(<ListeningQuiz question={shortQuestion} onComplete={() => {}} />);

    await act(async () => {
      autoplay.resolve();
    });

    const answerButtons = screen.getAllByRole('button', { name: /^[A-D]/i });

    expect(answerButtons).toHaveLength(4);
    expect(screen.getByRole('button', { name: /^A我饿了。$/i })).toBeInTheDocument();
  });

  it('shuffles answer choices only once when a question mounts', async () => {
    const autoplay = createDeferred();
    mockSpeak.mockReturnValueOnce(autoplay.promise);

    render(<ListeningQuiz question={question} onComplete={() => {}} />);

    await act(async () => {
      autoplay.resolve();
    });

    expect(mockShuffle).toHaveBeenCalledTimes(1);
  });

  it('supports keyboard replay, number selection, and completion', async () => {
    const autoplay = createDeferred();
    const replay = createDeferred();
    mockSpeak
      .mockReturnValueOnce(autoplay.promise)
      .mockReturnValueOnce(replay.promise);

    const onComplete = vi.fn();
    render(<ListeningQuiz question={question} onComplete={onComplete} />);

    await act(async () => {
      autoplay.resolve();
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /replay/i })).toBeInTheDocument();
    });

    fireEvent.keyDown(window, { key: 'R' });
    expect(mockSpeak).toHaveBeenCalledTimes(2);
    expect(screen.getByText('× 1')).toBeInTheDocument();

    await act(async () => {
      replay.resolve();
    });

    fireEvent.keyDown(window, { key: '1' });
    expect(screen.getByText('Correct!')).toBeInTheDocument();

    fireEvent.keyDown(window, { key: 'Enter' });

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({
        isCorrect: true,
        score: 30,
      }),
    );
  });

  it('tracks multiple replays in the replay count', async () => {
    const autoplay = createDeferred();
    const replayOne = createDeferred();
    const replayTwo = createDeferred();
    mockSpeak
      .mockReturnValueOnce(autoplay.promise)
      .mockReturnValueOnce(replayOne.promise)
      .mockReturnValueOnce(replayTwo.promise);

    render(<ListeningQuiz question={question} onComplete={() => {}} />);

    await act(async () => {
      autoplay.resolve();
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /replay/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /replay/i }));
    expect(screen.getByText('× 1')).toBeInTheDocument();

    await act(async () => {
      replayOne.resolve();
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /replay/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /replay/i }));
    expect(screen.getByText('× 2')).toBeInTheDocument();

    await act(async () => {
      replayTwo.resolve();
    });
  });

  it('resets and replays when a same-id question changes content', async () => {
    const autoplayOne = createDeferred();
    const autoplayTwo = createDeferred();
    mockSpeak
      .mockReturnValueOnce(autoplayOne.promise)
      .mockReturnValueOnce(autoplayTwo.promise);

    const nextQuestion: ListeningQuestion = {
      ...question,
      sentence: 'Open the window.',
      translation: '打开窗户。',
      distractors: ['关上门。', '打开书。', '坐下。'],
    };

    const { rerender } = render(<ListeningQuiz question={question} onComplete={() => {}} />);

    await act(async () => {
      autoplayOne.resolve();
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /replay/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /^A我饿了。$/i }));
    expect(screen.getByText('Correct!')).toBeInTheDocument();

    rerender(<ListeningQuiz question={nextQuestion} onComplete={() => {}} />);

    expect(mockSpeak).toHaveBeenLastCalledWith('Open the window.', 'en-US', 0.85);

    await act(async () => {
      autoplayTwo.resolve();
    });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^A打开窗户。$/i })).toBeInTheDocument();
    });

    expect(screen.queryByText('Correct!')).not.toBeInTheDocument();
    expect(screen.queryByText('× 1')).not.toBeInTheDocument();
  });
});
