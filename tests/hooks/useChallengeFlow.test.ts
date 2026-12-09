/**
 * useChallengeFlow hook tests.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useChallengeFlow } from '../../src/hooks/useChallengeFlow';
import { SFX_KEYS } from '../../src/systems/audio/audioKeys';

// Mock audio manager
const mockPlaySfx = vi.hoisted(() => vi.fn());

vi.mock('../../src/systems/audio/audioManager', () => ({
  playSfx: mockPlaySfx,
}));

// Mock playerStore
const mockRecordPerformance = vi.fn();
const mockRecordLearning = vi.fn();
const mockAddXp = vi.fn();
const mockAddSkillXp = vi.fn();
const mockProgressQuestByType = vi.fn();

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

function mockSessionScorer(results: readonly { readonly isCorrect: boolean; readonly difficulty: number }[]) {
  return {
    total: results.length,
    correct: results.filter((r) => r.isCorrect).length,
    accuracy: results.length > 0 ? results.filter((r) => r.isCorrect).length / results.length : 0,
    averageDifficulty: results.length > 0 ? results.reduce((s, r) => s + r.difficulty, 0) / results.length : 0,
  };
}

describe('useChallengeFlow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProgressQuestByType.mockReturnValue(0);
  });

  it('initializes with playing phase and index 0', () => {
    const { result } = renderHook(() =>
      useChallengeFlow(5, 'grammar', mockSessionScorer),
    );

    expect(result.current.phase).toBe('playing');
    expect(result.current.currentIndex).toBe(0);
    expect(result.current.records).toEqual([]);
    expect(result.current.session).toBeNull();
  });

  it('advances index on answer when not last question', () => {
    const { result } = renderHook(() =>
      useChallengeFlow(3, 'grammar', mockSessionScorer),
    );

    act(() => {
      result.current.handleAnswer({
        isCorrect: true,
        score: 20,
        maxScore: 24,
        difficulty: 2,
        tags: ['verb'],
      });
    });

    expect(result.current.currentIndex).toBe(1);
    expect(result.current.records.length).toBe(1);
    expect(result.current.phase).toBe('playing');
  });

  it('transitions to summary on last question', () => {
    const { result } = renderHook(() =>
      useChallengeFlow(2, 'vocabulary', mockSessionScorer),
    );

    act(() => {
      result.current.handleAnswer({
        isCorrect: true,
        score: 10,
        maxScore: 12,
        difficulty: 1,
      });
    });

    act(() => {
      result.current.handleAnswer({
        isCorrect: false,
        score: 0,
        maxScore: 12,
        difficulty: 1,
      });
    });

    expect(result.current.phase).toBe('summary');
    expect(result.current.records.length).toBe(2);
    expect(result.current.session).not.toBeNull();
  });

  it('records performance for each answer', () => {
    const { result } = renderHook(() =>
      useChallengeFlow(2, 'cloze', mockSessionScorer),
    );

    act(() => {
      result.current.handleAnswer({
        isCorrect: true,
        score: 10,
        maxScore: 10,
        difficulty: 3,
        tags: ['grammar'],
      });
    });

    expect(mockRecordPerformance).toHaveBeenCalledWith(
      expect.objectContaining({
        isCorrect: true,
        difficulty: 3,
        tags: ['grammar'],
      }),
    );
  });

  it('records learning history for each answer', () => {
    const { result } = renderHook(() =>
      useChallengeFlow(2, 'grammar', mockSessionScorer),
    );

    act(() => {
      result.current.handleAnswer({
        isCorrect: false,
        score: 0,
        maxScore: 20,
        difficulty: 4,
      });
    });

    expect(mockRecordLearning).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'grammar',
        correct: false,
        difficulty: 4,
        score: 0,
      }),
    );
  });

  it('settles each question only once when the submit action repeats', () => {
    const { result } = renderHook(() =>
      useChallengeFlow(3, 'grammar', mockSessionScorer),
    );
    const answer = {
      isCorrect: true,
      score: 20,
      maxScore: 24,
      difficulty: 2,
      tags: ['verb'],
    } as const;

    act(() => {
      result.current.handleAnswer(answer);
      result.current.handleAnswer(answer);
    });

    expect(result.current.currentIndex).toBe(1);
    expect(result.current.records).toHaveLength(1);
    expect(mockRecordLearning).toHaveBeenCalledTimes(1);
    expect(mockAddXp).toHaveBeenCalledTimes(1);
  });

  it('awards challenge XP, skill XP, and daily quest rewards for mapped challenge types', () => {
    mockProgressQuestByType.mockReturnValueOnce(35);

    const { result } = renderHook(() =>
      useChallengeFlow(2, 'cloze', mockSessionScorer),
    );

    act(() => {
      result.current.handleAnswer({
        isCorrect: true,
        score: 10,
        maxScore: 10,
        difficulty: 3,
        tags: ['grammar'],
      });
    });

    expect(mockAddXp).toHaveBeenCalledWith(10);
    expect(mockAddSkillXp).toHaveBeenCalledWith('grammar', 5);
    expect(mockProgressQuestByType).toHaveBeenCalledWith('grammar', 1);
    expect(mockAddXp).toHaveBeenCalledWith(35);
    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.QUEST_REWARD);
  });

  it('computes totalTimeMs on completion', () => {
    const { result } = renderHook(() =>
      useChallengeFlow(1, 'grammar', mockSessionScorer),
    );

    act(() => {
      result.current.handleAnswer({
        isCorrect: true,
        score: 10,
        maxScore: 10,
        difficulty: 1,
      });
    });

    expect(result.current.totalTimeMs).toBeGreaterThanOrEqual(0);
  });

  it('tracks difficulty per record', () => {
    const { result } = renderHook(() =>
      useChallengeFlow(2, 'vocabulary', mockSessionScorer),
    );

    act(() => {
      result.current.handleAnswer({
        isCorrect: true,
        score: 20,
        maxScore: 24,
        difficulty: 2,
      });
    });

    expect(result.current.records[0]?.difficulty).toBe(2);
  });

  it('handles single question session', () => {
    const { result } = renderHook(() =>
      useChallengeFlow(1, 'cloze', mockSessionScorer),
    );

    act(() => {
      result.current.handleAnswer({
        isCorrect: true,
        score: 10,
        maxScore: 10,
        difficulty: 1,
      });
    });

    expect(result.current.phase).toBe('summary');
    expect(result.current.records.length).toBe(1);
    expect(result.current.session?.correct).toBe(1);
  });
});
