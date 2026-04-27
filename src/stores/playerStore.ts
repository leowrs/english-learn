import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AcademyRank, SkillDimension, SkillProfile, SkillState, PlayerProfile } from '../types/game';
import { RANK_THRESHOLDS } from '../types/game';
import type { PerformanceRecord } from '../systems/adaptive/difficultyEngine';
import { calculateLevelFromTotalXp, getXpProgressInLevel } from '../systems/progression/xpCalculator';
import {
  asNonNegativeInteger,
  asNullableString,
  asNumber,
  asString,
  asStringArray,
  createVersionedStorage,
  isRecord,
} from './persistUtils';

/** A single learning history entry for stats tracking. */
export interface LearningHistoryEntry {
  readonly date: string;
  readonly type: 'grammar' | 'reading' | 'vocabulary' | 'cloze' | 'writing' | 'review' | 'listening';
  readonly correct: boolean;
  readonly tags: readonly string[];
  readonly difficulty: number;
  readonly score: number;
}

const MAX_PERFORMANCE_RECORDS = 100;
const MAX_LEARNING_HISTORY = 500;
const PLAYER_STORE_VERSION = 1;

interface PlayerStoreState {
  readonly profile: PlayerProfile;
  readonly skills: SkillProfile;
  readonly rank: AcademyRank;
  readonly recentPerformance: readonly PerformanceRecord[];
  readonly learningHistory: readonly LearningHistoryEntry[];
}

interface PlayerStoreActions {
  readonly setProfile: (profile: PlayerProfile) => void;
  readonly addXp: (amount: number) => void;
  readonly addSkillXp: (dimension: SkillDimension, amount: number) => void;
  readonly updateStreak: (days: number) => void;
  readonly setLastLoginDate: (date: string) => void;
  readonly recordPerformance: (record: PerformanceRecord) => void;
  readonly recordLearning: (entry: LearningHistoryEntry) => void;
}

type PlayerStore = PlayerStoreState & PlayerStoreActions;
type PlayerPersistedState = Pick<
  PlayerStoreState,
  'profile' | 'skills' | 'rank' | 'recentPerformance' | 'learningHistory'
>;

function createDefaultSkillState(): SkillState {
  return { level: 1, xp: 0, maxXp: 100 };
}

function createDefaultSkills(): SkillProfile {
  return {
    hearing: createDefaultSkillState(),
    reading: createDefaultSkillState(),
    grammar: createDefaultSkillState(),
    lexicon: createDefaultSkillState(),
    expression: createDefaultSkillState(),
    synthesis: createDefaultSkillState(),
  };
}

const DEFAULT_PROFILE: PlayerProfile = {
  id: 'default_user',
  name: 'Scholar',
  level: 1,
  xp: 0,
  totalXp: 0,
  streakDays: 0,
  lastLoginDate: null,
  createdAt: new Date().toISOString(),
};

const DEFAULT_PLAYER_PERSISTED_STATE: PlayerPersistedState = {
  profile: DEFAULT_PROFILE,
  skills: createDefaultSkills(),
  rank: 'novice',
  recentPerformance: [],
  learningHistory: [],
};

function calculateRank(level: number): AcademyRank {
  if (level >= RANK_THRESHOLDS.wordKeeper) return 'wordKeeper';
  if (level >= RANK_THRESHOLDS.master) return 'master';
  if (level >= RANK_THRESHOLDS.adept) return 'adept';
  if (level >= RANK_THRESHOLDS.scholar) return 'scholar';
  if (level >= RANK_THRESHOLDS.apprentice) return 'apprentice';
  return 'novice';
}

/** XP needed to reach next skill level: 100 * currentLevel */
function getMaxXpForLevel(level: number): number {
  return 100 * level;
}

function normalizeSkillState(value: unknown): SkillState {
  if (!isRecord(value)) {
    return createDefaultSkillState();
  }

  const level = Math.max(1, asNonNegativeInteger(value.level, 1));
  const xp = asNonNegativeInteger(value.xp, 0);

  return {
    level,
    xp,
    maxXp: Math.max(getMaxXpForLevel(level), asNonNegativeInteger(value.maxXp, getMaxXpForLevel(level))),
  };
}

function normalizeSkills(value: unknown): SkillProfile {
  const raw = isRecord(value) ? value : {};

  return {
    hearing: normalizeSkillState(raw.hearing),
    reading: normalizeSkillState(raw.reading),
    grammar: normalizeSkillState(raw.grammar),
    lexicon: normalizeSkillState(raw.lexicon),
    expression: normalizeSkillState(raw.expression),
    synthesis: normalizeSkillState(raw.synthesis),
  };
}

function normalizeLearningType(value: unknown): LearningHistoryEntry['type'] {
  switch (value) {
    case 'grammar':
    case 'reading':
    case 'vocabulary':
    case 'cloze':
    case 'writing':
    case 'review':
    case 'listening':
      return value;
    default:
      return 'grammar';
  }
}

function normalizePerformanceRecords(value: unknown): readonly PerformanceRecord[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const normalized: PerformanceRecord[] = [];

  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.isCorrect !== 'boolean') {
      continue;
    }

    normalized.push({
      isCorrect: entry.isCorrect,
      difficulty: Math.min(5, Math.max(1, asNumber(entry.difficulty, 3))),
      timestamp: asNumber(entry.timestamp, 0),
      tags: asStringArray(entry.tags),
    });
  }

  return normalized.slice(-MAX_PERFORMANCE_RECORDS);
}

