import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { DailyQuest } from '../types/game';

interface QuestStoreState {
  readonly dailyQuests: readonly DailyQuest[];
  readonly streakDays: number;
  readonly lastCheckInDate: string | null;
  readonly todayCheckedIn: boolean;
}

interface QuestStoreActions {
  readonly setQuests: (quests: readonly DailyQuest[]) => void;
  readonly updateQuestProgress: (questId: string, progress: number) => void;
  readonly completeQuest: (questId: string) => void;
  readonly checkIn: (date: string) => void;
  readonly setStreak: (days: number) => void;
}

export const useQuestStore = create<QuestStoreState & QuestStoreActions>()(
  persist(
  (set) => ({
  dailyQuests: [],
  streakDays: 0,
  lastCheckInDate: null,
  todayCheckedIn: false,

  setQuests: (quests) => set({ dailyQuests: quests }),

  updateQuestProgress: (questId, progress) =>
    set((state) => ({
      dailyQuests: state.dailyQuests.map((q) =>
        q.id === questId
          ? { ...q, progress, completed: progress >= q.target }
          : q,
      ),
    })),

  completeQuest: (questId) =>
    set((state) => ({
      dailyQuests: state.dailyQuests.map((q) =>
        q.id === questId ? { ...q, completed: true, progress: q.target } : q,
      ),
    })),

  checkIn: (date) =>
    set({
      lastCheckInDate: date,
      todayCheckedIn: true,
    }),

  setStreak: (days) => set({ streakDays: days }),
}),
    {
      name: 'wkc-quest-store',
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
