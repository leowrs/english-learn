import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { StoryScreen } from './screens/StoryScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { ChallengeScreen } from './screens/ChallengeScreen';
import type { ChapterData, Character } from './types/story';
import { StreakBanner } from './components/ui/StreakBanner';
import { DailyQuestList } from './components/ui/DailyQuestList';
import { useQuestStore } from './stores/questStore';
import { usePlayerStore } from './stores/playerStore';
import { useSrsStore } from './stores/srsStore';
import { useSettingsStore } from './stores/settingsStore';
import { generateDailyQuests } from './systems/quest/dailyQuestGen';
import { checkStreak } from './systems/quest/streakManager';
import {
  useStoryContent,
  useGrammarQuestions,
  useReadingPassages,
  useReadingQuestions,
} from './hooks/useContent';
import type { DailyQuest } from './types/game';

type Screen = 'main-menu' | 'story' | 'challenge' | 'review' | 'profile' | 'settings';
type ChallengeMode = 'grammar' | 'reading' | null;

export function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('main-menu');
  const [challengeMode, setChallengeMode] = useState<ChallengeMode>(null);

  const { dailyQuests, setQuests, streakDays, todayCheckedIn, lastCheckInDate, checkIn, setStreak } = useQuestStore();
  const playerLevel = usePlayerStore((s) => s.profile.level);
  const dueToday = useSrsStore((s) => s.stats.dueToday);

  // Load content
  const storyContent = useStoryContent();
  const grammarContent = useGrammarQuestions();
  const passagesContent = useReadingPassages();
  const readingQContent = useReadingQuestions();

  // Derive chapter and characters from loaded content, fallback to demo
  const chapter: ChapterData = useMemo(() => {
    if (storyContent.chapters.length > 0) {
      return storyContent.chapters[0]!;
    }
    return FALLBACK_CHAPTER;
  }, [storyContent.chapters]);

  const characters: readonly Character[] = useMemo(() => {
    if (storyContent.characters.length > 0) {
      return storyContent.characters;
    }
    return FALLBACK_CHARACTERS;
  }, [storyContent.characters]);

  // Initialize daily quests on first render
  useEffect(() => {
    if (dailyQuests.length === 0) {
      const today = new Date().toISOString().split('T')[0]!;
      const quests = generateDailyQuests(playerLevel, today);
      setQuests(quests);
    }
  }, [dailyQuests.length, playerLevel, setQuests]);

  // Auto check-in on load
  useEffect(() => {
    if (!todayCheckedIn) {
      const today = new Date().toISOString().split('T')[0]!;
      const result = checkStreak(lastCheckInDate, today);
      if (result.isNewDay) {
        checkIn(today);
        setStreak(result.streakBroken ? 1 : streakDays + 1);
      }
    }
  }, [todayCheckedIn, lastCheckInDate, checkIn, setStreak, streakDays]);

  const goBack = useCallback(() => {
    setCurrentScreen('main-menu');
    setChallengeMode(null);
  }, []);

  const openChallenge = useCallback((mode: ChallengeMode) => {
    setChallengeMode(mode);
    setCurrentScreen('challenge');
  }, []);

  // Pick a random reading passage for the challenge
  const readingPassageForChallenge = useMemo(() => {
    if (passagesContent.data.length === 0) return null;
    const idx = Math.floor(Math.random() * passagesContent.data.length);
    return passagesContent.data[idx]!;
  }, [passagesContent.data]);

  const readingQuestionsForPassage = useMemo(() => {
    if (!readingPassageForChallenge) return [];
    return readingQContent.data.filter((q) => q.passageId === readingPassageForChallenge.id);
  }, [readingPassageForChallenge, readingQContent.data]);

  // Pick random grammar questions for a session
  const grammarQuestionsForSession = useMemo(() => {
    if (grammarContent.data.length === 0) return [];
    const shuffled = [...grammarContent.data].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 10);
  }, [grammarContent.data]);

  const isLoading = storyContent.loading || grammarContent.loading || passagesContent.loading || readingQContent.loading;

  return (
    <div
      className="w-full min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={currentScreen + (challengeMode ?? '')}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="flex-1 flex flex-col"
        >
          {currentScreen === 'main-menu' && (
            <MainMenu
              onNavigate={setCurrentScreen}
              streakDays={streakDays}
              dailyQuests={dailyQuests}
              dueToday={dueToday}
              isLoading={isLoading}
              grammarCount={grammarContent.data.length}
              readingCount={passagesContent.data.length}
            />
          )}
          {currentScreen === 'story' && (
            <StoryScreen
              chapter={chapter}
              characters={characters}
              skills={usePlayerStore.getState().skills}
              onChapterEnd={goBack}
              onChallengeTriggered={() => openChallenge('grammar')}
              onBack={goBack}
            />
          )}
          {currentScreen === 'review' && <ReviewScreen onBack={goBack} />}
          {currentScreen === 'profile' && <ProfileScreen onBack={goBack} />}
          {currentScreen === 'challenge' && challengeMode === 'grammar' && grammarQuestionsForSession.length > 0 && (
            <ChallengeScreen
              type="grammar"
              questions={grammarQuestionsForSession}
              onContinue={goBack}
            />
          )}
          {currentScreen === 'challenge' && challengeMode === 'reading' && readingPassageForChallenge && readingQuestionsForPassage.length > 0 && (
            <ChallengeScreen
              type="reading"
              passage={readingPassageForChallenge}
              readingQuestions={readingQuestionsForPassage}
              onContinue={goBack}
            />
          )}
          {currentScreen === 'challenge' && !challengeMode && (
            <ChallengeSelectScreen
              onSelectGrammar={() => openChallenge('grammar')}
              onSelectReading={() => openChallenge('reading')}
              onBack={goBack}
              grammarAvailable={grammarContent.data.length > 0}
              readingAvailable={passagesContent.data.length > 0 && readingQContent.data.length > 0}
            />
          )}
          {currentScreen === 'settings' && <SettingsScreen onBack={goBack} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// --- Challenge Select Screen ---

function ChallengeSelectScreen({
  onSelectGrammar,
  onSelectReading,
  onBack,
  grammarAvailable,
  readingAvailable,
}: {
  readonly onSelectGrammar: () => void;
  readonly onSelectReading: () => void;
  readonly onBack: () => void;
  readonly grammarAvailable: boolean;
  readonly readingAvailable: boolean;
}) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4">
      <h2 className="text-2xl font-bold" style={{ color: 'var(--color-academy-primary)' }}>
        Challenge Arena
      </h2>
      <p className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
        Choose your challenge type
      </p>

      <div className="flex flex-col gap-3 w-full max-w-sm">
        <motion.button
          className="px-6 py-4 rounded-lg text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            borderLeft: '3px solid var(--color-academy-primary)',
          }}
          whileHover={grammarAvailable ? { scale: 1.02 } : undefined}
          onClick={onSelectGrammar}
          disabled={!grammarAvailable}
        >
          <div className="font-semibold" style={{ color: 'var(--color-academy-text)' }}>
            Grammar Quiz
          </div>
          <div className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
            {grammarAvailable ? '10 random questions from the question bank' : 'Loading questions...'}
          </div>
        </motion.button>

        <motion.button
          className="px-6 py-4 rounded-lg text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            borderLeft: '3px solid var(--color-academy-primary)',
          }}
          whileHover={readingAvailable ? { scale: 1.02 } : undefined}
          onClick={onSelectReading}
          disabled={!readingAvailable}
        >
          <div className="font-semibold" style={{ color: 'var(--color-academy-text)' }}>
            Reading Challenge
          </div>
          <div className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
            {readingAvailable ? 'Read a passage and answer comprehension questions' : 'Loading passages...'}
          </div>
        </motion.button>
      </div>

      <button
        className="mt-4 px-6 py-2 rounded-lg cursor-pointer"
        style={{ backgroundColor: 'var(--color-academy-secondary)', color: 'var(--color-academy-text)' }}
        onClick={onBack}
      >
        Back to Menu
      </button>
    </div>
  );
}

