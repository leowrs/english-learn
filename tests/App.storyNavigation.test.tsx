import type { PropsWithChildren } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from '../src/App';

const questStore = vi.hoisted(() => ({
  dailyQuests: [],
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
}));

const storyStore = vi.hoisted(() => ({
  currentChapterId: '',
  currentNodeId: '',
  visitedNodes: [],
  choicesMade: {},
  isDialogueActive: false,
  completedChapters: [],
}));

const srsStore = vi.hoisted(() => ({
  stats: { dueToday: 0 },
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

vi.mock('../src/screens/MainMenuScreen', () => ({
  MainMenuScreen: ({ onNavigate }: { readonly onNavigate: (screen: string) => void }) => (
    <div>
      <div>main-menu-screen</div>
      <button onClick={() => onNavigate('chapter-select')}>open-chapters</button>
      <button onClick={() => onNavigate('settings')}>open-settings</button>
    </div>
  ),
}));

vi.mock('../src/screens/ChapterSelectScreen', () => ({
  ChapterSelectScreen: ({
    chapters,
    activeStoryChapter,
    onSelectChapter,
    onContinueStory,
    onBack,
  }: {
    readonly chapters: readonly { id: string; title: string }[];
    readonly activeStoryChapter?: { id: string; title: string } | null;
    readonly onSelectChapter: (chapter: { id: string; title: string }) => void;
    readonly onContinueStory?: () => void;
    readonly onBack: () => void;
  }) => (
    <div>
      <div>chapter-select-screen</div>
      <button onClick={() => onSelectChapter(chapters[0]!)}>start-chapter</button>
      {activeStoryChapter && onContinueStory && (
        <button onClick={onContinueStory}>
          continue-{activeStoryChapter.id}
        </button>
      )}
      <button onClick={onBack}>chapter-back</button>
    </div>
  ),
}));

vi.mock('../src/screens/StoryScreen', () => ({
  StoryScreen: ({
    onBack,
    onOpenSettings,
  }: {
    readonly onBack: () => void;
    readonly onOpenSettings?: () => void;
  }) => (
    <div>
      <div>story-screen</div>
      <button onClick={onBack}>story-save-exit</button>
      <button onClick={onOpenSettings}>story-settings</button>
    </div>
  ),
}));

vi.mock('../src/screens/SettingsScreen', () => ({
  SettingsScreen: ({ onBack }: { readonly onBack: () => void }) => (
    <div>
      <div>settings-screen</div>
      <button onClick={onBack}>settings-back</button>
    </div>
  ),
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

vi.mock('../src/screens/ChallengeSelectScreen', () => ({
  ChallengeSelectScreen: () => <div>challenge-select-screen</div>,
}));

vi.mock('../src/screens/WritingScreen', () => ({
  WritingScreen: () => <div>writing-screen</div>,
}));

vi.mock('../src/screens/StatsScreen', () => ({
  StatsScreen: () => <div>stats-screen</div>,
}));

vi.mock('../src/hooks/useAudio', () => ({
  useAudio: vi.fn(),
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

function buildContentState<T>(data: readonly T[]) {
  return {
    data,
    loading: false,
    error: null,
    validationErrors: [],
  };
}

describe('App story navigation', () => {
  beforeEach(() => {
    storyStore.currentChapterId = '';
    storyStore.currentNodeId = '';
    storyStore.visitedNodes = [];
    storyStore.choicesMade = {};
    storyStore.isDialogueActive = false;
    storyStore.completedChapters = [];

    contentHooks.useStoryContent.mockReturnValue({
      chapters: [
        {
          id: 'chapter-01',
          number: 1,
          title: 'Chapter One',
          titleZh: '第一章',
          requiredSkills: {},
          nodes: [],
          characters: [],
        },
      ],
      characters: [],
      loading: false,
      error: null,
      validationErrors: [],
    });
    contentHooks.useGrammarQuestions.mockReturnValue(buildContentState([]));
    contentHooks.useReadingPassages.mockReturnValue(buildContentState([]));
    contentHooks.useReadingQuestions.mockReturnValue(buildContentState([]));
    contentHooks.useVocabulary.mockReturnValue(buildContentState([]));
    contentHooks.useClozeQuestions.mockReturnValue(buildContentState([]));
    contentHooks.useWritingPrompts.mockReturnValue(buildContentState([]));
    contentHooks.useListeningQuestions.mockReturnValue(buildContentState([]));
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('returns to story after opening settings from story mode', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'open-chapters' }));
    fireEvent.click(screen.getByRole('button', { name: 'start-chapter' }));

    expect(screen.getByText('story-screen')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'story-settings' }));
    expect(screen.getByText('settings-screen')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'settings-back' }));
    expect(screen.getByText('story-screen')).toBeInTheDocument();
  });

  it('offers a continue-story entry when active story progress exists', () => {
    storyStore.currentChapterId = 'chapter-01';
    storyStore.currentNodeId = 'chapter-01-mid';
    storyStore.visitedNodes = ['chapter-01-start', 'chapter-01-mid'];
    storyStore.isDialogueActive = true;

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'open-chapters' }));

    expect(screen.getByRole('button', { name: 'continue-chapter-01' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'continue-chapter-01' }));
    expect(screen.getByText('story-screen')).toBeInTheDocument();
  });
});
