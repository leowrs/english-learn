import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAchievementStore } from '../../src/stores/achievementStore';
import { usePlayerStore } from '../../src/stores/playerStore';
import { useQuestStore } from '../../src/stores/questStore';
import { useSettingsStore } from '../../src/stores/settingsStore';
import { useSrsStore } from '../../src/stores/srsStore';
import { useStoryStore } from '../../src/stores/storyStore';

type PersistedStorageValue<T> = {
  readonly state: T;
  readonly version?: number;
};

type RehydratableStore = {
  persist: {
    rehydrate: () => Promise<void> | void;
  };
};

const initialPlayerState = usePlayerStore.getState();
const initialStoryState = useStoryStore.getState();
const initialSettingsState = useSettingsStore.getState();
const initialQuestState = useQuestStore.getState();
const initialAchievementState = useAchievementStore.getState();
const initialSrsState = useSrsStore.getState();

function resetStores(): void {
  usePlayerStore.setState({
    profile: initialPlayerState.profile,
    skills: initialPlayerState.skills,
    rank: initialPlayerState.rank,
    recentPerformance: [],
    learningHistory: [],
  });

  useStoryStore.setState({
    currentChapterId: initialStoryState.currentChapterId,
    currentNodeId: initialStoryState.currentNodeId,
    visitedNodes: [],
    choicesMade: {},
    isDialogueActive: false,
    completedChapters: [],
    saveSlots: [],
  });

  useSettingsStore.setState({
    musicVolume: initialSettingsState.musicVolume,
    sfxVolume: initialSettingsState.sfxVolume,
    textSpeed: initialSettingsState.textSpeed,
    language: initialSettingsState.language,
    dailyNewWordLimit: initialSettingsState.dailyNewWordLimit,
    autoPlayDialogue: initialSettingsState.autoPlayDialogue,
  });

  useQuestStore.setState({
    dailyQuests: [],
    streakDays: initialQuestState.streakDays,
    lastCheckInDate: null,
    todayCheckedIn: false,
  });

  useAchievementStore.setState({
    unlockedIds: initialAchievementState.unlockedIds,
    notificationQueue: [],
  });

  useSrsStore.setState({
    cards: [],
    activeCardIds: [],
    currentIndex: 0,
    sessionResults: [],
    isReviewActive: false,
    stats: initialSrsState.stats,
  });
}

function readPersistedStorageValue<T>(key: string): PersistedStorageValue<T> {
  const raw = localStorage.getItem(key);
  expect(raw).not.toBeNull();
  return JSON.parse(raw ?? 'null') as PersistedStorageValue<T>;
}

function writeLegacyStorageValue(key: string, state: unknown): void {
  localStorage.setItem(key, JSON.stringify({ state }));
}