// --- Main Menu ---

interface MainMenuProps {
  readonly onNavigate: (screen: Screen) => void;
  readonly streakDays: number;
  readonly dailyQuests: readonly DailyQuest[];
  readonly dueToday: number;
  readonly isLoading: boolean;
  readonly grammarCount: number;
  readonly readingCount: number;
}

function MainMenu({
  onNavigate,
  streakDays,
  dailyQuests,
  dueToday,
  isLoading,
  grammarCount,
  readingCount,
}: MainMenuProps) {
  const challengeSubLabel = isLoading
    ? 'Loading content...'
    : `${grammarCount} grammar questions, ${readingCount} passages`;

  const menuItems: ReadonlyArray<{ screen: Screen; label: string; sublabel: string }> = [
    { screen: 'story', label: 'Continue Story', sublabel: 'Chapter 1: The First Word' },
    { screen: 'review', label: 'Morning Meditation', sublabel: dueToday > 0 ? `${dueToday} cards due` : 'All caught up!' },
    { screen: 'challenge', label: 'Challenge Arena', sublabel: challengeSubLabel },
    { screen: 'profile', label: 'Scholar Profile', sublabel: 'Skills & Progress' },
    { screen: 'settings', label: 'Settings', sublabel: 'Audio, Display, Data' },
  ];

  return (
    <div className="flex-1 flex flex-col items-center px-4 py-8 overflow-y-auto">
      <motion.h1
        className="text-4xl font-bold tracking-wide mb-1"
        style={{ color: 'var(--color-academy-primary)' }}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        The Word Keeper&apos;s Chronicle
      </motion.h1>
      <motion.p
        className="text-lg mb-6"
        style={{ color: 'var(--color-academy-muted)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        Academy of Linguistic Arts
      </motion.p>

      <div className="w-full max-w-md mb-6">
        <StreakBanner streakDays={streakDays} isNewDay={streakDays > 0} />
      </div>

      <div className="flex flex-col gap-3 w-full max-w-md mb-6">
        {menuItems.map(({ screen, label, sublabel }, index) => (
          <motion.button
            key={screen}
            className="px-6 py-4 rounded-lg text-left transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--color-academy-surface)',
              borderLeft: '3px solid var(--color-academy-primary)',
            }}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.15 + index * 0.05 }}
            whileHover={{ scale: 1.02 }}
            onClick={() => onNavigate(screen)}
          >
            <div className="font-semibold" style={{ color: 'var(--color-academy-text)' }}>
              {label}
            </div>
            <div className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
              {sublabel}
            </div>
          </motion.button>
        ))}
      </div>

      {dailyQuests.length > 0 && (
        <div className="w-full max-w-md">
          <DailyQuestList quests={dailyQuests} />
        </div>
      )}
    </div>
  );
}

