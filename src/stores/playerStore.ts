import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { AcademyRank, SkillDimension, SkillProfile, SkillState, PlayerProfile } from '../types/game';
import { RANK_THRESHOLDS } from '../types/game';

interface PlayerStoreState {
  readonly profile: PlayerProfile;
  readonly skills: SkillProfile;
  readonly rank: AcademyRank;
}

interface PlayerStoreActions {
  readonly setProfile: (profile: PlayerProfile) => void;
  readonly addXp: (amount: number) => void;
  readonly addSkillXp: (dimension: SkillDimension, amount: number) => void;
  readonly updateStreak: (days: number) => void;
  readonly setLastLoginDate: (date: string) => void;
}

const DEFAULT_SKILL: SkillState = { level: 1, xp: 0, maxXp: 100 };

const DEFAULT_SKILLS: SkillProfile = {
  hearing: DEFAULT_SKILL,
  reading: DEFAULT_SKILL,
  grammar: DEFAULT_SKILL,
  lexicon: DEFAULT_SKILL,
  expression: DEFAULT_SKILL,
  synthesis: DEFAULT_SKILL,
};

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
  skills: DEFAULT_SKILLS,
  rank: 'novice',

  setProfile: (profile) =>
    set({ profile, rank: calculateRank(profile.level) }),

  addXp: (amount) =>
    set((state) => {
      const newXp = state.profile.xp + amount;
      const newTotalXp = state.profile.totalXp + amount;
      const xpPerLevel = 500;
      const newLevel = Math.floor(newTotalXp / xpPerLevel) + 1;
      return {
        profile: {
          ...state.profile,
          xp: newXp % xpPerLevel,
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
}),
    {
      name: 'wkc-player-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        profile: state.profile,
        skills: state.skills,
        rank: state.rank,
      }),
    },
  ),
);