async function rehydrate(store: RehydratableStore): Promise<void> {
  await store.persist.rehydrate();
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-04-18T10:00:00.000Z'));
  localStorage.clear();
  resetStores();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('persisted store migrations', () => {
  it('migrates unversioned player state and rewrites it with version metadata', async () => {
    writeLegacyStorageValue('wkc-player-store', {
      profile: {
        id: 'legacy-player',
        name: 'Legacy Scholar',
        level: 3,
        xp: 120,
        streakDays: 4,
        lastLoginDate: '2026-04-17',
      },
      skills: {
        grammar: { level: 2, xp: 40 },
        reading: { level: 3, xp: 10, maxXp: 300 },
      },
      rank: 'novice',
      recentPerformance: [
        {
          isCorrect: true,
          difficulty: 4,
          timestamp: 123,
          tags: ['grammar', 7],
        },
        {
          isCorrect: 'yes',
          difficulty: 2,
          timestamp: 'bad',
        },
      ],
      learningHistory: [
        {
          date: '2026-04-18',
          type: 'listening',
          correct: true,
          tags: ['audio', 9],
          difficulty: 5,
          score: 88,
        },
        {
          score: 10,
        },
      ],
    });

    await rehydrate(usePlayerStore);

    const state = usePlayerStore.getState();
    expect(state.profile).toMatchObject({
      id: 'legacy-player',
      name: 'Legacy Scholar',
      level: 3,
      xp: 120,
      totalXp: 1620,
      streakDays: 4,
      lastLoginDate: '2026-04-17',
      createdAt: initialPlayerState.profile.createdAt,
    });
    expect(state.rank).toBe('scholar');
    expect(state.skills.grammar).toMatchObject({
      level: 2,
      xp: 40,
      maxXp: 200,
    });
    expect(state.skills.expression).toMatchObject({
      level: 1,
      xp: 0,
      maxXp: 100,
    });
    expect(state.recentPerformance).toEqual([
      {
        isCorrect: true,
        difficulty: 4,
        timestamp: 123,
        tags: ['grammar'],
      },
    ]);
    expect(state.learningHistory).toEqual([
      {
        date: '2026-04-18',
        type: 'listening',
        correct: true,
        tags: ['audio'],
        difficulty: 5,
        score: 88,
      },
    ]);

    const persisted = readPersistedStorageValue<unknown>('wkc-player-store');
    expect(persisted.version).toBe(1);
  });

  it('migrates story progress without keeping duplicate entries', async () => {
    writeLegacyStorageValue('wkc-story-store', {
      currentChapterId: 'chapter-03',
      currentNodeId: 'branch-a',
      visitedNodes: ['start', 'branch-a', 'start'],
      choicesMade: {
        start: 1,
        broken: 'two',
      },
      isDialogueActive: true,
      completedChapters: ['chapter-01', 'chapter-01', 'chapter-02'],
    });

    await rehydrate(useStoryStore);

    const state = useStoryStore.getState();
    expect(state).toMatchObject({
      currentChapterId: 'chapter-03',
      currentNodeId: 'branch-a',
      visitedNodes: ['start', 'branch-a'],
      choicesMade: { start: 1 },
      isDialogueActive: true,
      completedChapters: ['chapter-01', 'chapter-02'],
      saveSlots: [],
    });

    const persisted = readPersistedStorageValue<unknown>('wkc-story-store');
    expect(persisted.version).toBe(2);
  });

  it('hydrates a real story store from its last valid backup after corruption', async () => {
    useStoryStore.getState().startChapter('chapter-01', 'start');
    useStoryStore.getState().advanceToNode('middle');
    localStorage.setItem('wkc-story-store', '{corrupted primary');

    await rehydrate(useStoryStore);

    expect(useStoryStore.getState()).toMatchObject({
      currentChapterId: 'chapter-01',
      currentNodeId: 'start',
      visitedNodes: ['start'],
      isDialogueActive: true,
    });
    expect(() => JSON.parse(localStorage.getItem('wkc-story-store') ?? '')).not.toThrow();
  });

  it('migrates settings to valid in-range values', async () => {
    writeLegacyStorageValue('wkc-settings-store', {
      musicVolume: 1.5,
      sfxVolume: -0.3,
      textSpeed: 'turbo',
      language: 'jp',
      dailyNewWordLimit: 500,
      autoPlayDialogue: true,
    });

    await rehydrate(useSettingsStore);

    const state = useSettingsStore.getState();
    expect(state).toMatchObject({
      musicVolume: 1,
      sfxVolume: 0,
      textSpeed: 'normal',
      language: 'zh',
      dailyNewWordLimit: 50,
      autoPlayDialogue: true,
    });

    const persisted = readPersistedStorageValue<unknown>('wkc-settings-store');
    expect(persisted.version).toBe(1);
  });

  it('migrates quest progress and filters invalid legacy quests', async () => {
    writeLegacyStorageValue('wkc-quest-store', {
      dailyQuests: [
        {
          id: 'quest-grammar',
          type: 'grammar',
          description: 'Complete grammar challenge',
          target: 10,
          progress: 12,
          completed: false,
          xpReward: 30,
        },
        {
          id: 'bad-quest',
          type: 'boss',
        },
      ],
      streakDays: 6,
      lastCheckInDate: '2026-04-18',
    });

    await rehydrate(useQuestStore);

    const state = useQuestStore.getState();
    expect(state.dailyQuests).toEqual([
      {
        id: 'quest-grammar',
        type: 'grammar',
        description: 'Complete grammar challenge',
        target: 10,
        progress: 12,
        completed: true,
        xpReward: 30,
      },
    ]);
    expect(state.streakDays).toBe(6);
    expect(state.lastCheckInDate).toBe('2026-04-18');
    expect(state.todayCheckedIn).toBe(false);

    const persisted = readPersistedStorageValue<unknown>('wkc-quest-store');
    expect(persisted.version).toBe(1);
  });

  it('migrates achievement unlocks and drops transient queue state', async () => {
    writeLegacyStorageValue('wkc-achievement-store', {
      unlockedIds: ['grammar-ace', 'grammar-ace', 99],
      notificationQueue: [
        {
          id: 'grammar-ace',
          title: 'Grammar Ace',
        },
      ],
    });

    await rehydrate(useAchievementStore);

    const state = useAchievementStore.getState();
    expect(state.unlockedIds).toEqual(['grammar-ace']);
    expect(state.notificationQueue).toEqual([]);

    const persisted = readPersistedStorageValue<unknown>('wkc-achievement-store');
    expect(persisted.version).toBe(1);
  });

  it('migrates SRS cards, deduplicates ids, and rebuilds derived stats', async () => {
    writeLegacyStorageValue('wkc-srs-store', {
      cards: [
        {
          id: 'card-1',
          vocabularyId: 'vocab-1',
          easeFactor: 2.5,
          interval: 1,
          repetitions: 0,
          nextReviewDate: '2026-04-18',
          lastReviewDate: null,
        },
        {
          id: 'card-1',
          vocabularyId: 'vocab-1-duplicate',
          easeFactor: 2.1,
          interval: 3,
          repetitions: 1,
          nextReviewDate: '2026-04-20',
          lastReviewDate: '2026-04-17',
        },
        {
          vocabularyId: 'broken-card',
        },
      ],
    });

    await rehydrate(useSrsStore);

    const state = useSrsStore.getState();
    expect(state.cards).toEqual([
      {
        id: 'card-1',
        vocabularyId: 'vocab-1',
        easeFactor: 2.5,
        interval: 1,
        repetitions: 0,
        nextReviewDate: '2026-04-18',
        lastReviewDate: null,
        lastGrade: null,
        isLeech: false,
        leechCount: 0,
      },
    ]);
    expect(state.stats).toMatchObject({
      totalCards: 1,
      dueToday: 1,
      newToday: 1,
      reviewedToday: 0,
      correctRate: 0,
    });

    const persisted = readPersistedStorageValue<unknown>('wkc-srs-store');
    expect(persisted.version).toBe(1);
  });
});
