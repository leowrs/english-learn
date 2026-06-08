import { describe, it, expect } from 'vitest';
import { generateDailyQuests } from '@/systems/quest/dailyQuestGen';

describe('generateDailyQuests', () => {
  it('should always include a story quest', () => {
    const quests = generateDailyQuests(1, '2026-04-14');
    const storyQuest = quests.find((q) => q.type === 'story');
    expect(storyQuest).toBeDefined();
    expect(storyQuest!.description).toBe('Progress through the story');
    expect(storyQuest!.target).toBe(1);
  });

  it('should generate 3 quests for level 1 (2 + story)', () => {
    const quests = generateDailyQuests(1, '2026-04-14');
    expect(quests.length).toBe(3);
  });

  it('should generate 3 quests for level 2 (2 + story)', () => {
    const quests = generateDailyQuests(2, '2026-04-14');
    expect(quests.length).toBe(3);
  });

  it('should generate 4 quests for level 3+ (3 + story)', () => {
    const quests = generateDailyQuests(3, '2026-04-14');
    expect(quests.length).toBe(4);
  });

  it('should generate 4 quests for level 5 (3 + story)', () => {
    const quests = generateDailyQuests(5, '2026-04-14');
    expect(quests.length).toBe(4);
  });

  it('should normalize malformed player levels before selecting and scoring quests', () => {
    const invalidLevels = [
      0,
      -1,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ];

    for (const level of invalidLevels) {
      const quests = generateDailyQuests(level, 'level-boundary');
      const storyQuest = quests.find((q) => q.type === 'story')!;

      expect(quests.length).toBe(3);
      expect(storyQuest.xpReward).toBe(50);
      for (const quest of quests) {
        expect(Number.isFinite(quest.target), `${quest.type} target should be finite`).toBe(true);
        expect(Number.isFinite(quest.xpReward), `${quest.type} XP should be finite`).toBe(true);
        expect(quest.target).toBeGreaterThan(0);
        expect(quest.xpReward).toBeGreaterThan(0);
      }
    }
  });

  it('should floor positive fractional player levels for quest thresholds', () => {
    const quests = generateDailyQuests(2.9, 'fractional-level');
    const storyQuest = quests.find((q) => q.type === 'story')!;

    expect(quests.length).toBe(3);
    expect(storyQuest.xpReward).toBe(60);
  });

  it('should produce deterministic results with the same seed', () => {
    const a = generateDailyQuests(3, 'test-seed');
    const b = generateDailyQuests(3, 'test-seed');
    expect(a).toEqual(b);
  });

  it('should produce different results with different seeds', () => {
    const a = generateDailyQuests(3, 'seed-a');
    const b = generateDailyQuests(3, 'seed-b');
    // At minimum the IDs differ because they include the seed
    expect(a.map((q) => q.id)).not.toEqual(b.map((q) => q.id));
  });

  it('should initialize all quests with progress=0 and completed=false', () => {
    const quests = generateDailyQuests(5, '2026-01-01');
    for (const quest of quests) {
      expect(quest.progress).toBe(0);
      expect(quest.completed).toBe(false);
    }
  });

  it('should set review target to 10 + 5*level, max 50', () => {
    const questsL1 = generateDailyQuests(1, 'review-test-l1');
    const review1 = questsL1.find((q) => q.type === 'review');
    if (review1) {
      expect(review1.target).toBe(15); // 10 + 5*1
    }

    const questsL8 = generateDailyQuests(8, 'review-test-l8');
    const review8 = questsL8.find((q) => q.type === 'review');
    if (review8) {
      expect(review8.target).toBe(50); // 10 + 5*8 = 50, capped at 50
    }

    const questsL10 = generateDailyQuests(10, 'review-test-l10');
    const review10 = questsL10.find((q) => q.type === 'review');
    if (review10) {
      expect(review10.target).toBe(50); // 10 + 5*10 = 60, capped at 50
    }
  });

  it('should set grammar target to 3 + level, max 15', () => {
    const questsL1 = generateDailyQuests(1, 'grammar-test-l1');
    const grammar1 = questsL1.find((q) => q.type === 'grammar');
    if (grammar1) {
      expect(grammar1.target).toBe(4); // 3 + 1
    }

    const questsL12 = generateDailyQuests(12, 'grammar-test-l12');
    const grammar12 = questsL12.find((q) => q.type === 'grammar');
    if (grammar12) {
      expect(grammar12.target).toBe(15); // 3 + 12 = 15, capped at 15
    }
  });

  it('should set reading target to 1 for levels 1-3, 2 for 4+', () => {
    const questsL2 = generateDailyQuests(2, 'reading-test-l2');
    const reading2 = questsL2.find((q) => q.type === 'reading');
    if (reading2) {
      expect(reading2.target).toBe(1);
    }

    const questsL5 = generateDailyQuests(5, 'reading-test-l5');
    const reading5 = questsL5.find((q) => q.type === 'reading');
    if (reading5) {
      expect(reading5.target).toBe(2);
    }
  });

  it('should set vocabulary target to 5 + 2*level, max 20', () => {
    const questsL1 = generateDailyQuests(1, 'vocab-test-l1');
    const vocab1 = questsL1.find((q) => q.type === 'vocabulary');
    if (vocab1) {
      expect(vocab1.target).toBe(7); // 5 + 2*1
    }

    const questsL10 = generateDailyQuests(10, 'vocab-test-l10');
    const vocab10 = questsL10.find((q) => q.type === 'vocabulary');
    if (vocab10) {
      expect(vocab10.target).toBe(20); // 5 + 2*10 = 25, capped at 20
    }
  });

  it('should assign positive XP rewards to all quests', () => {
    const quests = generateDailyQuests(3, '2026-04-14');
    for (const quest of quests) {
      expect(quest.xpReward).toBeGreaterThan(0);
    }
  });

  it('should scale XP rewards with player level', () => {
    const questsL1 = generateDailyQuests(1, 'xp-seed');
    const questsL5 = generateDailyQuests(5, 'xp-seed');
    const story1 = questsL1.find((q) => q.type === 'story')!;
    const story5 = questsL5.find((q) => q.type === 'story')!;
    expect(story5.xpReward).toBeGreaterThan(story1.xpReward);
  });

  it('should not include duplicate quest types (except story is always present)', () => {
    const quests = generateDailyQuests(5, 'dup-check');
    const types = quests.map((q) => q.type);
    const uniqueTypes = new Set(types);
    expect(uniqueTypes.size).toBe(types.length);
  });
});
