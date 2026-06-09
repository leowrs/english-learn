import { describe, it, expect } from 'vitest';
import type { DailyQuest } from '@/types/game';
import {
  updateQuestProgress,
  getCompletedCount,
  getAllCompleted,
  getTotalXpReward,
  getQuestByType,
} from '@/systems/quest/questTracker';

function makeQuest(overrides: Partial<DailyQuest> = {}): DailyQuest {
  return {
    id: 'test-quest',
    type: 'review',
    description: 'Review 10 vocabulary words',
    target: 10,
    progress: 0,
    completed: false,
    xpReward: 25,
    ...overrides,
  };
}

describe('updateQuestProgress', () => {
  it('should add progress delta to existing progress', () => {
    const quest = makeQuest({ progress: 3 });
    const updated = updateQuestProgress(quest, 2);
    expect(updated.progress).toBe(5);
    expect(updated.completed).toBe(false);
  });

  it('should mark quest as completed when progress reaches target', () => {
    const quest = makeQuest({ progress: 8, target: 10 });
    const updated = updateQuestProgress(quest, 2);
    expect(updated.progress).toBe(10);
    expect(updated.completed).toBe(true);
  });

  it('should cap progress at target (not exceed)', () => {
    const quest = makeQuest({ progress: 8, target: 10 });
    const updated = updateQuestProgress(quest, 5);
    expect(updated.progress).toBe(10);
    expect(updated.completed).toBe(true);
  });

  it('should mark as completed when progress exceeds target in one step', () => {
    const quest = makeQuest({ progress: 0, target: 1 });
    const updated = updateQuestProgress(quest, 5);
    expect(updated.progress).toBe(1);
    expect(updated.completed).toBe(true);
  });

  it('should return the same quest for negative delta', () => {
    const quest = makeQuest({ progress: 5 });
    const updated = updateQuestProgress(quest, -3);
    expect(updated).toBe(quest); // exact same reference
  });

  it('should return the same quest for non-finite deltas', () => {
    const quest = makeQuest({ progress: 5 });

    expect(updateQuestProgress(quest, Number.NaN)).toBe(quest);
    expect(updateQuestProgress(quest, Number.POSITIVE_INFINITY)).toBe(quest);
    expect(updateQuestProgress(quest, Number.NEGATIVE_INFINITY)).toBe(quest);
  });

  it('should normalize malformed persisted progress before applying valid deltas', () => {
    const invalidProgressValues = [
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      -4,
    ];

    for (const progress of invalidProgressValues) {
      const updated = updateQuestProgress(makeQuest({ progress }), 2);

      expect(updated.progress).toBe(2);
      expect(updated.completed).toBe(false);
    }
  });

  it('should floor fractional persisted progress before applying valid deltas', () => {
    const updated = updateQuestProgress(makeQuest({ progress: 3.8, target: 10 }), 2);

    expect(updated.progress).toBe(5);
    expect(updated.completed).toBe(false);
  });

  it('should normalize malformed persisted targets to a minimum positive target', () => {
    const invalidTargetValues = [
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      0,
      -3,
    ];

    for (const target of invalidTargetValues) {
      const updated = updateQuestProgress(makeQuest({ progress: 0, target }), 1);

      expect(updated.progress).toBe(1);
      expect(updated.completed).toBe(true);
    }
  });

  it('should return a new object (not mutate the original)', () => {
    const quest = makeQuest({ progress: 0 });
    const updated = updateQuestProgress(quest, 3);
    expect(updated).not.toBe(quest);
    expect(quest.progress).toBe(0); // original unchanged
    expect(updated.progress).toBe(3);
  });

  it('should handle zero delta', () => {
    const quest = makeQuest({ progress: 5, target: 10 });
    const updated = updateQuestProgress(quest, 0);
    expect(updated.progress).toBe(5);
    expect(updated.completed).toBe(false);
  });

  it('should preserve all other quest fields', () => {
    const quest = makeQuest({
      id: 'my-quest',
      type: 'grammar',
      description: 'Complete 5 grammar exercises',
      xpReward: 50,
    });
    const updated = updateQuestProgress(quest, 1);
    expect(updated.id).toBe('my-quest');
    expect(updated.type).toBe('grammar');
    expect(updated.description).toBe('Complete 5 grammar exercises');
    expect(updated.xpReward).toBe(50);
  });
});

