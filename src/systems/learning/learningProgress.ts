import type { PerformanceRecord } from '../adaptive/difficultyEngine';
import type { DailyQuest, SkillDimension } from '../../types/game';

export type LearningEventType =
  | 'grammar'
  | 'reading'
  | 'vocabulary'
  | 'cloze'
  | 'writing'
  | 'review'
  | 'listening';

export interface LearningProgressEntry {
  readonly date: string;
  readonly type: LearningEventType;
  readonly correct: boolean;
  readonly tags: readonly string[];
  readonly difficulty: number;
  readonly score: number;
}

interface LearningRewardDeps {
  readonly addXp: (amount: number) => void;
  readonly addSkillXp: (dimension: SkillDimension, amount: number) => void;
  readonly progressQuestByType: (type: DailyQuest['type'], progressDelta?: number) => number;
  readonly playQuestReward: () => void;
}

export interface LearningProgressDeps extends LearningRewardDeps {
  readonly recordPerformance: (record: PerformanceRecord) => void;
  readonly recordLearning: (entry: LearningProgressEntry) => void;
}

export interface LearningRewardInput {
  readonly type: LearningEventType;
  readonly score: number;
}

export interface LearningProgressInput extends LearningRewardInput {
  readonly isCorrect: boolean;
  readonly difficulty: number;
  readonly tags?: readonly string[];
  readonly date?: string;
  readonly timestamp?: number;
  readonly recordPerformance?: boolean;
  readonly awardRewards?: boolean;
}

export interface LearningRewardResult {
  readonly baseXpAwarded: number;
  readonly skillDimension: SkillDimension | null;
  readonly skillXpAwarded: number;
  readonly questType: DailyQuest['type'] | null;
  readonly questXpAwarded: number;
}

export interface LearningProgressResult {
  readonly performanceRecord: PerformanceRecord | null;
  readonly learningEntry: LearningProgressEntry;
  readonly rewards: LearningRewardResult;
}

const LEARNING_SKILL_MAP: Readonly<Partial<Record<LearningEventType, SkillDimension>>> = {
  grammar: 'grammar',
  vocabulary: 'lexicon',
  cloze: 'grammar',
  listening: 'hearing',
  reading: 'reading',
  review: 'lexicon',
  writing: 'expression',
};

const LEARNING_QUEST_MAP: Readonly<Partial<Record<LearningEventType, DailyQuest['type']>>> = {
  grammar: 'grammar',
  vocabulary: 'vocabulary',
  cloze: 'grammar',
  reading: 'reading',
  review: 'review',
};

function getTodayIsoDate(): string {
  return new Date().toISOString().split('T')[0]!;
}

function calculateSkillXp(score: number): number {
  return Math.max(1, Math.ceil(score / 2));
}

export function awardLearningRewards(
  input: LearningRewardInput,
  deps: LearningRewardDeps,
): LearningRewardResult {
  const skillDimension = LEARNING_SKILL_MAP[input.type] ?? null;
  const questType = LEARNING_QUEST_MAP[input.type] ?? null;
  const baseXpAwarded = Math.max(0, input.score);
  const skillXpAwarded = baseXpAwarded > 0 && skillDimension
    ? calculateSkillXp(baseXpAwarded)
    : 0;

  if (baseXpAwarded > 0) {
    deps.addXp(baseXpAwarded);
    if (skillDimension) {
      deps.addSkillXp(skillDimension, skillXpAwarded);
    }
  }

  const questXpAwarded = questType
    ? deps.progressQuestByType(questType, 1)
    : 0;

  if (questXpAwarded > 0) {
    deps.addXp(questXpAwarded);
    deps.playQuestReward();
  }

  return {
    baseXpAwarded,
    skillDimension,
    skillXpAwarded,
    questType,
    questXpAwarded,
  };
}

export function recordLearningProgress(
  input: LearningProgressInput,
  deps: LearningProgressDeps,
): LearningProgressResult {
  const tags = input.tags ? [...input.tags] : [];
  const performanceRecord = input.recordPerformance === false
    ? null
    : {
        isCorrect: input.isCorrect,
        difficulty: input.difficulty,
        timestamp: input.timestamp ?? Date.now(),
        tags,
      };

  if (performanceRecord) {
    deps.recordPerformance(performanceRecord);
  }

  const learningEntry: LearningProgressEntry = {
    date: input.date ?? getTodayIsoDate(),
    type: input.type,
    correct: input.isCorrect,
    tags: [...tags],
    difficulty: input.difficulty,
    score: input.score,
  };
  deps.recordLearning(learningEntry);

  const rewards = input.awardRewards === false
    ? {
        baseXpAwarded: 0,
        skillDimension: null,
        skillXpAwarded: 0,
        questType: null,
        questXpAwarded: 0,
      }
    : awardLearningRewards(input, deps);

  return {
    performanceRecord,
    learningEntry,
    rewards,
  };
}
