import type { DailyQuest } from '../../types/game';
import { getLocalDateKey } from '../../utils/localDate';

/**
 * Simple seeded pseudo-random number generator (mulberry32).
 * Returns a function that produces deterministic values in [0, 1).
 */
function createRng(seed: string): () => number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (Math.imul(31, h) + seed.charCodeAt(i)) | 0;
  }
  let s = h >>> 0;
  return (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clamp a value between min and max (inclusive). */
function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function normalizePlayerLevel(level: number): number {
  return Number.isFinite(level) && level > 0 ? Math.floor(level) : 1;
}

/** Generate a unique quest id from type and seed. */
function questId(type: string, seed: string): string {
  return `quest-${type}-${seed}`;
}

/**
 * Quest template definitions.
 * Each template produces a DailyQuest for a given player level and seed.
 */
interface QuestTemplate {
  readonly type: DailyQuest['type'];
  readonly descriptionFn: (target: number) => string;
  readonly targetFn: (level: number) => number;
  readonly xpBase: number;
  readonly xpPerLevel: number;
}

const QUEST_TEMPLATES: readonly QuestTemplate[] = [
  {
    type: 'review',
    descriptionFn: (n) => `Review ${n} vocabulary words`,
    targetFn: (level) => clamp(10 + 5 * level, 10, 50),
    xpBase: 20,
    xpPerLevel: 5,
  },
  {
    type: 'grammar',
    descriptionFn: (n) => `Complete ${n} grammar exercises`,
    targetFn: (level) => clamp(3 + level, 3, 15),
    xpBase: 25,
    xpPerLevel: 5,
  },
  {
    type: 'reading',
    descriptionFn: (n) => `Read ${n} passage${n > 1 ? 's' : ''}`,
    targetFn: (level) => (level >= 4 ? 2 : 1),
    xpBase: 30,
    xpPerLevel: 10,
  },
  {
    type: 'vocabulary',
    descriptionFn: (n) => `Learn ${n} new words`,
    targetFn: (level) => clamp(5 + 2 * level, 5, 20),
    xpBase: 20,
    xpPerLevel: 5,
  },
  {
    type: 'story',
    descriptionFn: () => 'Progress through the story',
    targetFn: () => 1,
    xpBase: 40,
    xpPerLevel: 10,
  },
] as const;

/**
 * Build a DailyQuest from a template, player level, and seed string.
 */
function buildQuest(
  template: QuestTemplate,
  level: number,
  seed: string,
): DailyQuest {
  const target = template.targetFn(level);
  return {
    id: questId(template.type, seed),
    type: template.type,
    description: template.descriptionFn(target),
    target,
    progress: 0,
    completed: false,
    xpReward: template.xpBase + template.xpPerLevel * level,
  };
}

/**
 * Generate 3-4 daily quests based on player level.
 *
 * The story quest is always included. Two additional quests are selected
 * from the remaining pool (review, grammar, reading, vocabulary) using
 * deterministic pseudo-random selection when a seed is provided.
 *
 * @param playerLevel - Current player level (1+)
 * @param seed - Optional seed for deterministic generation (e.g. "2026-04-14")
 * @returns Readonly array of 3-4 DailyQuest objects
 */
export function generateDailyQuests(
  playerLevel: number,
  seed?: string,
): readonly DailyQuest[] {
  const effectiveSeed = seed ?? getLocalDateKey();
  const normalizedPlayerLevel = normalizePlayerLevel(playerLevel);
  const rng = createRng(effectiveSeed);

  // Story quest is always included (index 4 is guaranteed by the array literal above)
  const storyTemplate = QUEST_TEMPLATES[4]!;
  const storyQuest = buildQuest(storyTemplate, normalizedPlayerLevel, effectiveSeed);

  // Select 2-3 from the non-story templates
  const pool = [...QUEST_TEMPLATES.slice(0, 4)];

  // Shuffle pool using Fisher-Yates with seeded rng
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const temp = pool[i]!;
    pool[i] = pool[j]!;
    pool[j] = temp;
  }

  // Pick 2 or 3 quests (higher levels get 3)
  const pickCount = normalizedPlayerLevel >= 3 ? 3 : 2;
  const selectedTemplates = pool.slice(0, pickCount);

  const quests = selectedTemplates.map((template) =>
    buildQuest(template, normalizedPlayerLevel, effectiveSeed),
  );

  return [...quests, storyQuest];
}
