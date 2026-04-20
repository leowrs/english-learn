import { beforeEach, describe, expect, it } from 'vitest';
import { useAchievementStore, type AchievementNotification } from '../../src/stores/achievementStore';

type AchievementPersistedState = {
  readonly unlockedIds: readonly string[];
};

function resetAchievementStore(): void {
  useAchievementStore.setState({
    unlockedIds: [],
    notificationQueue: [],
  });
}

function makeNotification(id: string, title: string): AchievementNotification {
  return {
    id,
    title,
    description: `${title} description`,
    xpReward: 25,
  };
}

function readPersistedAchievementState(): AchievementPersistedState {
  const raw = localStorage.getItem('wkc-achievement-store');
  expect(raw).not.toBeNull();

  const parsed = JSON.parse(raw ?? 'null') as {
    readonly state?: AchievementPersistedState;
  } | null;

  expect(parsed?.state).toBeDefined();
  return parsed!.state!;
}

beforeEach(() => {
  resetAchievementStore();
  localStorage.clear();
});

describe('useAchievementStore', () => {
  it('unlocks achievements once and enqueues notifications in order', () => {
    const store = useAchievementStore.getState();
    const first = makeNotification('first-steps', 'First Steps');
    const second = makeNotification('streak-3', 'Three Day Streak');

    store.unlockAchievement(first);
    store.unlockAchievement(first);
    store.unlockAchievement(second);

    const state = useAchievementStore.getState();
    expect(state.unlockedIds).toEqual(['first-steps', 'streak-3']);
    expect(state.notificationQueue).toEqual([first, second]);
  });

  it('dismisses and clears notifications without changing unlocked ids', () => {
    const store = useAchievementStore.getState();
    const first = makeNotification('first-steps', 'First Steps');
    const second = makeNotification('streak-3', 'Three Day Streak');

    store.unlockAchievement(first);
    store.unlockAchievement(second);
    store.dismissNotification();

    expect(useAchievementStore.getState().notificationQueue).toEqual([second]);

    store.clearNotifications();

    const state = useAchievementStore.getState();
    expect(state.notificationQueue).toEqual([]);
    expect(state.unlockedIds).toEqual(['first-steps', 'streak-3']);
  });

  it('persists unlocked ids only', () => {
    const store = useAchievementStore.getState();
    store.unlockAchievement(makeNotification('grammar-ace', 'Grammar Ace'));

    const persisted = readPersistedAchievementState();
    expect(persisted).toEqual({ unlockedIds: ['grammar-ace'] });
  });
});
