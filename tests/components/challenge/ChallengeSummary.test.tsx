/**
 * ChallengeSummary component tests.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ChallengeSummary } from '../../../src/components/challenge/ChallengeSummary';

// Mock framer-motion to avoid animation issues in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, transition, whileHover, whileTap, ...rest } = props;
      return <div {...rest}>{children}</div>;
    },
    button: ({ children, ...props }: React.PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, transition, whileHover, whileTap, ...rest } = props;
      return <button {...rest}>{children}</button>;
    },
  },
}));

const baseRecords = [
  { questionIndex: 0, isCorrect: true, score: 20, maxScore: 24 },
  { questionIndex: 1, isCorrect: false, score: 0, maxScore: 24 },
  { questionIndex: 2, isCorrect: true, score: 24, maxScore: 24 },
];

describe('ChallengeSummary', () => {
  it('renders title with Complete suffix', () => {
    render(
      <ChallengeSummary
        title="Grammar Quiz"
        totalScore={44}
        maxPossibleScore={72}
        totalTimeMs={30000}
        session={{ correct: 2, total: 3 }}
        records={baseRecords}
        onContinue={() => {}}
      />,
    );
    expect(screen.getByText('Grammar Quiz Complete')).toBeTruthy();
  });

  it('displays percentage correctly', () => {
    render(
      <ChallengeSummary
        title="Test"
        totalScore={50}
        maxPossibleScore={100}
        totalTimeMs={10000}
        session={{ correct: 1, total: 2 }}
        records={[
          { questionIndex: 0, isCorrect: true, score: 50, maxScore: 50 },
          { questionIndex: 1, isCorrect: false, score: 0, maxScore: 50 },
        ]}
        onContinue={() => {}}
      />,
    );
    expect(screen.getByText('50%')).toBeTruthy();
  });

  it('displays time formatted', () => {
    render(
      <ChallengeSummary
        title="Test"
        totalScore={10}
        maxPossibleScore={20}
        totalTimeMs={65000}
        session={{ correct: 1, total: 2 }}
        records={[{ questionIndex: 0, isCorrect: true, score: 10, maxScore: 20 }]}
        onContinue={() => {}}
      />,
    );
    expect(screen.getByText('Time: 1m 5s')).toBeTruthy();
  });

  it('shows correct/wrong counts from session', () => {
    render(
      <ChallengeSummary
        title="Test"
        totalScore={44}
        maxPossibleScore={72}
        totalTimeMs={30000}
        session={{ correct: 2, total: 3 }}
        records={baseRecords}
        onContinue={() => {}}
      />,
    );
    expect(screen.getByText('2')).toBeTruthy(); // correct
    expect(screen.getByText('1')).toBeTruthy(); // wrong
  });

  it('renders per-question breakdown', () => {
    render(
      <ChallengeSummary
        title="Test"
        totalScore={44}
        maxPossibleScore={72}
        totalTimeMs={30000}
        session={{ correct: 2, total: 3 }}
        records={baseRecords}
        onContinue={() => {}}
      />,
    );
    expect(screen.getByText('Question 1')).toBeTruthy();
    expect(screen.getByText('Question 2')).toBeTruthy();
    expect(screen.getByText('Question 3')).toBeTruthy();
  });

  it('calls onContinue when continue button is clicked', () => {
    const onContinue = vi.fn();
    render(
      <ChallengeSummary
        title="Test"
        totalScore={10}
        maxPossibleScore={20}
        totalTimeMs={5000}
        session={{ correct: 1, total: 1 }}
        records={[{ questionIndex: 0, isCorrect: true, score: 10, maxScore: 20 }]}
        onContinue={onContinue}
      />,
    );
    fireEvent.click(screen.getByText('Continue'));
    expect(onContinue).toHaveBeenCalledOnce();
  });

  it('calls onContinue on Escape key press', () => {
    const onContinue = vi.fn();
    render(
      <ChallengeSummary
        title="Test"
        totalScore={10}
        maxPossibleScore={20}
        totalTimeMs={5000}
        session={null}
        records={[{ questionIndex: 0, isCorrect: true, score: 10, maxScore: 20 }]}
        onContinue={onContinue}
      />,
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onContinue).toHaveBeenCalledOnce();
  });

  it('only continues once across repeated keyboard and button actions', () => {
    const onContinue = vi.fn();
    render(
      <ChallengeSummary
        title="Test"
        totalScore={10}
        maxPossibleScore={20}
        totalTimeMs={5000}
        session={null}
        records={[{ questionIndex: 0, isCorrect: true, score: 10, maxScore: 20 }]}
        onContinue={onContinue}
      />,
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.click(screen.getByText('Continue'));

    expect(onContinue).toHaveBeenCalledOnce();
  });

  it('handles zero maxPossibleScore gracefully', () => {
    render(
      <ChallengeSummary
        title="Test"
        totalScore={0}
        maxPossibleScore={0}
        totalTimeMs={0}
        session={null}
        records={[]}
        onContinue={() => {}}
      />,
    );
    expect(screen.getByText('0%')).toBeTruthy();
  });
});