describe('getCompletedCount', () => {
  it('should count completed quests', () => {
    const quests = [
      makeQuest({ completed: true }),
      makeQuest({ completed: false }),
      makeQuest({ completed: true }),
    ];
    expect(getCompletedCount(quests)).toBe(2);
  });

  it('should return 0 for empty array', () => {
    expect(getCompletedCount([])).toBe(0);
  });

  it('should return 0 when none are completed', () => {
    const quests = [
      makeQuest({ completed: false }),
      makeQuest({ completed: false }),
    ];
    expect(getCompletedCount(quests)).toBe(0);
  });
});

describe('getAllCompleted', () => {
  it('should return true when all are completed', () => {
    const quests = [
      makeQuest({ completed: true }),
      makeQuest({ completed: true }),
    ];
    expect(getAllCompleted(quests)).toBe(true);
  });

  it('should return false when not all are completed', () => {
    const quests = [
      makeQuest({ completed: true }),
      makeQuest({ completed: false }),
    ];
    expect(getAllCompleted(quests)).toBe(false);
  });

  it('should return false for empty array', () => {
    expect(getAllCompleted([])).toBe(false);
  });
});

describe('getTotalXpReward', () => {
  it('should sum XP from completed quests only', () => {
    const quests = [
      makeQuest({ completed: true, xpReward: 25 }),
      makeQuest({ completed: false, xpReward: 30 }),
      makeQuest({ completed: true, xpReward: 40 }),
    ];
    expect(getTotalXpReward(quests)).toBe(65);
  });

  it('should return 0 when no quests are completed', () => {
    const quests = [
      makeQuest({ completed: false, xpReward: 25 }),
    ];
    expect(getTotalXpReward(quests)).toBe(0);
  });

  it('should return 0 for empty array', () => {
    expect(getTotalXpReward([])).toBe(0);
  });

  it('should ignore malformed completed quest XP rewards', () => {
    const quests = [
      makeQuest({ completed: true, xpReward: 25 }),
      makeQuest({ completed: true, xpReward: Number.NaN }),
      makeQuest({ completed: true, xpReward: Number.POSITIVE_INFINITY }),
      makeQuest({ completed: true, xpReward: Number.NEGATIVE_INFINITY }),
      makeQuest({ completed: true, xpReward: -10 }),
    ];

    expect(getTotalXpReward(quests)).toBe(25);
  });

  it('should floor fractional completed quest XP rewards', () => {
    const quests = [
      makeQuest({ completed: true, xpReward: 10.9 }),
      makeQuest({ completed: true, xpReward: 5.2 }),
    ];

    expect(getTotalXpReward(quests)).toBe(15);
  });
});

describe('getQuestByType', () => {
  const quests: readonly DailyQuest[] = [
    makeQuest({ type: 'review', id: 'q1' }),
    makeQuest({ type: 'grammar', id: 'q2' }),
    makeQuest({ type: 'story', id: 'q3' }),
  ];

  it('should find a quest by type', () => {
    const result = getQuestByType(quests, 'grammar');
    expect(result).toBeDefined();
    expect(result!.id).toBe('q2');
  });

  it('should return undefined if type not found', () => {
    const result = getQuestByType(quests, 'vocabulary');
    expect(result).toBeUndefined();
  });

  it('should return the first match if multiple exist', () => {
    const dupes = [
      makeQuest({ type: 'review', id: 'first' }),
      makeQuest({ type: 'review', id: 'second' }),
    ];
    const result = getQuestByType(dupes, 'review');
    expect(result!.id).toBe('first');
  });
});
