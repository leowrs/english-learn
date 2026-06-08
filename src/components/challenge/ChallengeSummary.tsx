/**
 * ChallengeSummary — result display after completing a challenge session.
 * Shows score circle, session stats, per-question breakdown, and continue button.
 */

import { useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { formatTime } from '../../utils/formatTime';

interface QuestionRecord {
  readonly questionIndex: number;
  readonly isCorrect: boolean;
  readonly score: number;
  readonly maxScore: number;
}

interface SessionStats {
  readonly correct: number;
  readonly total: number;
}

export interface ChallengeSummaryProps {
  readonly title: string;
  readonly totalScore: number;
  readonly maxPossibleScore: number;
  readonly totalTimeMs: number;
  readonly session: SessionStats | null;
  readonly records: readonly QuestionRecord[];
  readonly onContinue: () => void;
}

export function ChallengeSummary({
  title,
  totalScore,
  maxPossibleScore,
  totalTimeMs,
  session,
  records,
  onContinue,
}: ChallengeSummaryProps) {
  const percentage = maxPossibleScore > 0
    ? Math.round((totalScore / maxPossibleScore) * 100)
    : 0;
  const hasContinuedRef = useRef(false);
  const continueOnce = useCallback(() => {
    if (hasContinuedRef.current) return;
    hasContinuedRef.current = true;
    onContinue();
  }, [onContinue]);

  // Escape key to continue/go back from summary
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        continueOnce();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [continueOnce]);

  return (
    <div
      className="w-full h-full flex flex-col overflow-y-auto"
      style={{ backgroundColor: 'var(--color-academy-bg)' }}
    >
      <div className="flex-1 flex flex-col items-center px-6 py-8">
        {/* Header */}
        <motion.div
          className="text-center mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2
            className="text-2xl font-bold mb-2"
            style={{ color: 'var(--color-academy-primary)' }}
          >
            {title} Complete
          </h2>
          <p className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
            Time: {formatTime(totalTimeMs)}
          </p>
        </motion.div>

        {/* Score circle */}
        <motion.div
          className="w-28 h-28 rounded-full flex items-center justify-center mb-6"
          style={{
            border: `4px solid ${
              percentage >= 80
                ? 'var(--color-academy-success)'
                : percentage >= 60
                  ? 'var(--color-academy-warning, #f59e0b)'
                  : 'var(--color-academy-error, #ef4444)'
            }`,
          }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.2 }}
        >
          <div className="text-center">
            <div
              className="text-3xl font-bold"
              style={{ color: 'var(--color-academy-text)' }}
            >
              {percentage}%
            </div>
            <div
              className="text-xs"
              style={{ color: 'var(--color-academy-muted)' }}
            >
              {totalScore}/{maxPossibleScore}
            </div>
          </div>
        </motion.div>

        {/* Session stats */}
        {session && (
          <motion.div
            className="flex gap-6 mb-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            <div className="text-center">
              <div
                className="text-lg font-bold"
                style={{ color: 'var(--color-academy-success)' }}
              >
                {session.correct}
              </div>
              <div
                className="text-xs"
                style={{ color: 'var(--color-academy-muted)' }}
              >
                Correct
              </div>
            </div>
            <div className="text-center">
              <div
                className="text-lg font-bold"
                style={{ color: 'var(--color-academy-error, #ef4444)' }}
              >
                {session.total - session.correct}
              </div>
              <div
                className="text-xs"
                style={{ color: 'var(--color-academy-muted)' }}
              >
                Wrong
              </div>
            </div>
            <div className="text-center">
              <div
                className="text-lg font-bold"
                style={{ color: 'var(--color-academy-primary)' }}
              >
                +{totalScore}
              </div>
              <div
                className="text-xs"
                style={{ color: 'var(--color-academy-muted)' }}
              >
                XP
              </div>
            </div>
          </motion.div>
        )}

        {/* Per-question breakdown */}
        <div className="w-full max-w-md mb-8">
          <h3
            className="text-sm font-semibold mb-3"
            style={{ color: 'var(--color-academy-muted)' }}
          >
            Question Breakdown
          </h3>
          <div className="flex flex-col gap-2">
            {records.map((record, i) => (
              <motion.div
                key={record.questionIndex}
                className="flex items-center gap-3 px-4 py-2 rounded-lg"
                style={{ backgroundColor: 'var(--color-academy-surface)' }}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.4 + i * 0.05 }}
              >
                <div
                  className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                  style={{
                    backgroundColor: record.isCorrect
                      ? 'var(--color-academy-success)'
                      : 'var(--color-academy-error, #ef4444)',
                    color: '#fff',
                  }}
                >
                  {record.isCorrect ? '\u2713' : '\u2717'}
                </div>
                <span
                  className="flex-1 text-sm"
                  style={{ color: 'var(--color-academy-text)' }}
                >
                  Question {i + 1}
                </span>
                <span
                  className="text-sm font-semibold"
                  style={{ color: 'var(--color-academy-muted)' }}
                >
                  {record.score}/{record.maxScore}
                </span>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Continue button */}
        <motion.button
          className="px-8 py-3 rounded-lg font-semibold cursor-pointer"
          style={{
            backgroundColor: 'var(--color-academy-primary)',
            color: '#1a1a2e',
          }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          whileHover={{ scale: 1.05 }}
          onClick={continueOnce}
        >
          Continue
        </motion.button>
      </div>
    </div>
  );
}
