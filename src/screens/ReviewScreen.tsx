/**
 * ReviewScreen — SRS flashcard review session.
 *
 * Displays due cards one-by-one using FlashCard, records grades via SM-2,
 * shows session progress and a summary at the end.
 * Auto-seeds cards from vocabulary if queue is empty.
 */

import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FlashCard } from '../components/common/FlashCard';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useSrsStore } from '../stores/srsStore';
import { usePlayerStore } from '../stores/playerStore';
import { useSettingsStore } from '../stores/settingsStore';
import { useQuestStore } from '../stores/questStore';
import { calculateSm2 } from '../systems/srs/sm2';
import { seedNewCards } from '../systems/srs/cardSeeder';
import { playSfx } from '../systems/audio/audioManager';
import { SFX_KEYS } from '../systems/audio/audioKeys';
import { useVocabulary } from '../hooks/useContent';
import type { ReviewGrade } from '../types/srs';
import { getDueCards, sortReviewQueue } from '../systems/srs/reviewQueue';

interface SessionSummary {
  readonly totalCards: number;
  readonly correctCount: number;
  readonly incorrectCount: number;
  readonly xpEarned: number;
  readonly averageResponseMs: number;
}

function gradeToXp(grade: ReviewGrade): number {
  if (grade >= 4) return 15;
  if (grade === 3) return 10;
  return 0;
}

function buildSummary(
  results: ReadonlyArray<{
    readonly grade: ReviewGrade;
    readonly responseTimeMs: number;
  }>,
): SessionSummary {
  const totalCards = results.length;
  const correctCount = results.filter((r) => r.grade >= 3).length;
  const incorrectCount = totalCards - correctCount;
  const xpEarned = results.reduce((sum, r) => sum + gradeToXp(r.grade as ReviewGrade), 0);
  const averageResponseMs =
    totalCards > 0
      ? Math.round(results.reduce((sum, r) => sum + r.responseTimeMs, 0) / totalCards)
      : 0;

  return { totalCards, correctCount, incorrectCount, xpEarned, averageResponseMs };
}

export interface ReviewScreenProps {
  readonly onBack?: () => void;
  readonly onStartChallenge?: () => void;
}

