/**
 * Achievement store — tracks unlocked achievements and notification queue.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { asStringArray, createVersionedStorage, isRecord, uniqueStrings } from './persistUtils';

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

type AchievementStore = AchievementStoreState & AchievementStoreActions;
type AchievementPersistedState = Pick<AchievementStoreState, 'unlockedIds'>;

const ACHIEVEMENT_STORE_VERSION = 1;
const DEFAULT_ACHIEVEMENT_PERSISTED_STATE: AchievementPersistedState = {
  unlockedIds: [],
};

function normalizeAchievementPersistedState(value: unknown): AchievementPersistedState {
  if (!isRecord(value)) {
    return DEFAULT_ACHIEVEMENT_PERSISTED_STATE;
  }

  return {
    unlockedIds: uniqueStrings(asStringArray(value.unlockedIds)),
  };
}

function mergeAchievementState(
  persistedState: unknown,
  currentState: AchievementStore,
): AchievementStore {
  return {
    ...currentState,
    ...normalizeAchievementPersistedState(persistedState),
  };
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
      version: ACHIEVEMENT_STORE_VERSION,
      storage: createVersionedStorage<AchievementPersistedState>(),
      partialize: (state): AchievementPersistedState => ({
        unlockedIds: state.unlockedIds,
      }),
      migrate: (persistedState) => normalizeAchievementPersistedState(persistedState),
      merge: (persistedState, currentState) => mergeAchievementState(persistedState, currentState),
    },
  ),
);
