/** Core game state types */

/** Academy rank progression */
export type AcademyRank =
  | 'novice'
  | 'apprentice'
  | 'scholar'
  | 'adept'
  | 'master'
  | 'wordKeeper';

/** The six learning dimensions tracked by the skill system */
export type SkillDimension =
  | 'hearing'
  | 'reading'
  | 'grammar'
  | 'lexicon'
  | 'expression'
  | 'synthesis';

/** Skill state for a single dimension */
export interface SkillState {
  readonly level: number;
  readonly xp: number;
  readonly maxXp: number;
}

/** Complete skill profile across all dimensions */
export type SkillProfile = Readonly<Record<SkillDimension, SkillState>>;

/** Player profile stored in database */
export interface PlayerProfile {
  readonly id: string;
  readonly name: string;
  readonly level: number;
  readonly xp: number;
  readonly totalXp: number;
  readonly streakDays: number;
  readonly lastLoginDate: string | null;
  readonly createdAt: string;
}

/** Daily quest definition */
export interface DailyQuest {
  readonly id: string;
  readonly type: 'review' | 'grammar' | 'reading' | 'vocabulary' | 'story';
  readonly description: string;
  readonly target: number;
  readonly progress: number;
  readonly completed: boolean;
  readonly xpReward: number;
}

/** Achievement definition */
export interface Achievement {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly unlocked: boolean;
  readonly unlockedAt: string | null;
}

/** Rank thresholds — level required for each rank */
export const RANK_THRESHOLDS: Readonly<Record<AcademyRank, number>> = {
  novice: 1,
  apprentice: 2,
  scholar: 3,
  adept: 4,
  master: 5,
  wordKeeper: 6,
};
