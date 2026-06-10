import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  awardLearningRewards,
  recordLearningProgress,
  type LearningEventType,
} from '../../../src/systems/learning/learningProgress';

function createDeps() {
  return {
    recordPerformance: vi.fn(),
    recordLearning: vi.fn(),
    addXp: vi.fn(),
    addSkillXp: vi.fn(),
    progressQuestByType: vi.fn().mockReturnValue(0),
    playQuestReward: vi.fn(),
  };
}

describe('learningProgress', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('records adaptive performance and learning history with cloned tags', () => {
    const deps = createDeps();
    const tags = ['syntax', 'clause'] as const;

    const result = recordLearningProgress({
      type: 'grammar',
      isCorrect: false,
      score: 0,
      difficulty: 4,
      tags,
      date: '2026-04-18',
      timestamp: 12345,
    }, deps);

    expect(deps.recordPerformance).toHaveBeenCalledWith({
      isCorrect: false,
      difficulty: 4,
      timestamp: 12345,
      tags: ['syntax', 'clause'],
    });
    expect(deps.recordLearning).toHaveBeenCalledWith({
      date: '2026-04-18',
      type: 'grammar',
      correct: false,
      tags: ['syntax', 'clause'],
      difficulty: 4,
      score: 0,
    });
    expect(result.performanceRecord?.tags).not.toBe(tags);
    expect(result.learningEntry.tags).not.toBe(tags);
  });

  it('can skip adaptive performance recording for review-only progress', () => {
    const deps = createDeps();

    recordLearningProgress({
      type: 'review',
      isCorrect: true,
      score: 10,
      difficulty: 1,
      recordPerformance: false,
      date: '2026-04-18',
      timestamp: 12345,
    }, deps);

    expect(deps.recordPerformance).not.toHaveBeenCalled();
    expect(deps.recordLearning).toHaveBeenCalledWith(expect.objectContaining({
      type: 'review',
      correct: true,
      score: 10,
    }));
    expect(deps.addXp).toHaveBeenCalledWith(10);
    expect(deps.addSkillXp).toHaveBeenCalledWith('lexicon', 5);
  });

  it('can record progress without awarding rewards for aggregate flows', () => {
    const deps = createDeps();

    const result = recordLearningProgress({
      type: 'reading',
      isCorrect: true,
      score: 10,
      difficulty: 3,
      awardRewards: false,
      date: '2026-04-18',
      timestamp: 12345,
    }, deps);

    expect(deps.recordPerformance).toHaveBeenCalledTimes(1);
    expect(deps.recordLearning).toHaveBeenCalledTimes(1);
    expect(deps.addXp).not.toHaveBeenCalled();
    expect(deps.addSkillXp).not.toHaveBeenCalled();
    expect(deps.progressQuestByType).not.toHaveBeenCalled();
    expect(result.rewards).toEqual({
      baseXpAwarded: 0,
      skillDimension: null,
      skillXpAwarded: 0,
      questType: null,
      questXpAwarded: 0,
    });
  });

  it.each([
    ['grammar', 'grammar', 'grammar'],
    ['vocabulary', 'lexicon', 'vocabulary'],
    ['cloze', 'grammar', 'grammar'],
    ['listening', 'hearing', null],
    ['reading', 'reading', 'reading'],
    ['review', 'lexicon', 'review'],
    ['writing', 'expression', null],
  ] as const)('maps %s progress to the correct skill and quest', (type, skillDimension, questType) => {
    const deps = createDeps();

    const result = awardLearningRewards({ type, score: 7 }, deps);

    expect(deps.addXp).toHaveBeenCalledWith(7);
    expect(deps.addSkillXp).toHaveBeenCalledWith(skillDimension, 4);
    expect(result.skillDimension).toBe(skillDimension);
    expect(result.skillXpAwarded).toBe(4);

    if (questType) {
      expect(deps.progressQuestByType).toHaveBeenCalledWith(questType, 1);
      expect(result.questType).toBe(questType);
    } else {
      expect(deps.progressQuestByType).not.toHaveBeenCalled();
      expect(result.questType).toBeNull();
    }
  });

  it('awards quest XP and plays reward feedback when quest progress completes', () => {
    const deps = createDeps();
    deps.progressQuestByType.mockReturnValueOnce(25);

    const result = awardLearningRewards({ type: 'vocabulary', score: 6 }, deps);

    expect(deps.addXp).toHaveBeenNthCalledWith(1, 6);
    expect(deps.addSkillXp).toHaveBeenCalledWith('lexicon', 3);
    expect(deps.progressQuestByType).toHaveBeenCalledWith('vocabulary', 1);
    expect(deps.addXp).toHaveBeenNthCalledWith(2, 25);
    expect(deps.playQuestReward).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      baseXpAwarded: 6,
      skillDimension: 'lexicon',
      skillXpAwarded: 3,
      questType: 'vocabulary',
      questXpAwarded: 25,
    });
  });

  it('still progresses mapped quests when the answer earns no base XP', () => {
    const deps = createDeps();

    const result = awardLearningRewards({ type: 'grammar', score: 0 }, deps);

    expect(deps.addXp).not.toHaveBeenCalled();
    expect(deps.addSkillXp).not.toHaveBeenCalled();
    expect(deps.progressQuestByType).toHaveBeenCalledWith('grammar', 1);
    expect(result).toEqual({
      baseXpAwarded: 0,
      skillDimension: 'grammar',
      skillXpAwarded: 0,
      questType: 'grammar',
      questXpAwarded: 0,
    });
  });

  it('supports explicit event type annotations for call sites', () => {
    const type: LearningEventType = 'listening';

    expect(type).toBe('listening');
  });
});
