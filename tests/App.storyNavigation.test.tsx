import type { PropsWithChildren } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { App } from '../src/App';

interface MockStorySaveSlot {
  id: string;
  chapterId: string;
  chapterTitle: string;
  currentNodeId: string;
  previewText: string;
  chapterNumber: number;
  savedAt: string;
  visitedNodes: readonly string[];
  choicesMade: Readonly<Record<string, number>>;
}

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
  visitedNodes: [] as string[],
  choicesMade: {},
  isDialogueActive: false,
  completedChapters: [] as string[],
  saveSlots: [] as MockStorySaveSlot[],
  loadSaveSlot: vi.fn(),
  deleteSaveSlot: vi.fn(),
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
    saveSlots,
    onSelectChapter,
    onContinueStory,
    onLoadSave,
    onBack,
  }: {
    readonly chapters: readonly { id: string; title: string }[];
    readonly activeStoryChapter?: { id: string; title: string } | null;
    readonly saveSlots?: readonly { id: string }[];
    readonly onSelectChapter: (chapter: { id: string; title: string }) => void;
    readonly onContinueStory?: () => void;
    readonly onLoadSave?: (slotId: string) => void;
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
      {saveSlots?.map((slot) => (
        <button key={slot.id} onClick={() => onLoadSave?.(slot.id)}>
          load-{slot.id}
        </button>
      ))}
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
    audioHooks.playBgm.mockClear();
    audioHooks.stopBgm.mockClear();
    audioHooks.playSfx.mockClear();
    audioHooks.useAudio.mockClear();
    audioHooks.useAudio.mockReturnValue({
      playBgm: audioHooks.playBgm,
      stopBgm: audioHooks.stopBgm,
      playSfx: audioHooks.playSfx,
    });

    storyStore.currentChapterId = '';
    storyStore.currentNodeId = '';
    storyStore.visitedNodes = [];
    storyStore.choicesMade = {};
    storyStore.isDialogueActive = false;
    storyStore.completedChapters = [];
    storyStore.saveSlots = [];
    storyStore.loadSaveSlot.mockReset();
    storyStore.deleteSaveSlot.mockReset();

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

  it('returns to story after opening settings from story mode', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'open-chapters' }));
    fireEvent.click(await screen.findByRole('button', { name: 'start-chapter' }));

    expect(await screen.findByText('story-screen')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'story-settings' }));
    expect(await screen.findByText('settings-screen')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'settings-back' }));
    expect(await screen.findByText('story-screen')).toBeInTheDocument();
  });

  it('requests the matching background music as the active screen changes', async () => {
    render(<App />);

    expect(audioHooks.playBgm).toHaveBeenLastCalledWith('bgm-main-menu');

    fireEvent.click(screen.getByRole('button', { name: 'open-chapters' }));
    fireEvent.click(await screen.findByRole('button', { name: 'start-chapter' }));

    expect(await screen.findByText('story-screen')).toBeInTheDocument();
    expect(audioHooks.playBgm).toHaveBeenLastCalledWith('bgm-story');

    fireEvent.click(screen.getByRole('button', { name: 'story-save-exit' }));

    expect(await screen.findByText('main-menu-screen')).toBeInTheDocument();
    expect(audioHooks.playBgm).toHaveBeenLastCalledWith('bgm-main-menu');
  });

  it('offers a continue-story entry when active story progress exists', async () => {
    storyStore.currentChapterId = 'chapter-01';
    storyStore.currentNodeId = 'chapter-01-mid';
    storyStore.visitedNodes = ['chapter-01-start', 'chapter-01-mid'];
    storyStore.isDialogueActive = true;

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'open-chapters' }));

    expect(await screen.findByRole('button', { name: 'continue-chapter-01' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'continue-chapter-01' }));
    expect(await screen.findByText('story-screen')).toBeInTheDocument();
  });

  it('loads a manual save slot from chapter select', async () => {
    storyStore.saveSlots = [
      {
        id: 'slot-1',
        chapterId: 'chapter-01',
        chapterTitle: 'Chapter One',
        currentNodeId: 'chapter-01-mid',
        previewText: 'Midpoint scene',
        chapterNumber: 1,
        savedAt: '2026-04-22T10:40:00.000Z',
        visitedNodes: ['chapter-01-start', 'chapter-01-mid'],
        choicesMade: {},
      },
    ];

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: 'open-chapters' }));
    fireEvent.click(await screen.findByRole('button', { name: 'load-slot-1' }));

    expect(storyStore.loadSaveSlot).toHaveBeenCalledWith('slot-1');
    expect(await screen.findByText('story-screen')).toBeInTheDocument();
  });
});
