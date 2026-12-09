import { Suspense, lazy, useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MainMenuScreen } from './screens/MainMenuScreen';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { ContentErrorState } from './components/common/ContentErrorState';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import type { VocabQuizQuestion } from './components/mini-games/vocabulary/VocabularyQuiz';
import type { ChapterData, Character } from './types/story';
import { shuffle } from './utils/shuffle';
import { findFourItemIndex, toFourItems } from './utils/optionTuple';
import { useQuestStore } from './stores/questStore';
import { usePlayerStore } from './stores/playerStore';
import { useStoryStore } from './stores/storyStore';
import { useSrsStore } from './stores/srsStore';
import { useSettingsStore } from './stores/settingsStore';
import { generateDailyQuests } from './systems/quest/dailyQuestGen';
import { checkStreak } from './systems/quest/streakManager';
import { BGM_KEYS, type BgmKey } from './systems/audio/audioKeys';
import {
  useStoryContent,
  useGrammarQuestions,
  useReadingPassages,
  useReadingQuestions,
  useVocabulary,
  useClozeQuestions,
  useWritingPrompts,
  useListeningQuestions,
} from './hooks/useContent';
import { useAudio } from './hooks/useAudio';
import { FALLBACK_CHAPTER, FALLBACK_CHARACTERS } from './data/fallbackContent';
import { recommendDifficulty, filterByDifficulty } from './systems/adaptive/difficultyEngine';
import { AchievementToast } from './components/ui/AchievementToast';
import { useAchievementStore } from './stores/achievementStore';
import { checkNewAchievements, buildAchievementStats } from './systems/achievement/achievementChecker';
import { isPackagedDesktopApp } from './utils/runtime';
import { useCurrentLocalDateKey } from './hooks/useCurrentLocalDateKey';

const StoryScreen = lazy(async () => {
  const module = await import('./screens/StoryScreen');
  return { default: module.StoryScreen };
});
const ReviewScreen = lazy(async () => {
  const module = await import('./screens/ReviewScreen');
  return { default: module.ReviewScreen };
});
const ProfileScreen = lazy(async () => {
  const module = await import('./screens/ProfileScreen');
  return { default: module.ProfileScreen };
});
const ChallengeScreen = lazy(async () => {
  const module = await import('./screens/ChallengeScreen');
  return { default: module.ChallengeScreen };
});
const SettingsScreen = lazy(async () => {
  const module = await import('./screens/SettingsScreen');
  return { default: module.SettingsScreen };
});
const ChallengeSelectScreen = lazy(async () => {
  const module = await import('./screens/ChallengeSelectScreen');
  return { default: module.ChallengeSelectScreen };
});
const ChapterSelectScreen = lazy(async () => {
  const module = await import('./screens/ChapterSelectScreen');
  return { default: module.ChapterSelectScreen };
});
const ChapterReplayScreen = lazy(async () => {
  const module = await import('./screens/ChapterReplayScreen');
  return { default: module.ChapterReplayScreen };
});
const WritingScreen = lazy(async () => {
  const module = await import('./screens/WritingScreen');
  return { default: module.WritingScreen };
});
const StatsScreen = lazy(async () => {
  const module = await import('./screens/StatsScreen');
  return { default: module.StatsScreen };
});

type Screen = 'main-menu' | 'story' | 'chapter-replay' | 'challenge' | 'review' | 'profile' | 'settings' | 'chapter-select' | 'writing' | 'stats';
type ChallengeMode = 'grammar' | 'reading' | 'vocabulary' | 'cloze' | 'listening' | null;
type SupportedTextSpeed = 'slow' | 'normal' | 'fast' | 'instant';

const STORY_TEXT_SPEED_MS: Record<SupportedTextSpeed, number> = {
  slow: 45,
  normal: 30,
  fast: 16,
  instant: 1,
};

