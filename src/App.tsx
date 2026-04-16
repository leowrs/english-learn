import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { StoryScreen } from './screens/StoryScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { ChallengeScreen } from './screens/ChallengeScreen';
import { MainMenuScreen } from './screens/MainMenuScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ChallengeSelectScreen } from './screens/ChallengeSelectScreen';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import type { ChapterData, Character } from './types/story';
import { useQuestStore } from './stores/questStore';
import { usePlayerStore } from './stores/playerStore';
import { useSrsStore } from './stores/srsStore';
import { generateDailyQuests } from './systems/quest/dailyQuestGen';
import { checkStreak } from './systems/quest/streakManager';
import {
  useStoryContent,
  useGrammarQuestions,
  useReadingPassages,
  useReadingQuestions,
} from './hooks/useContent';
import { useAudio } from './hooks/useAudio';
import { FALLBACK_CHAPTER, FALLBACK_CHARACTERS } from './data/fallbackContent';

type Screen = 'main-menu' | 'story' | 'challenge' | 'review' | 'profile' | 'settings';
type ChallengeMode = 'grammar' | 'reading' | null;

export function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('main-menu');
  const [challengeMode, setChallengeMode] = useState<ChallengeMode>(null);

  const { dailyQuests, setQuests, streakDays, todayCheckedIn, lastCheckInDate, checkIn, setStreak } = useQuestStore();
  const playerLevel = usePlayerStore((s) => s.profile.level);
  const dueToday = useSrsStore((s) => s.stats.dueToday);

  // Initialize audio system
  useAudio();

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

  if (isLoading && currentScreen === 'main-menu') {
    return <LoadingScreen message="Preparing the Academy..." />;
  }

  return (
    <ErrorBoundary>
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
              <MainMenuScreen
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
                onChallengeTriggered={(type) => openChallenge(type === 'reading' ? 'reading' : 'grammar')}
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
    </ErrorBoundary>
  );
}