// --- Settings Screen ---

function SettingsScreen({ onBack }: { readonly onBack: () => void }) {
  const {
    musicVolume, sfxVolume, textSpeed, dailyNewWordLimit,
    setMusicVolume, setSfxVolume, setTextSpeed, setDailyNewWordLimit,
  } = useSettingsStore();

  return (
    <div className="flex-1 flex flex-col items-center px-4 py-8">
      <div className="w-full max-w-md">
        <button
          className="mb-6 text-sm cursor-pointer"
          style={{ color: 'var(--color-academy-muted)' }}
          onClick={onBack}
        >
          &larr; Back to Menu
        </button>

        <h2 className="text-2xl font-bold mb-6" style={{ color: 'var(--color-academy-text)' }}>
          Settings
        </h2>

        <div className="flex flex-col gap-5">
          <SettingsSlider label="Music Volume" value={musicVolume} onChange={setMusicVolume} />
          <SettingsSlider label="SFX Volume" value={sfxVolume} onChange={setSfxVolume} />

          <div>
            <label className="text-sm mb-1 block" style={{ color: 'var(--color-academy-muted)' }}>
              Text Speed
            </label>
            <div className="flex gap-2">
              {(['slow', 'normal', 'fast', 'instant'] as const).map((speed) => (
                <button
                  key={speed}
                  className="px-3 py-1 rounded text-sm cursor-pointer"
                  style={{
                    backgroundColor: textSpeed === speed ? 'var(--color-academy-primary)' : 'var(--color-academy-surface)',
                    color: textSpeed === speed ? '#1a1a2e' : 'var(--color-academy-text)',
                  }}
                  onClick={() => setTextSpeed(speed)}
                >
                  {speed.charAt(0).toUpperCase() + speed.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm mb-1 block" style={{ color: 'var(--color-academy-muted)' }}>
              Daily New Words: {dailyNewWordLimit}
            </label>
            <input
              type="range"
              min={5}
              max={50}
              step={5}
              value={dailyNewWordLimit}
              onChange={(e) => setDailyNewWordLimit(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsSlider({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: number;
  readonly onChange: (v: number) => void;
}) {
  return (
    <div>
      <label className="text-sm mb-1 block" style={{ color: 'var(--color-academy-muted)' }}>
        {label}: {Math.round(value * 100)}%
      </label>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="w-full"
      />
    </div>
  );
}

// --- Fallback data (used when content JSON is not yet available) ---

const FALLBACK_CHARACTERS: readonly Character[] = [
  {
    id: 'shenhe',
    name: 'Shen He',
    nameZh: '\u6C88\u9E64',
    role: 'mentor',
    description: 'The youngest instructor at the Academy.',
    portraits: { default: '', smile: '', serious: '' },
  },
  {
    id: 'luyan',
    name: 'Lu Yan',
    nameZh: '\u9646\u781A',
    role: 'rival',
    description: 'A talented student with exceptional listening skills.',
    portraits: { default: '', excited: '', worried: '' },
  },
];

const FALLBACK_CHAPTER: ChapterData = {
  id: 'chapter-01',
  number: 1,
  title: 'The First Word',
  titleZh: '\u5165\u5B66\u8BD5\u70BC',
  requiredSkills: {},
  characters: ['shenhe', 'luyan'],
  nodes: [
    {
      id: 'start',
      text: 'You stand before the grand gates of the Academy of Linguistic Arts. The ancient stone archway shimmers with faintly glowing inscriptions.',
      nextNodeId: 'meet-shenhe',
    },
    {
      id: 'meet-shenhe',
      characterId: 'shenhe',
      expression: 'default',
      text: 'Welcome, new student. I am Shen He, an instructor here at the Academy. I sense something... unusual about you.',
      nextNodeId: 'shenhe-explain',
    },
    {
      id: 'shenhe-explain',
      characterId: 'shenhe',
      expression: 'serious',
      text: 'You possess a rare gift \u2014 the ability to Resonate with the deep structure of language. But your foundation is weak. We have much work to do.',
      choices: [
        { text: 'I\'m ready to learn.', nextNodeId: 'meet-luyan' },
        { text: 'What exactly is Resonance?', nextNodeId: 'resonance-explain' },
      ],
    },
    {
      id: 'resonance-explain',
      characterId: 'shenhe',
      expression: 'smile',
      text: 'Resonance is the ability to perceive the underlying patterns of language \u2014 grammar, rhythm, meaning. Most students must learn these by rote. You can feel them. But feeling and mastery are very different things.',
      nextNodeId: 'meet-luyan',
    },
    {
      id: 'meet-luyan',
      characterId: 'luyan',
      expression: 'excited',
      text: 'Hey! You must be the new recruit everyone is talking about. I\'m Lu Yan \u2014 we\'re in the same year. Want to grab some tea before the entrance exam?',
      choices: [
        { text: 'Sure, let\'s go.', nextNodeId: 'end' },
        { text: 'I\'d rather prepare on my own.', nextNodeId: 'end' },
      ],
    },
    {
      id: 'end',
      text: 'To be continued... Full story content is loading.',
    },
  ],
};
