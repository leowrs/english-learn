import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { StoryScreen } from './screens/StoryScreen';
import { ReviewScreen } from './screens/ReviewScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { ChallengeScreen } from './screens/ChallengeScreen';
import { MainMenuScreen } from './screens/MainMenuScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ChallengeSelectScreen } from './screens/ChallengeSelectScreen';
import { ChapterSelectScreen } from './screens/ChapterSelectScreen';
import { WritingScreen } from './screens/WritingScreen';
import { StatsScreen } from './screens/StatsScreen';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import type { VocabQuizQuestion } from './components/mini-games/vocabulary/VocabularyQuiz';
import type { ChapterData, Character } from './types/story';
import { shuffle } from './utils/shuffle';
import { useQuestStore } from './stores/questStore';
import { usePlayerStore } from './stores/playerStore';
import { useStoryStore } from './stores/storyStore';
import { useSrsStore } from './stores/srsStore';
import { generateDailyQuests } from './systems/quest/dailyQuestGen';
import { checkStreak } from './systems/quest/streakManager';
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

type Screen = 'main-menu' | 'story' | 'challenge' | 'review' | 'profile' | 'settings' | 'chapter-select' | 'writing' | 'stats';
type ChallengeMode = 'grammar' | 'reading' | 'vocabulary' | 'cloze' | 'listening' | null;

export function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('main-menu');
  const [challengeMode, setChallengeMode] = useState<ChallengeMode>(null);
  const [selectedChapter, setSelectedChapter] = useState<ChapterData | null>(null);

  const { dailyQuests, setQuests, streakDays, todayCheckedIn, lastCheckInDate, checkIn, setStreak } = useQuestStore();
  const playerLevel = usePlayerStore((s) => s.profile.level);
  const skills = usePlayerStore((s) => s.skills);
  const completedChapters = useStoryStore((s) => s.completedChapters);
  const dueToday = useSrsStore((s) => s.stats.dueToday);
  const recentPerformance = usePlayerStore((s) => s.recentPerformance);
  const learningHistory = usePlayerStore((s) => s.learningHistory);
  const unlockAchievement = useAchievementStore((s) => s.unlockAchievement);
  const unlockedIds = useAchievementStore((s) => s.unlockedIds);
  const addXp = usePlayerStore((s) => s.addXp);

  // Initialize audio system
  useAudio();

  // Load content
  const storyContent = useStoryContent();
  const grammarContent = useGrammarQuestions();
  const passagesContent = useReadingPassages();
  const readingQContent = useReadingQuestions();
  const vocabularyContent = useVocabulary();
  const clozeContent = useClozeQuestions();
  const writingContent = useWritingPrompts();
  const listeningContent = useListeningQuestions();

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

  const goBack = useCallback(() => {
    setCurrentScreen('main-menu');
    setChallengeMode(null);
    setSelectedChapter(null);
  }, []);

  const openChallenge = useCallback((mode: ChallengeMode) => {
    setChallengeMode(mode);
    setCurrentScreen('challenge');
  }, []);

  const handleSelectChapter = useCallback((chapter: ChapterData) => {
    setSelectedChapter(chapter);
    setCurrentScreen('story');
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

  // Pick random grammar questions for a session (adaptive difficulty)
  const grammarQuestionsForSession = useMemo(() => {
    if (grammarContent.data.length === 0) return [];
    const recommendation = recommendDifficulty(recentPerformance);
    const filtered = filterByDifficulty(grammarContent.data, recommendation);
    const pool = filtered.length > 0 ? filtered : grammarContent.data;
    const shuffled = shuffle(pool);
    return shuffled.slice(0, 10);
  }, [grammarContent.data, recentPerformance]);

  // Build vocab quiz questions from vocabulary entries (adaptive difficulty)
  const vocabQuestionsForSession = useMemo((): readonly VocabQuizQuestion[] => {
    if (vocabularyContent.data.length < 4) return [];
    const recommendation = recommendDifficulty(recentPerformance);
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
      const shuffledOptions = shuffle(indexed);
      const newCorrectIndex = shuffledOptions.findIndex((o) => o.isCorrect);
      const finalOptions = shuffledOptions.map((o) => o.opt);
      return {
        id: entry.id,
        prompt: entry.word,
        options: finalOptions as unknown as readonly [string, string, string, string],
        correctIndex: newCorrectIndex as 0 | 1 | 2 | 3,
        difficulty: entry.difficulty,
        mode: 'word-to-def' as const,
      };
    });
  }, [vocabularyContent.data, recentPerformance]);

  // Pick random cloze questions for a session (adaptive difficulty)
  const clozeQuestionsForSession = useMemo(() => {
    if (clozeContent.data.length === 0) return [];
    const recommendation = recommendDifficulty(recentPerformance);
    const filtered = filterByDifficulty(clozeContent.data, recommendation);
    const pool = filtered.length > 0 ? filtered : clozeContent.data;
    const shuffled = shuffle(pool);
    return shuffled.slice(0, 10);
  }, [clozeContent.data, recentPerformance]);

  // Pick writing prompts for a session
  const writingPromptsForSession = useMemo(() => {
    if (writingContent.data.length === 0) return [];
    const shuffled = shuffle(writingContent.data);
    return shuffled.slice(0, 5);
  }, [writingContent.data]);

  // Pick listening questions for a session (adaptive difficulty)
  const listeningQuestionsForSession = useMemo(() => {
    if (listeningContent.data.length === 0) return [];
    const recommendation = recommendDifficulty(recentPerformance);
    const filtered = filterByDifficulty(listeningContent.data, recommendation);
    const pool = filtered.length > 0 ? filtered : listeningContent.data;
    const shuffled = shuffle(pool);
    return shuffled.slice(0, 10);
  }, [listeningContent.data, recentPerformance]);

  const isLoading = storyContent.loading || grammarContent.loading || passagesContent.loading || readingQContent.loading || vocabularyContent.loading || clozeContent.loading || writingContent.loading || listeningContent.loading;

  if (isLoading && currentScreen === 'main-menu') {
    return <LoadingScreen message="Preparing the Academy..." />;
  }

  return (
    <ErrorBoundary>
      <div
        className="w-full min-h-screen flex flex-col"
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
                onChapterEnd={goBack}
                onBack={goBack}
              />
            )}
            {currentScreen === 'chapter-select' && (
              <ChapterSelectScreen
                chapters={storyContent.chapters.length > 0 ? storyContent.chapters : [FALLBACK_CHAPTER]}
                completedChapters={completedChapters}
                skills={skills}
                onSelectChapter={handleSelectChapter}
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
            {currentScreen === 'challenge' && challengeMode === 'vocabulary' && vocabQuestionsForSession.length > 0 && (
              <ChallengeScreen
                type="vocabulary"
                vocabQuestions={vocabQuestionsForSession}
                onContinue={goBack}
              />
            )}
            {currentScreen === 'challenge' && challengeMode === 'cloze' && clozeQuestionsForSession.length > 0 && (
              <ChallengeScreen
                type="cloze"
                clozeQuestions={clozeQuestionsForSession}
                onContinue={goBack}
              />
            )}
            {currentScreen === 'challenge' && challengeMode === 'listening' && listeningQuestionsForSession.length > 0 && (
              <ChallengeScreen
                type="listening"
                listeningQuestions={listeningQuestionsForSession}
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
            {currentScreen === 'settings' && <SettingsScreen onBack={goBack} />}
            {currentScreen === 'stats' && <StatsScreen onBack={goBack} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </ErrorBoundary>
  );
}