function normalizeLearningHistory(value: unknown): readonly LearningHistoryEntry[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const normalized: LearningHistoryEntry[] = [];

  for (const entry of value) {
    if (!isRecord(entry) || typeof entry.date !== 'string' || typeof entry.correct !== 'boolean') {
      continue;
    }

    normalized.push({
      date: entry.date,
      type: normalizeLearningType(entry.type),
      correct: entry.correct,
      tags: asStringArray(entry.tags),
      difficulty: Math.min(5, Math.max(1, asNumber(entry.difficulty, 1))),
      score: asNumber(entry.score, 0),
    });
  }

  return normalized.slice(-MAX_LEARNING_HISTORY);
}

function normalizeProfile(value: unknown): PlayerProfile {
  if (!isRecord(value)) {
    return DEFAULT_PLAYER_PERSISTED_STATE.profile;
  }

  const legacyLevel = Math.max(1, asNonNegativeInteger(value.level, DEFAULT_PROFILE.level));
  const legacyXp = asNonNegativeInteger(value.xp, DEFAULT_PROFILE.xp);
  const fallbackTotalXp = ((legacyLevel - 1) * legacyLevel * 500) / 2 + legacyXp;
  const totalXp = typeof value.totalXp === 'number' && Number.isFinite(value.totalXp)
    ? Math.max(0, Math.floor(value.totalXp))
    : fallbackTotalXp;
  const level = calculateLevelFromTotalXp(totalXp);
  const progress = getXpProgressInLevel(totalXp);

  return {
    ...DEFAULT_PROFILE,
    id: asString(value.id, DEFAULT_PROFILE.id),
    name: asString(value.name, DEFAULT_PROFILE.name),
    level,
    xp: progress.currentLevelXp,
    totalXp,
    streakDays: asNonNegativeInteger(value.streakDays, DEFAULT_PROFILE.streakDays),
    lastLoginDate: asNullableString(value.lastLoginDate, DEFAULT_PROFILE.lastLoginDate),
    createdAt: asString(value.createdAt, DEFAULT_PROFILE.createdAt),
  };
}

function normalizePlayerPersistedState(value: unknown): PlayerPersistedState {
  const raw = isRecord(value) ? value : {};
  const profile = normalizeProfile(raw.profile);

  return {
    profile,
    skills: normalizeSkills(raw.skills),
    rank: calculateRank(profile.level),
    recentPerformance: normalizePerformanceRecords(raw.recentPerformance),
    learningHistory: normalizeLearningHistory(raw.learningHistory),
  };
}

function mergePlayerState(persistedState: unknown, currentState: PlayerStore): PlayerStore {
  const normalized = normalizePlayerPersistedState(persistedState);

  return {
    ...currentState,
    ...normalized,
  };
}

function levelUpSkill(skill: SkillState, xpToAdd: number): SkillState {
  let { level, xp, maxXp } = skill;
  xp += xpToAdd;
  while (xp >= maxXp) {
    xp -= maxXp;
    level += 1;
    maxXp = getMaxXpForLevel(level);
  }
  return { level, xp, maxXp };
}

export const usePlayerStore = create<PlayerStoreState & PlayerStoreActions>()(
  persist(
    (set) => ({
      profile: DEFAULT_PROFILE,
      skills: createDefaultSkills(),
      rank: 'novice',
      recentPerformance: [],
      learningHistory: [],

      setProfile: (profile) => {
        const normalizedProfile = normalizeProfile(profile);
        set({ profile: normalizedProfile, rank: calculateRank(normalizedProfile.level) });
      },

      addXp: (amount) =>
        set((state) => {
          const newTotalXp = Math.max(0, state.profile.totalXp + amount);
          const newLevel = calculateLevelFromTotalXp(newTotalXp);
          const progress = getXpProgressInLevel(newTotalXp);

          return {
            profile: {
              ...state.profile,
              xp: progress.currentLevelXp,
              totalXp: newTotalXp,
              level: newLevel,
            },
            rank: calculateRank(newLevel),
          };
        }),

      addSkillXp: (dimension, amount) =>
        set((state) => ({
          skills: {
            ...state.skills,
            [dimension]: levelUpSkill(state.skills[dimension], amount),
          },
        })),

      updateStreak: (days) =>
        set((state) => ({
          profile: { ...state.profile, streakDays: days },
        })),

      setLastLoginDate: (date) =>
        set((state) => ({
          profile: { ...state.profile, lastLoginDate: date },
        })),

      recordPerformance: (record) =>
        set((state) => ({
          recentPerformance: [...state.recentPerformance, record].slice(-MAX_PERFORMANCE_RECORDS),
        })),

      recordLearning: (entry) =>
        set((state) => ({
          learningHistory: [...state.learningHistory, entry].slice(-MAX_LEARNING_HISTORY),
        })),
    }),
    {
      name: 'wkc-player-store',
      version: PLAYER_STORE_VERSION,
      storage: createVersionedStorage<PlayerPersistedState>(),
      partialize: (state): PlayerPersistedState => ({
        profile: state.profile,
        skills: state.skills,
        rank: state.rank,
        recentPerformance: state.recentPerformance,
        learningHistory: state.learningHistory,
      }),
      migrate: (persistedState) => normalizePlayerPersistedState(persistedState),
      merge: (persistedState, currentState) => mergePlayerState(persistedState, currentState),
    },
  ),
);