export function ReviewScreen({ onBack, onStartChallenge }: ReviewScreenProps) {
  const {
    cards,
    activeCardIds,
    currentIndex,
    sessionResults,
    isReviewActive,
    recordResult,
    advanceCard,
    endReview,
    updateCard,
    addCards,
    startReview,
  } = useSrsStore();

  const addXp = usePlayerStore((s) => s.addXp);
  const addSkillXp = usePlayerStore((s) => s.addSkillXp);
  const recordLearning = usePlayerStore((s) => s.recordLearning);
  const progressQuestByType = useQuestStore((s) => s.progressQuestByType);
  const dailyNewWordLimit = useSettingsStore((s) => s.dailyNewWordLimit);
  const vocabContent = useVocabulary();

  const [cardStartTime, setCardStartTime] = useState(() => Date.now());
  const [showSummary, setShowSummary] = useState(false);

  // Escape key to go back
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && onBack) {
        onBack();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onBack]);

  const today = useMemo(() => new Date().toISOString().split('T')[0]!, []);

  const dueCards = useMemo(
    () => sortReviewQueue(getDueCards(cards, today)),
    [cards, today],
  );

  const cardMap = useMemo(
    () => new Map(cards.map((card) => [card.id, card])),
    [cards],
  );

  const activeCards = useMemo(
    () => activeCardIds
      .map((id) => cardMap.get(id))
      .filter((card): card is NonNullable<typeof card> => card !== undefined),
    [activeCardIds, cardMap],
  );

  // Auto-seed SRS cards from vocabulary only when nothing is currently due.
  useEffect(() => {
    if (!isReviewActive && cards.length === 0 && dueCards.length === 0 && vocabContent.data.length > 0) {
      const existingIds = new Set(cards.map((card) => card.vocabularyId));
      const newCards = seedNewCards(vocabContent.data, existingIds, dailyNewWordLimit);
      if (newCards.length > 0) {
        addCards(newCards);
        startReview(newCards);
      }
    }
  }, [cards, dueCards.length, vocabContent.data, isReviewActive, dailyNewWordLimit, addCards, startReview]);

  // Resume a session from due cards when entering the screen without an active session.
  useEffect(() => {
    if (!isReviewActive && dueCards.length > 0) {
      startReview(dueCards);
    }
  }, [dueCards, isReviewActive, startReview]);

  const currentCard = useMemo(
    () => (currentIndex < activeCards.length ? activeCards[currentIndex] : undefined),
    [activeCards, currentIndex],
  );

  const handleRate = useCallback(
    (grade: number) => {
      if (!currentCard) return;

      const responseTimeMs = Date.now() - cardStartTime;
      const reviewGrade = grade as ReviewGrade;

      // Play audio feedback
      playSfx(reviewGrade >= 3 ? SFX_KEYS.CORRECT : SFX_KEYS.INCORRECT);

      // Calculate SM-2 result and persist scheduling updates
      const sm2Result = calculateSm2(
        {
          easeFactor: currentCard.easeFactor,
          interval: currentCard.interval,
          repetitions: currentCard.repetitions,
        },
        reviewGrade,
        today,
      );

      updateCard(currentCard.id, {
        easeFactor: sm2Result.easeFactor,
        interval: sm2Result.interval,
        repetitions: sm2Result.repetitions,
        nextReviewDate: sm2Result.nextReviewDate,
        lastReviewDate: today,
        lastGrade: reviewGrade,
      });

      // Record result in store
      recordResult({
        cardId: currentCard.id,
        grade: reviewGrade,
        reviewedAt: new Date().toISOString(),
        responseTimeMs,
      });

      // Award XP for correct responses
      const xp = gradeToXp(reviewGrade);
      if (xp > 0) {
        addXp(xp);
        addSkillXp('lexicon', Math.ceil(xp / 2));
      }

      recordLearning({
        date: today,
        type: 'review',
        correct: reviewGrade >= 3,
        tags: [],
        difficulty: 1,
        score: xp,
      });

      const questReward = progressQuestByType('review', 1);
      if (questReward > 0) {
        addXp(questReward);
      }

      // Advance to next card or finish
      if (currentIndex + 1 < activeCards.length) {
        advanceCard();
        setCardStartTime(Date.now());
      } else {
        setShowSummary(true);
        endReview();
      }
    },
    [
      currentCard,
      cardStartTime,
      today,
      updateCard,
      recordResult,
      addXp,
      addSkillXp,
      recordLearning,
      progressQuestByType,
      currentIndex,
      activeCards.length,
      advanceCard,
      endReview,
    ],
  );

  const summary = useMemo(
    () => (showSummary ? buildSummary(sessionResults) : null),
    [showSummary, sessionResults],
  );

  const handleBack = useCallback(() => {
    setShowSummary(false);
    onBack?.();
  }, [onBack]);

  // --- Empty state: no cards to review ---
  if (!isReviewActive && !showSummary) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 px-4">
        <div
          className="text-5xl mb-2"
          style={{ color: 'var(--color-academy-primary)' }}
        >
          {'\u2728'}
        </div>
        <h2
          className="text-2xl font-bold"
          style={{ color: 'var(--color-academy-text)' }}
        >
          Morning Meditation
        </h2>
        <p
          className="text-center max-w-md"
          style={{ color: 'var(--color-academy-muted)' }}
        >
          All caught up! No cards due for review right now. Keep exploring challenges to add new vocabulary to your review queue.
        </p>
        <p
          className="text-center text-xs max-w-sm"
          style={{ color: 'var(--color-academy-muted)' }}
        >
          Start in the Challenge Arena, learn new words, then return here to lock them in with spaced repetition.
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          {onStartChallenge && (
            <button
              className="px-6 py-2 rounded-lg font-medium cursor-pointer transition-transform hover:scale-105"
              style={{
                backgroundColor: 'var(--color-academy-primary)',
                color: '#1a1a2e',
              }}
              onClick={onStartChallenge}
            >
              Start a Challenge
            </button>
          )}
          {onBack && (
            <button
              className="px-6 py-2 rounded-lg font-medium cursor-pointer transition-transform hover:scale-105"
              style={{
                backgroundColor: 'var(--color-academy-surface)',
                color: 'var(--color-academy-text)',
              }}
              onClick={onBack}
            >
              Back to Menu
            </button>
          )}
        </div>
      </div>
    );
  }

  // --- Summary screen ---
  if (showSummary && summary) {
    const accuracy =
      summary.totalCards > 0
        ? Math.round((summary.correctCount / summary.totalCards) * 100)
        : 0;

    return (
      <motion.div
        className="flex flex-col items-center justify-center min-h-[60vh] gap-6 px-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h2
          className="text-2xl font-bold"
          style={{ color: 'var(--color-academy-text)' }}
        >
          Review Complete
        </h2>

        <div
          className="w-full max-w-sm rounded-xl p-6"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            border: '1px solid rgba(226, 179, 64, 0.2)',
          }}
        >
          <div className="flex flex-col gap-3">
            <SummaryRow label="Cards Reviewed" value={String(summary.totalCards)} />
            <SummaryRow
              label="Correct"
              value={String(summary.correctCount)}
              color="#27ae60"
            />
            <SummaryRow
              label="Incorrect"
              value={String(summary.incorrectCount)}
              color="#e74c3c"
            />
            <SummaryRow label="Accuracy" value={`${accuracy}%`} />
            <SummaryRow
              label="XP Earned"
              value={`+${summary.xpEarned}`}
              color="var(--color-academy-primary)"
            />
            <SummaryRow
              label="Avg. Time"
              value={`${(summary.averageResponseMs / 1000).toFixed(1)}s`}
            />
          </div>
        </div>

        <button
          className="px-6 py-2 rounded-lg font-medium cursor-pointer transition-transform hover:scale-105"
          style={{
            backgroundColor: 'var(--color-academy-primary)',
            color: '#1a1a2e',
          }}
          onClick={handleBack}
        >
          Back to Menu
        </button>
      </motion.div>
    );
  }

  // --- Active review ---
  return (
    <div className="w-full h-full flex flex-col items-center gap-6 px-4 py-8 overflow-y-auto">
      <div className="w-full max-w-lg">
        {onBack && (
          <button
            className="mb-4 text-sm cursor-pointer px-3 py-1 rounded"
            style={{
              backgroundColor: 'var(--color-academy-secondary)',
              color: 'var(--color-academy-text)',
            }}
            onClick={handleBack}
          >
            Back to Menu
          </button>
        )}
        <div className="flex justify-between items-center mb-2">
          <span
            className="text-sm font-medium"
            style={{ color: 'var(--color-academy-muted)' }}
          >
            Card {currentIndex + 1} of {activeCards.length}
          </span>
          <span
            className="text-sm"
            style={{ color: 'var(--color-academy-muted)' }}
          >
            {sessionResults.filter((r) => r.grade >= 3).length} correct
          </span>
        </div>
        <ProgressBar
          current={currentIndex}
          max={activeCards.length}
          color="var(--color-academy-primary)"
          height={6}
        />
      </div>

      <AnimatePresence mode="wait">
        {currentCard && (
          <motion.div
            key={currentCard.id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.2 }}
            className="w-full flex justify-center"
          >
            <FlashCard
              front={currentCard.word ?? currentCard.vocabularyId}
              back={currentCard.definitionZh ?? currentCard.vocabularyId}
              phonetic={currentCard.phonetic}
              partOfSpeech={currentCard.partOfSpeech}
              examples={currentCard.examples}
              onRate={handleRate}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SummaryRow({
  label,
  value,
  color,
}: {
  readonly label: string;
  readonly value: string;
  readonly color?: string;
}) {
  return (
    <div className="flex justify-between items-center">
      <span
        className="text-sm"
        style={{ color: 'var(--color-academy-muted)' }}
      >
        {label}
      </span>
      <span
        className="text-sm font-semibold"
        style={{ color: color ?? 'var(--color-academy-text)' }}
      >
        {value}
      </span>
    </div>
  );
}
