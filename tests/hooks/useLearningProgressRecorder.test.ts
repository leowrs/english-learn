import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useLearningProgressRecorder } from '../../src/hooks/useLearningProgressRecorder';
import { SFX_KEYS } from '../../src/systems/audio/audioKeys';

const mockPlaySfx = vi.hoisted(() => vi.fn());
const mockRecordPerformance = vi.hoisted(() => vi.fn());
const mockRecordLearning = vi.hoisted(() => vi.fn());
const mockAddXp = vi.hoisted(() => vi.fn());
const mockAddSkillXp = vi.hoisted(() => vi.fn());
const mockProgressQuestByType = vi.hoisted(() => vi.fn());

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

describe('useLearningProgressRecorder', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProgressQuestByType.mockReturnValue(0);
  });

  it('records learning progress with store dependencies and quest reward audio', () => {
    mockProgressQuestByType.mockReturnValueOnce(20);
    const { result } = renderHook(() => useLearningProgressRecorder());

    act(() => {
      result.current.recordLearningProgress({
        type: 'grammar',
        isCorrect: true,
        score: 12,
        difficulty: 3,
        tags: ['syntax'],
        date: '2026-04-18',
        timestamp: 12345,
      });
    });

    expect(mockRecordPerformance).toHaveBeenCalledWith({
      isCorrect: true,
      difficulty: 3,
      timestamp: 12345,
      tags: ['syntax'],
    });
    expect(mockRecordLearning).toHaveBeenCalledWith({
      date: '2026-04-18',
      type: 'grammar',
      correct: true,
      tags: ['syntax'],
      difficulty: 3,
      score: 12,
    });
    expect(mockAddXp).toHaveBeenNthCalledWith(1, 12);
    expect(mockAddSkillXp).toHaveBeenCalledWith('grammar', 6);
    expect(mockProgressQuestByType).toHaveBeenCalledWith('grammar', 1);
    expect(mockAddXp).toHaveBeenNthCalledWith(2, 20);
    expect(mockPlaySfx).toHaveBeenCalledWith(SFX_KEYS.QUEST_REWARD);
  });

  it('can award aggregate rewards without recording a learning row', () => {
    const { result } = renderHook(() => useLearningProgressRecorder());

    act(() => {
      result.current.awardLearningRewards({
        type: 'reading',
        score: 17,
      });
    });

    expect(mockRecordPerformance).not.toHaveBeenCalled();
    expect(mockRecordLearning).not.toHaveBeenCalled();
    expect(mockAddXp).toHaveBeenCalledWith(17);
    expect(mockAddSkillXp).toHaveBeenCalledWith('reading', 9);
    expect(mockProgressQuestByType).toHaveBeenCalledWith('reading', 1);
  });

  it('can skip quest progress for flows without a matching daily quest', () => {
    const { result } = renderHook(() => useLearningProgressRecorder({ enableQuestProgress: false }));

    act(() => {
      result.current.recordLearningProgress({
        type: 'writing',
        isCorrect: true,
        score: 15,
        difficulty: 2,
        tags: ['composition'],
      });
    });

    expect(mockRecordPerformance).toHaveBeenCalledWith(expect.objectContaining({
      isCorrect: true,
      difficulty: 2,
      tags: ['composition'],
    }));
    expect(mockRecordLearning).toHaveBeenCalledWith(expect.objectContaining({
      type: 'writing',
      correct: true,
      score: 15,
    }));
    expect(mockAddXp).toHaveBeenCalledWith(15);
    expect(mockAddSkillXp).toHaveBeenCalledWith('expression', 8);
    expect(mockProgressQuestByType).not.toHaveBeenCalled();
    expect(mockPlaySfx).not.toHaveBeenCalledWith(SFX_KEYS.QUEST_REWARD);
  });

  it('keeps the recorder object stable when dependencies do not change', () => {
    const { result, rerender } = renderHook(() => useLearningProgressRecorder());
    const firstRecorder = result.current;

    rerender();

    expect(result.current).toBe(firstRecorder);
  });
});
