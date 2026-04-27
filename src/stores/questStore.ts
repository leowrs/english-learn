import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DailyQuest } from '../types/game';
import {
  asBoolean,
  asNonNegativeInteger,
  asNullableString,
  asString,
  createVersionedStorage,
  isRecord,
} from './persistUtils';

interface QuestStoreState {
  readonly dailyQuests: readonly DailyQuest[];
  readonly streakDays: number;
  readonly lastCheckInDate: string | null;
  readonly todayCheckedIn: boolean;
}

interface QuestStoreActions {
  readonly setQuests: (quests: readonly DailyQuest[]) => void;
  readonly updateQuestProgress: (questId: string, progress: number) => void;
  readonly progressQuestByType: (type: DailyQuest['type'], progressDelta?: number) => number;
  readonly completeQuest: (questId: string) => void;
  readonly checkIn: (date: string) => void;
  readonly setStreak: (days: number) => void;
}

type QuestStore = QuestStoreState & QuestStoreActions;
type QuestPersistedState = QuestStoreState;

const QUEST_STORE_VERSION = 1;
const DEFAULT_QUEST_STATE: QuestPersistedState = {
  dailyQuests: [],
  streakDays: 0,
  lastCheckInDate: null,
  todayCheckedIn: false,
};

function normalizeQuestType(value: unknown): DailyQuest['type'] | null {
  switch (value) {
    case 'review':
    case 'grammar':
    case 'reading':
    case 'vocabulary':
    case 'story':
      return value;
    default:
      return null;
  }
}

function normalizeDailyQuest(value: unknown): DailyQuest | null {
  if (!isRecord(value)) {
    return null;
  }

  const id = asString(value.id, '');
  const type = normalizeQuestType(value.type);

  if (!id || !type) {
    return null;
  }

  const target = Math.max(1, asNonNegativeInteger(value.target, 1));
  const progress = asNonNegativeInteger(value.progress, 0);

  return {
    id,
    type,
    description: asString(value.description, ''),
    target,
    progress,
    completed: asBoolean(value.completed, false) || progress >= target,
    xpReward: asNonNegativeInteger(value.xpReward, 0),
  };
}

function normalizeQuestPersistedState(value: unknown): QuestPersistedState {
  if (!isRecord(value)) {
    return DEFAULT_QUEST_STATE;
  }

  return {
    dailyQuests: Array.isArray(value.dailyQuests)
      ? value.dailyQuests
          .map((quest) => normalizeDailyQuest(quest))
          .filter((quest): quest is DailyQuest => quest !== null)
      : [],
    streakDays: asNonNegativeInteger(value.streakDays, DEFAULT_QUEST_STATE.streakDays),
    lastCheckInDate: asNullableString(value.lastCheckInDate, DEFAULT_QUEST_STATE.lastCheckInDate),
    todayCheckedIn: asBoolean(value.todayCheckedIn, DEFAULT_QUEST_STATE.todayCheckedIn),
  };
}

function mergeQuestState(persistedState: unknown, currentState: QuestStore): QuestStore {
  return {
    ...currentState,
    ...normalizeQuestPersistedState(persistedState),
  };
}

export const useQuestStore = create<QuestStoreState & QuestStoreActions>()(
  persist(
    (set) => ({
      ...DEFAULT_QUEST_STATE,

      setQuests: (quests) => set({ dailyQuests: quests }),

      updateQuestProgress: (questId, progress) =>
        set((state) => ({
          dailyQuests: state.dailyQuests.map((q) =>
            q.id === questId
              ? { ...q, progress, completed: progress >= q.target }
              : q,
          ),
        })),

      progressQuestByType: (type, progressDelta = 1) => {
        if (progressDelta <= 0) {
          return 0;
        }

        let earnedXp = 0;
        set((state) => ({
          dailyQuests: state.dailyQuests.map((quest) => {
            if (quest.type !== type || quest.completed) {
              return quest;
            }

            const progress = Math.min(quest.target, quest.progress + progressDelta);
            const completed = progress >= quest.target;
            if (completed && !quest.completed) {
              earnedXp += quest.xpReward;
            }

            return {
              ...quest,
              progress,
              completed,
            };
          }),
        }));
        return earnedXp;
      },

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
      version: QUEST_STORE_VERSION,
      storage: createVersionedStorage<QuestPersistedState>(),
      migrate: (persistedState) => normalizeQuestPersistedState(persistedState),
      merge: (persistedState, currentState) => mergeQuestState(persistedState, currentState),
    },
  ),
);
