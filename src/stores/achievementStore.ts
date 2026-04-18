/**
 * Achievement store — tracks unlocked achievements and notification queue.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export interface AchievementNotification {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly xpReward: number;
}

interface AchievementStoreState {
  readonly unlockedIds: readonly string[];
  readonly notificationQueue: readonly AchievementNotification[];
}

interface AchievementStoreActions {
  readonly unlockAchievement: (notification: AchievementNotification) => void;
  readonly dismissNotification: () => void;
  readonly clearNotifications: () => void;
}

export const useAchievementStore = create<AchievementStoreState & AchievementStoreActions>()(
  persist(
    (set) => ({
      unlockedIds: [],
      notificationQueue: [],

      unlockAchievement: (notification) =>
        set((state) => {
          if (state.unlockedIds.includes(notification.id)) return state;
          return {
            unlockedIds: [...state.unlockedIds, notification.id],
            notificationQueue: [...state.notificationQueue, notification],
          };
        }),

      dismissNotification: () =>
        set((state) => ({
          notificationQueue: state.notificationQueue.slice(1),
        })),

      clearNotifications: () =>
        set({ notificationQueue: [] }),
    }),
    {
      name: 'wkc-achievement-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        unlockedIds: state.unlockedIds,
      }),
    },
  ),
);
