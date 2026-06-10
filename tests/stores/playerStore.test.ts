import { beforeEach, describe, expect, it } from 'vitest';
import { usePlayerStore, type LearningHistoryEntry } from '../../src/stores/playerStore';
import type { PerformanceRecord } from '../../src/systems/adaptive/difficultyEngine';
import type { SkillDimension } from '../../src/types/game';

type PlayerPersistedState = {
  readonly profile: ReturnType<typeof usePlayerStore.getState>['profile'];
  readonly skills: ReturnType<typeof usePlayerStore.getState>['skills'];
  readonly rank: ReturnType<typeof usePlayerStore.getState>['rank'];
  readonly recentPerformance: readonly PerformanceRecord[];
  readonly learningHistory: readonly LearningHistoryEntry[];
};

const initialState = usePlayerStore.getState();

function resetPlayerStore(): void {
  usePlayerStore.setState({
    profile: initialState.profile,
    skills: initialState.skills,
    rank: initialState.rank,
    recentPerformance: [],
    learningHistory: [],
  });
}

function readPersistedPlayerState(): PlayerPersistedState {
  const raw = localStorage.getItem('wkc-player-store');
  expect(raw).not.toBeNull();

  const parsed = JSON.parse(raw ?? 'null') as {
    readonly state?: PlayerPersistedState;
  } | null;

  expect(parsed?.state).toBeDefined();
  return parsed!.state!;
}

beforeEach(() => {
  resetPlayerStore();
  localStorage.clear();
});

describe('usePlayerStore', () => {
  it('updates xp, level, rank, and persists the profile state with the shared level curve', () => {
    const store = usePlayerStore.getState();

    store.setProfile({
      ...store.profile,
      level: 2,
      xp: 990,
      totalXp: 1490,
      streakDays: 2,
      lastLoginDate: '2026-04-18',
    });
    store.addXp(20);

    const state = usePlayerStore.getState();
    expect(state.profile.level).toBe(3);
    expect(state.profile.xp).toBe(10);
    expect(state.profile.totalXp).toBe(1510);
    expect(state.rank).toBe('scholar');

    const persisted = readPersistedPlayerState();
    expect(persisted.profile.level).toBe(3);
    expect(persisted.profile.xp).toBe(10);
    expect(persisted.profile.totalXp).toBe(1510);
    expect(persisted.rank).toBe('scholar');
  });

  it('levels skills independently without affecting other dimensions', () => {
    const store = usePlayerStore.getState();
    const target: SkillDimension = 'grammar';

    store.addSkillXp(target, 350);

    const state = usePlayerStore.getState();
    expect(state.skills.grammar.level).toBe(3);
    expect(state.skills.grammar.xp).toBe(50);
    expect(state.skills.grammar.maxXp).toBe(300);
    expect(state.skills.reading.level).toBe(1);
    expect(state.skills.hearing.level).toBe(1);
  });

  it('tracks streak and last login date', () => {
    const store = usePlayerStore.getState();

    store.updateStreak(11);
    store.setLastLoginDate('2026-04-18');

    const state = usePlayerStore.getState();
    expect(state.profile.streakDays).toBe(11);
    expect(state.profile.lastLoginDate).toBe('2026-04-18');
  });

  it('keeps only the most recent performance and learning history entries', () => {
    const store = usePlayerStore.getState();

    for (let i = 0; i < 105; i += 1) {
      const record: PerformanceRecord = {
        isCorrect: i % 2 === 0,
        difficulty: (i % 5) + 1,
        timestamp: i,
        tags: [`tag-${i}`],
      };
      store.recordPerformance(record);
    }

    for (let i = 0; i < 505; i += 1) {
      const entry: LearningHistoryEntry = {
        date: `2026-04-${String((i % 28) + 1).padStart(2, '0')}`,
        type: 'grammar',
        correct: i % 2 === 0,
        tags: [`lesson-${i}`],
        difficulty: (i % 5) + 1,
        score: i,
      };
      store.recordLearning(entry);
    }

    const state = usePlayerStore.getState();
    expect(state.recentPerformance).toHaveLength(100);
    expect(state.recentPerformance[0]?.timestamp).toBe(5);
    expect(state.recentPerformance[state.recentPerformance.length - 1]?.timestamp).toBe(104);
    expect(state.learningHistory).toHaveLength(500);
    expect(state.learningHistory[0]?.score).toBe(5);
    expect(state.learningHistory[state.learningHistory.length - 1]?.score).toBe(504);
  });
});
