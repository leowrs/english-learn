import { beforeEach, describe, expect, it } from 'vitest';
import { useQuestStore } from '../../src/stores/questStore';
import type { DailyQuest } from '../../src/types/game';

type QuestPersistedState = {
  readonly dailyQuests: readonly DailyQuest[];
  readonly streakDays: number;
  readonly lastCheckInDate: string | null;
  readonly todayCheckedIn: boolean;
};

const initialState = useQuestStore.getState();

function resetQuestStore(): void {
  useQuestStore.setState({
    dailyQuests: [],
    streakDays: initialState.streakDays,
    lastCheckInDate: null,
    todayCheckedIn: false,
  });
}

function makeQuest(overrides: Partial<DailyQuest> = {}): DailyQuest {
  return {
    id: 'quest-1',
    type: 'review',
    description: 'Review 10 vocabulary words',
    target: 10,
    progress: 0,
    completed: false,
    xpReward: 25,
    ...overrides,
  };
}

function readPersistedQuestState(): QuestPersistedState {
  const raw = localStorage.getItem('wkc-quest-store');
  expect(raw).not.toBeNull();

  const parsed = JSON.parse(raw ?? 'null') as {
    readonly state?: QuestPersistedState;
  } | null;

  expect(parsed?.state).toBeDefined();
  return parsed!.state!;
}

beforeEach(() => {
  resetQuestStore();
  localStorage.clear();
});

describe('useQuestStore', () => {
  it('updates quest progress and marks quests complete at the target', () => {
    const store = useQuestStore.getState();
    const quest = makeQuest({ id: 'quest-grammar', type: 'grammar', target: 5 });

    store.setQuests([quest]);
    store.updateQuestProgress('quest-grammar', 3);
    expect(useQuestStore.getState().dailyQuests[0]).toMatchObject({
      progress: 3,
      completed: false,
    });

    store.updateQuestProgress('quest-grammar', 5);
    expect(useQuestStore.getState().dailyQuests[0]).toMatchObject({
      progress: 5,
      completed: true,
    });
  });

  it('increments quests by type and returns newly earned rewards only once', () => {
    const store = useQuestStore.getState();
    const reviewQuest = makeQuest({
      id: 'quest-review',
      type: 'review',
      target: 2,
      xpReward: 30,
    });
    const grammarQuest = makeQuest({
      id: 'quest-grammar',
      type: 'grammar',
      target: 3,
      xpReward: 40,
    });

    store.setQuests([reviewQuest, grammarQuest]);

    expect(store.progressQuestByType('grammar')).toBe(0);
    expect(useQuestStore.getState().dailyQuests[1]).toMatchObject({
      progress: 1,
      completed: false,
    });

    expect(store.progressQuestByType('grammar', 2)).toBe(40);
    expect(useQuestStore.getState().dailyQuests[1]).toMatchObject({
      progress: 3,
      completed: true,
    });

    expect(store.progressQuestByType('grammar')).toBe(0);
    expect(useQuestStore.getState().dailyQuests[1]).toMatchObject({
      progress: 3,
      completed: true,
    });
    expect(useQuestStore.getState().dailyQuests[0]).toMatchObject({
      progress: 0,
      completed: false,
    });
  });

  it('supports explicit completion, check-in, and streak updates', () => {
    const store = useQuestStore.getState();
    const quest = makeQuest();

    store.setQuests([quest]);
    store.completeQuest('quest-1');
    store.checkIn('2026-04-18');
    store.setStreak(12);

    const state = useQuestStore.getState();
    expect(state.dailyQuests[0]).toMatchObject({
      id: 'quest-1',
      completed: true,
      progress: 10,
    });
    expect(state.lastCheckInDate).toBe('2026-04-18');
    expect(state.todayCheckedIn).toBe(true);
    expect(state.streakDays).toBe(12);
  });

  it('persists quest state to localStorage', () => {
    const store = useQuestStore.getState();
    const quest = makeQuest({ id: 'quest-vocab', type: 'vocabulary', target: 4 });

    store.setQuests([quest]);
    store.updateQuestProgress('quest-vocab', 4);

    const persisted = readPersistedQuestState();
    expect(persisted.dailyQuests).toEqual([
      expect.objectContaining({
        id: 'quest-vocab',
        completed: true,
        progress: 4,
      }),
    ]);
  });
});
