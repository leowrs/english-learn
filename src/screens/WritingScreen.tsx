/**
 * WritingScreen — writing exercise session screen.
 * Cycles through writing prompts with scoring and summary.
 */

import { useState, useCallback, useMemo, useEffect } from 'react';
import { motion } from 'framer-motion';
import { WritingExercise } from '../components/mini-games/writing/WritingExercise';
import { playSfx } from '../systems/audio/audioManager';
import { SFX_KEYS } from '../systems/audio/audioKeys';
import {
  scoreWritingSession,
  type WritingAnswerResult,
} from '../systems/scoring/writingScorer';
import type { WritingPrompt } from '../data/schemas/writingSchema';
import { usePlayerStore, type LearningHistoryEntry } from '../stores/playerStore';
import type { PerformanceRecord } from '../systems/adaptive/difficultyEngine';

export interface WritingScreenProps {
  readonly prompts: readonly WritingPrompt[];
  readonly onBack: () => void;
}

type Phase = 'playing' | 'summary';

export function WritingScreen({ prompts, onBack }: WritingScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [results, setResults] = useState<readonly WritingAnswerResult[]>([]);
  const [phase, setPhase] = useState<Phase>('playing');
  const addXp = usePlayerStore((s) => s.addXp);
  const addSkillXp = usePlayerStore((s) => s.addSkillXp);
  const recordPerformance = usePlayerStore((s) => s.recordPerformance);
  const recordLearning = usePlayerStore((s) => s.recordLearning);

  // Escape key to go back
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onBack();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onBack]);

  const handleComplete = useCallback(
    (result: WritingAnswerResult) => {
      const currentPrompt = prompts[currentIndex];
      if (!currentPrompt) {
        return;
      }

      const updatedResults = [...results, result];
      setResults(updatedResults);

      const isCorrect = result.score > 0;
      const performanceRecord: PerformanceRecord = {
        isCorrect,
        difficulty: currentPrompt.difficulty,
        timestamp: Date.now(),
        tags: [...currentPrompt.tags],
      };
      recordPerformance(performanceRecord);

      const today = new Date().toISOString().split('T')[0]!;
      const learningEntry: LearningHistoryEntry = {
        date: today,
        type: 'writing',
        correct: isCorrect,
        tags: [...currentPrompt.tags],
        difficulty: currentPrompt.difficulty,
        score: result.score,
      };
      recordLearning(learningEntry);

      if (result.score > 0) {
        addXp(result.score);
        addSkillXp('expression', Math.max(1, Math.ceil(result.score / 2)));
      }

      if (result.score > 0) {
        playSfx(SFX_KEYS.CORRECT);
      } else {
        playSfx(SFX_KEYS.INCORRECT);
      }

      if (currentIndex >= prompts.length - 1) {
        playSfx(SFX_KEYS.CHALLENGE_COMPLETE);
        setPhase('summary');
      } else {
        setCurrentIndex((prev) => prev + 1);
      }
    },
    [addSkillXp, addXp, currentIndex, prompts, recordLearning, recordPerformance, results],
  );

  const session = useMemo(
    () => scoreWritingSession(results),
    [results],
  );

  if (prompts.length === 0) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center gap-4"
        style={{ backgroundColor: 'var(--color-academy-bg)', color: 'var(--color-academy-text)' }}
      >
        <p className="text-lg opacity-70">No writing prompts available.</p>
        <button
          className="px-4 py-2 rounded cursor-pointer"
          style={{ backgroundColor: 'var(--color-academy-primary)', color: '#fff' }}
          onClick={onBack}
        >
          Back to Menu
        </button>
      </div>
    );
  }

  if (phase === 'playing' && prompts.length > 0) {
    const currentPrompt = prompts[currentIndex];
    if (!currentPrompt) return null;

    return (
      <div
        className="w-full h-full flex flex-col"
        style={{ backgroundColor: 'var(--color-academy-bg)' }}
      >
        {/* Top bar */}
        <div
          className="flex items-center gap-3 px-6 py-3"
          style={{ borderBottom: '1px solid var(--color-academy-secondary)' }}
        >
          <button
            className="text-sm cursor-pointer px-3 py-1 rounded"
            style={{ backgroundColor: 'var(--color-academy-secondary)', color: 'var(--color-academy-text)' }}
            onClick={onBack}
          >
            Back
          </button>
          <span className="text-sm font-semibold" style={{ color: 'var(--color-academy-primary)' }}>
            Writing Workshop
          </span>
          <div className="flex-1 flex gap-1">
            {prompts.map((_, i) => (
              <div
                key={i}
                className="h-1 flex-1 rounded-full"
                style={{
                  backgroundColor:
                    i < currentIndex
                      ? 'var(--color-academy-success)'
                      : i === currentIndex
                        ? 'var(--color-academy-primary)'
                        : 'var(--color-academy-secondary)',
                }}
              />
            ))}
          </div>
          <span className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
            {currentIndex + 1}/{prompts.length}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">
          <WritingExercise
            key={currentPrompt.id}
            prompt={currentPrompt}
            onComplete={handleComplete}
          />
        </div>
      </div>
    );
  }

  // Summary phase
  const percentage = session.maxTotalScore > 0
    ? Math.round((session.totalScore / session.maxTotalScore) * 100)
    : 0;

  return (
    <div
      className="w-full h-full flex flex-col overflow-y-auto"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <div className="flex-1 flex flex-col items-center px-6 py-8">
        <motion.div
          className="text-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2 className="text-2xl font-bold mb-2" style={{ color: 'var(--color-academy-primary)' }}>
            Writing Workshop Complete
          </h2>
        </motion.div>

        <motion.div
          className="w-28 h-28 rounded-full flex items-center justify-center mb-6"
          style={{
            border: `4px solid ${percentage >= 60 ? 'var(--color-academy-success)' : 'var(--color-academy-warning, #f59e0b)'}`,
          }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.2 }}
        >
          <div className="text-center">
            <div className="text-3xl font-bold" style={{ color: 'var(--color-academy-text)' }}>
              {percentage}%
            </div>
            <div className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
              {session.totalScore}/{session.maxTotalScore}
            </div>
          </div>
        </motion.div>

        <motion.div
          className="flex gap-6 mb-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          <div className="text-center">
            <div className="text-lg font-bold" style={{ color: 'var(--color-academy-primary)' }}>
              {session.total}
            </div>
            <div className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
              Exercises
            </div>
          </div>
          <div className="text-center">
            <div className="text-lg font-bold" style={{ color: 'var(--color-academy-success)' }}>
              +{session.totalScore}
            </div>
            <div className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
              XP
            </div>
          </div>
        </motion.div>

        <motion.button
          className="px-8 py-3 rounded-lg font-semibold cursor-pointer"
          style={{ backgroundColor: 'var(--color-academy-primary)', color: '#1a1a2e' }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          whileHover={{ scale: 1.05 }}
          onClick={onBack}
        >
          Back to Menu
        </motion.button>
      </div>
    </div>
  );
}