function resolveBgmForScreen(currentScreen: Screen, settingsReturnScreen: Screen): BgmKey {
  if (currentScreen === 'settings') {
    return settingsReturnScreen === 'story' || settingsReturnScreen === 'chapter-replay'
      ? BGM_KEYS.STORY
      : BGM_KEYS.MAIN_MENU;
  }

  if (currentScreen === 'story' || currentScreen === 'chapter-replay') {
    return BGM_KEYS.STORY;
  }

  if (currentScreen === 'challenge') {
    return BGM_KEYS.CHALLENGE;
  }

  if (currentScreen === 'review' || currentScreen === 'writing') {
    return BGM_KEYS.REVIEW;
  }

  return BGM_KEYS.MAIN_MENU;
}

export function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('main-menu');
  const [challengeMode, setChallengeMode] = useState<ChallengeMode>(null);
  const [challengeSessionId, setChallengeSessionId] = useState(0);
  const [selectedChapter, setSelectedChapter] = useState<ChapterData | null>(null);
  const [settingsReturnScreen, setSettingsReturnScreen] = useState<Screen>('main-menu');

  const { dailyQuests, setQuests, streakDays, lastCheckInDate, checkIn, setStreak } = useQuestStore();
  const playerLevel = usePlayerStore((s) => s.profile.level);
  const skills = usePlayerStore((s) => s.skills);
  const completedChapters = useStoryStore((s) => s.completedChapters);
  const currentStoryChapterId = useStoryStore((s) => s.currentChapterId);
  const isStoryActive = useStoryStore((s) => s.isDialogueActive);
  const saveSlots = useStoryStore((s) => s.saveSlots);
  const loadSaveSlot = useStoryStore((s) => s.loadSaveSlot);
  const deleteSaveSlot = useStoryStore((s) => s.deleteSaveSlot);
  const dueToday = useSrsStore((s) => s.stats.dueToday);
  const refreshSrsStats = useSrsStore((s) => s.refreshStats);
  const recentPerformance = usePlayerStore((s) => s.recentPerformance);
  const [challengePerformanceSnapshot, setChallengePerformanceSnapshot] = useState(recentPerformance);
  const learningHistory = usePlayerStore((s) => s.learningHistory);
  const unlockAchievement = useAchievementStore((s) => s.unlockAchievement);
  const unlockedIds = useAchievementStore((s) => s.unlockedIds);
  const addXp = usePlayerStore((s) => s.addXp);
  const updatePlayerStreak = usePlayerStore((s) => s.updateStreak);
  const textSpeed = useSettingsStore((s) => s.textSpeed);
  const autoPlayDialogue = useSettingsStore((s) => s.autoPlayDialogue);
  const isPackagedDesktop = isPackagedDesktopApp();
  const today = useCurrentLocalDateKey();

  // Initialize audio system
  const { playBgm: playScreenBgm } = useAudio();

  // Load content
  const storyContent = useStoryContent();
  const grammarContent = useGrammarQuestions();
  const passagesContent = useReadingPassages();
  const readingQContent = useReadingQuestions();
  const vocabularyContent = useVocabulary();
  const clozeContent = useClozeQuestions();
  const writingContent = useWritingPrompts();
  const listeningContent = useListeningQuestions();

  const isLoading = storyContent.loading || grammarContent.loading || passagesContent.loading || readingQContent.loading || vocabularyContent.loading || clozeContent.loading || writingContent.loading || listeningContent.loading;

  const packagedContentFailure = useMemo(() => {
    if (!isPackagedDesktop || isLoading) {
      return null;
    }

    const errorMessages = [
      storyContent.error,
      grammarContent.error,
      passagesContent.error,
      readingQContent.error,
      vocabularyContent.error,
      clozeContent.error,
      writingContent.error,
      listeningContent.error,
    ].filter((message): message is string => Boolean(message));

    const missingCollections: string[] = [];
    if (storyContent.chapters.length === 0 || storyContent.characters.length === 0) {
      missingCollections.push('story');
    }
    if (grammarContent.data.length === 0) missingCollections.push('grammar');
    if (passagesContent.data.length === 0 || readingQContent.data.length === 0) missingCollections.push('reading');
    if (vocabularyContent.data.length === 0) missingCollections.push('vocabulary');
    if (clozeContent.data.length === 0) missingCollections.push('cloze');
    if (writingContent.data.length === 0) missingCollections.push('writing');
    if (listeningContent.data.length === 0) missingCollections.push('listening');

    if (errorMessages.length === 0 && missingCollections.length === 0) {
      return null;
    }

    const detailParts: string[] = [];
    if (missingCollections.length > 0) {
      detailParts.push(`Missing required content packs: ${Array.from(new Set(missingCollections)).join(', ')}.`);
    }
    if (errorMessages.length > 0) {
      detailParts.push(errorMessages[0]!);
    }

    return detailParts.join(' ');
  }, [
    isPackagedDesktop,
    isLoading,
    storyContent.error,
    storyContent.chapters.length,
    storyContent.characters.length,
    grammarContent.error,
    grammarContent.data.length,
    passagesContent.error,
    passagesContent.data.length,
    readingQContent.error,
    readingQContent.data.length,
    vocabularyContent.error,
    vocabularyContent.data.length,
    clozeContent.error,
    clozeContent.data.length,
    writingContent.error,
    writingContent.data.length,
    listeningContent.error,
    listeningContent.data.length,
  ]);

  const shouldUseFallbackContent = !isPackagedDesktop && !packagedContentFailure;

  // Derive chapter and characters from loaded content, fallback to demo outside packaged desktop builds.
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
    const hasTodayQuests = dailyQuests.length > 0
      && dailyQuests.every((quest) => quest.id.endsWith(today));

    if (!hasTodayQuests) {
      const quests = generateDailyQuests(playerLevel, today);
      setQuests(quests);
    }
  }, [dailyQuests, playerLevel, setQuests, today]);

  // Auto check-in on load
  useEffect(() => {
    const result = checkStreak(lastCheckInDate, today);
    if (result.isNewDay) {
      const nextStreak = result.streakBroken ? 1 : streakDays + 1;
      checkIn(today);
      setStreak(nextStreak);
      updatePlayerStreak(nextStreak);
      return;
    }

    updatePlayerStreak(streakDays);
  }, [lastCheckInDate, checkIn, setStreak, streakDays, today, updatePlayerStreak]);

  useEffect(() => {
    refreshSrsStats(today);
  }, [refreshSrsStats, today]);

  // Check achievements when learning history changes
  useEffect(() => {
    if (learningHistory.length === 0) return;
    const skillLevels: Record<string, number> = {};
    for (const [key, val] of Object.entries(skills)) {
      skillLevels[key] = val.level;
    }
    const stats = buildAchievementStats({
      learningHistory,
      streakDays,
      completedChapters,
      skillLevels,
    });
    const newAchievements = checkNewAchievements(stats, unlockedIds);
    for (const achievement of newAchievements) {
      unlockAchievement({
        id: achievement.id,
        title: achievement.title,
        description: achievement.description,
        xpReward: achievement.xpReward,
      });
      addXp(achievement.xpReward);
    }
  }, [learningHistory, streakDays, completedChapters, skills, unlockedIds, unlockAchievement, addXp]);

  useEffect(() => {
    if (packagedContentFailure) return;
    if (isLoading && currentScreen === 'main-menu') return;

    playScreenBgm(resolveBgmForScreen(currentScreen, settingsReturnScreen));
  }, [currentScreen, isLoading, packagedContentFailure, playScreenBgm, settingsReturnScreen]);

  const goBack = useCallback(() => {
    setCurrentScreen('main-menu');
    setChallengeMode(null);
    setSelectedChapter(null);
  }, []);

  const openSettings = useCallback((returnScreen: Screen) => {
    setSettingsReturnScreen(returnScreen);
    setCurrentScreen('settings');
  }, []);

  const handleMainMenuNavigate = useCallback((screen: Screen) => {
    if (screen === 'settings') {
      openSettings('main-menu');
      return;
    }

    setCurrentScreen(screen);
  }, [openSettings]);

  const handleSettingsBack = useCallback(() => {
    setCurrentScreen(settingsReturnScreen);
  }, [settingsReturnScreen]);

  const openChallenge = useCallback((mode: ChallengeMode) => {
    setChallengePerformanceSnapshot([...recentPerformance]);
    setChallengeSessionId((sessionId) => sessionId + 1);
    setChallengeMode(mode);
    setCurrentScreen('challenge');
  }, [recentPerformance]);

  const openChallengeMenu = useCallback(() => {
    setChallengeMode(null);
    setCurrentScreen('challenge');
  }, []);

  const handleSelectChapter = useCallback((chapter: ChapterData) => {
    setSelectedChapter(chapter);
    setCurrentScreen('story');
  }, []);

  const handleReplayChapter = useCallback((chapter: ChapterData) => {
    setSelectedChapter(chapter);
    setCurrentScreen('chapter-replay');
  }, []);

  const handleReplayBack = useCallback(() => {
    setCurrentScreen('chapter-select');
  }, []);

  const activeStoryChapter = useMemo(() => {
    if (!isStoryActive || !currentStoryChapterId) {
      return null;
    }

    return storyContent.chapters.find((item) => item.id === currentStoryChapterId)
      ?? (shouldUseFallbackContent && FALLBACK_CHAPTER.id === currentStoryChapterId ? FALLBACK_CHAPTER : null);
  }, [currentStoryChapterId, isStoryActive, shouldUseFallbackContent, storyContent.chapters]);

  const handleContinueStory = useCallback(() => {
    if (!activeStoryChapter) {
      setCurrentScreen('chapter-select');
      return;
    }

    setSelectedChapter(activeStoryChapter);
    setCurrentScreen('story');
  }, [activeStoryChapter]);

  const resolveChapterById = useCallback((chapterId: string) => {
    return storyContent.chapters.find((item) => item.id === chapterId)
      ?? (shouldUseFallbackContent && FALLBACK_CHAPTER.id === chapterId ? FALLBACK_CHAPTER : null);
  }, [shouldUseFallbackContent, storyContent.chapters]);

  const handleLoadSaveSlot = useCallback((slotId: string) => {
    const slot = saveSlots.find((entry) => entry.id === slotId);
    if (!slot) {
      return;
    }

    const chapterFromSave = resolveChapterById(slot.chapterId);
    if (!chapterFromSave) {
      return;
    }

    loadSaveSlot(slotId);
    setSelectedChapter(chapterFromSave);
    setCurrentScreen('story');
  }, [loadSaveSlot, resolveChapterById, saveSlots]);

  const handleDeleteSaveSlot = useCallback((slotId: string) => {
    deleteSaveSlot(slotId);
  }, [deleteSaveSlot]);

  // Pick a random reading passage for the challenge
  const readingPassageForChallenge = useMemo(() => {
    if (passagesContent.data.length === 0) return null;
    const idx = Math.floor(Math.random() * passagesContent.data.length);
    return passagesContent.data[idx]!;
  }, [passagesContent.data, challengeSessionId]);

  const readingQuestionsForPassage = useMemo(() => {
    if (!readingPassageForChallenge) return [];
    return readingQContent.data.filter((q) => q.passageId === readingPassageForChallenge.id);
  }, [readingPassageForChallenge, readingQContent.data]);

  // Pick random grammar questions for a session (adaptive difficulty)
  const grammarQuestionsForSession = useMemo(() => {
    if (grammarContent.data.length === 0) return [];
    const recommendation = recommendDifficulty(challengePerformanceSnapshot);
    const filtered = filterByDifficulty(grammarContent.data, recommendation);
    const pool = filtered.length > 0 ? filtered : grammarContent.data;
    const shuffled = shuffle(pool);
    return shuffled.slice(0, 10);
  }, [grammarContent.data, challengePerformanceSnapshot, challengeSessionId]);

  // Build vocab quiz questions from vocabulary entries (adaptive difficulty)
  const vocabQuestionsForSession = useMemo((): readonly VocabQuizQuestion[] => {
    if (vocabularyContent.data.length < 4) return [];
    const recommendation = recommendDifficulty(challengePerformanceSnapshot);
    const filtered = filterByDifficulty(vocabularyContent.data, recommendation);
    const pool = filtered.length >= 4 ? filtered : vocabularyContent.data;
    const entries = shuffle(pool).slice(0, 10);
    return entries.map((entry) => {
      const others = vocabularyContent.data.filter((e) => e.id !== entry.id);
      const shuffledOthers = shuffle(others).slice(0, 3);
      const options = [entry.definitionZh, ...shuffledOthers.map((o) => o.definitionZh)];
      const correctIndex = 0;
      // Shuffle options and track correct index
      const indexed = options.map((opt, i) => ({ opt, isCorrect: i === correctIndex }));
      const finalShuffledOptions = toFourItems(
        shuffle(indexed),
        { opt: entry.definitionZh, isCorrect: false },
      );
      return {
        id: entry.id,
        prompt: entry.word,
        options: [
          finalShuffledOptions[0].opt,
          finalShuffledOptions[1].opt,
          finalShuffledOptions[2].opt,
          finalShuffledOptions[3].opt,
        ],
        correctIndex: findFourItemIndex(finalShuffledOptions, (option) => option.isCorrect),
        difficulty: entry.difficulty,
        mode: 'word-to-def' as const,
      };
    });
  }, [vocabularyContent.data, challengePerformanceSnapshot, challengeSessionId]);

  // Pick random cloze questions for a session (adaptive difficulty)
  const clozeQuestionsForSession = useMemo(() => {
    if (clozeContent.data.length === 0) return [];
    const recommendation = recommendDifficulty(challengePerformanceSnapshot);
    const filtered = filterByDifficulty(clozeContent.data, recommendation);
    const pool = filtered.length > 0 ? filtered : clozeContent.data;
    const shuffled = shuffle(pool);
    return shuffled.slice(0, 10);
  }, [clozeContent.data, challengePerformanceSnapshot, challengeSessionId]);

  // Pick writing prompts for a session
  const writingPromptsForSession = useMemo(() => {
    if (writingContent.data.length === 0) return [];
    const shuffled = shuffle(writingContent.data);
    return shuffled.slice(0, 5);
  }, [writingContent.data, challengeSessionId]);

  // Pick listening questions for a session (adaptive difficulty)
  const listeningQuestionsForSession = useMemo(() => {
    if (listeningContent.data.length === 0) return [];
    const recommendation = recommendDifficulty(challengePerformanceSnapshot);
    const filtered = filterByDifficulty(listeningContent.data, recommendation);
    const pool = filtered.length > 0 ? filtered : listeningContent.data;
    const shuffled = shuffle(pool);
    return shuffled.slice(0, 10);
  }, [listeningContent.data, challengePerformanceSnapshot, challengeSessionId]);

  if (isLoading && currentScreen === 'main-menu') {
    return <LoadingScreen message="Preparing the Academy..." />;
  }

  if (packagedContentFailure) {
    return (
      <ErrorBoundary>
        <ContentErrorState
          title="Desktop Content Error"
          message={`${packagedContentFailure} The packaged desktop build could not load its bundled learning content. Try reinstalling or rebuilding the app package.`}
          onRetry={() => window.location.reload()}
        />
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <div
        className="w-full h-full min-h-0 flex flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--color-academy-bg)' }}
      >
        <AchievementToast />
        <AnimatePresence mode="wait">
          <motion.div
            key={currentScreen + (challengeMode ?? '')}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="flex-1 min-h-0 flex flex-col"
          >
            <Suspense fallback={<LoadingScreen message="Opening the Academy..." />}>
              {currentScreen === 'main-menu' && (
                <MainMenuScreen
                  onNavigate={handleMainMenuNavigate}
                  streakDays={streakDays}
                  dailyQuests={dailyQuests}
                  dueToday={dueToday}
                  isLoading={isLoading}
                  grammarCount={grammarContent.data.length}
                  readingCount={passagesContent.data.length}
                  vocabularyCount={vocabularyContent.data.length}
                  clozeCount={clozeContent.data.length}
                  writingCount={writingContent.data.length}
                  listeningCount={listeningContent.data.length}
                  chapterCount={storyContent.chapters.length}
                />
              )}
              {currentScreen === 'story' && (
                <StoryScreen
                  chapter={selectedChapter ?? chapter}
                  characters={characters}
                  skills={skills}
                  textSpeed={STORY_TEXT_SPEED_MS[textSpeed as SupportedTextSpeed]}
                  autoPlayDialogue={autoPlayDialogue}
                  onChapterEnd={goBack}
                  onBack={goBack}
                  onOpenSettings={() => openSettings('story')}
                />
              )}
              {currentScreen === 'chapter-select' && (
                <ChapterSelectScreen
                  chapters={storyContent.chapters.length > 0 ? storyContent.chapters : shouldUseFallbackContent ? [FALLBACK_CHAPTER] : []}
                  completedChapters={completedChapters}
                  skills={skills}
                  onSelectChapter={handleSelectChapter}
                  activeStoryChapter={activeStoryChapter}
                  saveSlots={saveSlots}
                  onContinueStory={activeStoryChapter ? handleContinueStory : undefined}
                  onReplayChapter={handleReplayChapter}
                  onLoadSave={handleLoadSaveSlot}
                  onDeleteSave={handleDeleteSaveSlot}
                  onBack={goBack}
                />
              )}
              {currentScreen === 'chapter-replay' && selectedChapter && (
                <ChapterReplayScreen
                  chapter={selectedChapter}
                  onBack={handleReplayBack}
                />
              )}
              {currentScreen === 'review' && <ReviewScreen onBack={goBack} onStartChallenge={openChallengeMenu} />}
              {currentScreen === 'profile' && <ProfileScreen onBack={goBack} />}
              {currentScreen === 'challenge' && challengeMode === 'grammar' && grammarQuestionsForSession.length > 0 && (
                <ChallengeScreen
                  type="grammar"
                  questions={grammarQuestionsForSession}
                  onBack={goBack}
                  onContinue={goBack}
                />
              )}
              {currentScreen === 'challenge' && challengeMode === 'reading' && readingPassageForChallenge && readingQuestionsForPassage.length > 0 && (
                <ChallengeScreen
                  type="reading"
                  passage={readingPassageForChallenge}
                  readingQuestions={readingQuestionsForPassage}
                  onBack={goBack}
                  onContinue={goBack}
                />
              )}
              {currentScreen === 'challenge' && challengeMode === 'vocabulary' && vocabQuestionsForSession.length > 0 && (
                <ChallengeScreen
                  type="vocabulary"
                  vocabQuestions={vocabQuestionsForSession}
                  onBack={goBack}
                  onContinue={goBack}
                />
              )}
              {currentScreen === 'challenge' && challengeMode === 'cloze' && clozeQuestionsForSession.length > 0 && (
                <ChallengeScreen
                  type="cloze"
                  clozeQuestions={clozeQuestionsForSession}
                  onBack={goBack}
                  onContinue={goBack}
                />
              )}
              {currentScreen === 'challenge' && challengeMode === 'listening' && listeningQuestionsForSession.length > 0 && (
                <ChallengeScreen
                  type="listening"
                  listeningQuestions={listeningQuestionsForSession}
                  onBack={goBack}
                  onContinue={goBack}
                />
              )}
              {currentScreen === 'challenge' && !challengeMode && (
                <ChallengeSelectScreen
                  onSelectGrammar={() => openChallenge('grammar')}
                  onSelectReading={() => openChallenge('reading')}
                  onSelectVocabulary={() => openChallenge('vocabulary')}
                  onSelectCloze={() => openChallenge('cloze')}
                  onSelectListening={() => openChallenge('listening')}
                  onBack={goBack}
                  grammarAvailable={grammarContent.data.length > 0}
                  readingAvailable={passagesContent.data.length > 0 && readingQContent.data.length > 0}
                  vocabularyAvailable={vocabularyContent.data.length >= 4}
                  clozeAvailable={clozeContent.data.length > 0}
                  listeningAvailable={listeningContent.data.length > 0}
                />
              )}
              {currentScreen === 'writing' && (
                <WritingScreen
                  prompts={writingPromptsForSession}
                  onBack={goBack}
                />
              )}
              {currentScreen === 'settings' && <SettingsScreen onBack={handleSettingsBack} />}
              {currentScreen === 'stats' && <StatsScreen onBack={goBack} />}
            </Suspense>
          </motion.div>
        </AnimatePresence>
      </div>
    </ErrorBoundary>
  );
}
