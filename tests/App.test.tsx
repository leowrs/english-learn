import type { PropsWithChildren } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { App } from '../src/App';
import type { DailyQuest } from '../src/types/game';

const questStore = vi.hoisted(() => ({
  dailyQuests: [] as DailyQuest[],
  setQuests: vi.fn(),
  streakDays: 0,
  todayCheckedIn: true,
  lastCheckInDate: '2026-04-20',
  checkIn: vi.fn(),
  setStreak: vi.fn(),
}));

const playerStore = vi.hoisted(() => ({
  profile: { level: 1 },
  skills: {
    hearing: { level: 1, xp: 0, maxXp: 100 },
    reading: { level: 1, xp: 0, maxXp: 100 },
    grammar: { level: 1, xp: 0, maxXp: 100 },
    lexicon: { level: 1, xp: 0, maxXp: 100 },
    expression: { level: 1, xp: 0, maxXp: 100 },
    synthesis: { level: 1, xp: 0, maxXp: 100 },
  },
  recentPerformance: [],
  learningHistory: [],
  addXp: vi.fn(),
  updateStreak: vi.fn(),
}));

const storyStore = vi.hoisted(() => ({
  currentChapterId: '',
  isDialogueActive: false,
  completedChapters: [] as string[],
  saveSlots: [] as unknown[],
  loadSaveSlot: vi.fn(),
  deleteSaveSlot: vi.fn(),
}));

const srsStore = vi.hoisted(() => ({
  stats: { dueToday: 0 },
  refreshStats: vi.fn(),
}));

const settingsStore = vi.hoisted(() => ({
  textSpeed: 'normal' as const,
  autoPlayDialogue: false,
}));

const achievementStore = vi.hoisted(() => ({
  unlockAchievement: vi.fn(),
  unlockedIds: [],
}));

const contentHooks = vi.hoisted(() => ({
  useStoryContent: vi.fn(),
  useGrammarQuestions: vi.fn(),
  useReadingPassages: vi.fn(),
  useReadingQuestions: vi.fn(),
  useVocabulary: vi.fn(),
  useClozeQuestions: vi.fn(),
  useWritingPrompts: vi.fn(),
  useListeningQuestions: vi.fn(),
}));

const audioHooks = vi.hoisted(() => {
  const hooks = {
    playBgm: vi.fn(),
    stopBgm: vi.fn(),
    playSfx: vi.fn(),
    useAudio: vi.fn(),
  };
  hooks.useAudio.mockReturnValue({
    playBgm: hooks.playBgm,
    stopBgm: hooks.stopBgm,
    playSfx: hooks.playSfx,
  });
  return hooks;
});

vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: PropsWithChildren<Record<string, unknown>>) => {
      const { initial, animate, exit, transition, whileHover, whileTap, ...rest } = props;
      return <div {...rest}>{children}</div>;
    },
  },
  AnimatePresence: ({ children }: PropsWithChildren) => <>{children}</>,
}));

vi.mock('../src/components/ui/AchievementToast', () => ({
  AchievementToast: () => <div>achievement-toast</div>,
}));

vi.mock('../src/components/ui/LoadingScreen', () => ({
  LoadingScreen: ({ message }: { message: string }) => <div>{message}</div>,
}));

vi.mock('../src/screens/StoryScreen', () => ({
  StoryScreen: () => <div>story-screen</div>,
}));

vi.mock('../src/screens/ReviewScreen', () => ({
  ReviewScreen: () => <div>review-screen</div>,
}));

vi.mock('../src/screens/ProfileScreen', () => ({
  ProfileScreen: () => <div>profile-screen</div>,
}));

vi.mock('../src/screens/ChallengeScreen', () => ({
  ChallengeScreen: () => <div>challenge-screen</div>,
}));

vi.mock('../src/screens/MainMenuScreen', () => ({
  MainMenuScreen: () => <div>main-menu-screen</div>,
}));

vi.mock('../src/screens/SettingsScreen', () => ({
  SettingsScreen: () => <div>settings-screen</div>,
}));

vi.mock('../src/screens/ChallengeSelectScreen', () => ({
  ChallengeSelectScreen: () => <div>challenge-select-screen</div>,
}));

vi.mock('../src/screens/ChapterSelectScreen', () => ({
  ChapterSelectScreen: () => <div>chapter-select-screen</div>,
}));

vi.mock('../src/screens/WritingScreen', () => ({
  WritingScreen: () => <div>writing-screen</div>,
}));

vi.mock('../src/screens/StatsScreen', () => ({
  StatsScreen: () => <div>stats-screen</div>,
}));

vi.mock('../src/hooks/useAudio', () => ({
  useAudio: audioHooks.useAudio,
}));

vi.mock('../src/stores/questStore', () => ({
  useQuestStore: () => questStore,
}));

vi.mock('../src/stores/playerStore', () => ({
  usePlayerStore: (selector?: (state: typeof playerStore) => unknown) => (selector ? selector(playerStore) : playerStore),
}));

vi.mock('../src/stores/storyStore', () => ({
  useStoryStore: (selector?: (state: typeof storyStore) => unknown) => (selector ? selector(storyStore) : storyStore),
}));

vi.mock('../src/stores/srsStore', () => ({
  useSrsStore: (selector?: (state: typeof srsStore) => unknown) => (selector ? selector(srsStore) : srsStore),
}));

vi.mock('../src/stores/settingsStore', () => ({
  useSettingsStore: (selector?: (state: typeof settingsStore) => unknown) => (selector ? selector(settingsStore) : settingsStore),
}));

vi.mock('../src/stores/achievementStore', () => ({
  useAchievementStore: (selector?: (state: typeof achievementStore) => unknown) => (selector ? selector(achievementStore) : achievementStore),
}));

vi.mock('../src/hooks/useContent', () => contentHooks);

function emptyContentState() {
  return {
    data: [],
    loading: false,
    error: 'Failed to fetch content pack',
    validationErrors: [],
  };
}

describe('App desktop content errors', () => {
  beforeEach(() => {
    window.electronAPI = {
      platform: 'win32',
      isPackaged: true,
      resolveContentUrl: vi.fn((relativePath: string) => `content://${relativePath}`),
    };

    contentHooks.useStoryContent.mockReturnValue({
      characters: [],
      chapters: [],
      loading: false,
      error: 'Failed to fetch story content',
      validationErrors: [],
    });
    contentHooks.useGrammarQuestions.mockReturnValue(emptyContentState());
    contentHooks.useReadingPassages.mockReturnValue(emptyContentState());
    contentHooks.useReadingQuestions.mockReturnValue(emptyContentState());
    contentHooks.useVocabulary.mockReturnValue(emptyContentState());
    contentHooks.useClozeQuestions.mockReturnValue(emptyContentState());
    contentHooks.useWritingPrompts.mockReturnValue(emptyContentState());
    contentHooks.useListeningQuestions.mockReturnValue(emptyContentState());
  });

  afterEach(() => {
    delete window.electronAPI;
    vi.clearAllMocks();
  });

  it('shows a blocking error instead of fallback story content in packaged desktop builds', () => {
    render(<App />);

    expect(screen.getByText('Desktop Content Error')).toBeInTheDocument();
    expect(screen.getByText(/Missing required content packs:/i)).toBeInTheDocument();
    expect(screen.queryByText('main-menu-screen')).not.toBeInTheDocument();
  });
});

describe('App daily quest initialization', () => {
  beforeEach(() => {
    delete window.electronAPI;
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 3, 25, 0, 30, 0));
    questStore.dailyQuests = [
      {
        id: 'quest-story-2026-04-24',
        type: 'story',
        description: 'Progress through the story',
        target: 1,
        progress: 0,
        completed: false,
        xpReward: 50,
      },
    ];
    questStore.setQuests.mockClear();
    contentHooks.useStoryContent.mockReturnValue({
      characters: [{ id: 'mentor' }],
      chapters: [{ id: 'chapter-01' }],
      loading: false,
      error: null,
      validationErrors: [],
    });
    contentHooks.useGrammarQuestions.mockReturnValue({ data: [], loading: false, error: null, validationErrors: [] });
    contentHooks.useReadingPassages.mockReturnValue({ data: [], loading: false, error: null, validationErrors: [] });
    contentHooks.useReadingQuestions.mockReturnValue({ data: [], loading: false, error: null, validationErrors: [] });
    contentHooks.useVocabulary.mockReturnValue({ data: [], loading: false, error: null, validationErrors: [] });
    contentHooks.useClozeQuestions.mockReturnValue({ data: [], loading: false, error: null, validationErrors: [] });
    contentHooks.useWritingPrompts.mockReturnValue({ data: [], loading: false, error: null, validationErrors: [] });
    contentHooks.useListeningQuestions.mockReturnValue({ data: [], loading: false, error: null, validationErrors: [] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('replaces persisted daily quests when they belong to a previous date', () => {
    render(<App />);

    expect(questStore.setQuests).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({
          id: expect.stringContaining('2026-04-25'),
        }),
      ]),
    );
  });

  it('checks in again when a persisted checked-in flag belongs to yesterday', () => {
    questStore.todayCheckedIn = true;
    questStore.lastCheckInDate = '2026-04-24';
    questStore.streakDays = 4;

    render(<App />);

    expect(questStore.checkIn).toHaveBeenCalledWith('2026-04-25');
    expect(questStore.setStreak).toHaveBeenCalledWith(5);
    expect(playerStore.updateStreak).toHaveBeenCalledWith(5);
  });
});
