/**
 * GrammarQuiz -- single-question grammar quiz component.
 * Shows stem, four options, a live timer, and answer feedback with scoring.
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { GrammarQuestion } from '../../../data/schemas/grammarSchema';
import {
  scoreGrammarAnswer,
  type GrammarAnswerResult,
} from '../../../systems/scoring/grammarScorer';

export interface GrammarQuizProps {
  readonly question: GrammarQuestion;
  readonly onComplete: (result: GrammarAnswerResult) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${seconds}s`;
}

export function GrammarQuiz({ question, onComplete }: GrammarQuizProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [result, setResult] = useState<GrammarAnswerResult | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  const startTimeRef = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Reset state when question changes
  useEffect(() => {
    setSelectedIndex(null);
    setResult(null);
    setElapsedMs(0);
    startTimeRef.current = Date.now();
  }, [question.id]);

  // Timer counting up every 100ms
  useEffect(() => {
    if (result !== null) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = setInterval(() => {
      setElapsedMs(Date.now() - startTimeRef.current);
    }, 100);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [result]);

  const handleSelect = useCallback(
    (index: number) => {
      if (result !== null) return;

      const timeSpent = Date.now() - startTimeRef.current;
      setSelectedIndex(index);
      setElapsedMs(timeSpent);

      const answerResult = scoreGrammarAnswer(
        index,
        question.correctIndex,
        timeSpent,
        question.difficulty,
      );
      setResult(answerResult);
    },
    [result, question],
  );

  const handleContinue = useCallback(() => {
    if (result) {
      onComplete(result);
    }
  }, [result, onComplete]);

  // Keyboard navigation: 1-4 to select, Enter/Space to continue after answering
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (result !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleContinue();
        }
        return;
      }
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= question.options.length) {
        e.preventDefault();
        handleSelect(num - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [result, question.options.length, handleSelect, handleContinue]);

  function getOptionStyle(index: number): {
    bg: string;
    border: string;
    text: string;
  } {
    if (result === null) {
      return {
        bg: 'var(--color-academy-surface)',
        border: '2px solid var(--color-academy-secondary)',
        text: 'var(--color-academy-text)',
      };
    }
    if (index === question.correctIndex) {
      return {
        bg: 'rgba(46, 204, 113, 0.15)',
        border: '2px solid var(--color-academy-success)',
        text: 'var(--color-academy-success)',
      };
    }
    if (index === selectedIndex && !result.isCorrect) {
      return {
        bg: 'rgba(231, 76, 60, 0.15)',
        border: '2px solid var(--color-academy-danger)',
        text: 'var(--color-academy-danger)',
      };
    }
    return {
      bg: 'var(--color-academy-surface)',
      border: '2px solid transparent',
      text: 'var(--color-academy-muted)',
    };
  }

  return (
    <div className="flex flex-col h-full p-6 gap-5">
      {/* Header: category badge + timer */}
      <div className="flex items-center justify-between">
        <span
          className="px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider"
          style={{
            backgroundColor: 'var(--color-academy-secondary)',
            color: 'var(--color-academy-primary)',
          }}
        >
          {question.category}
        </span>
        <span
          className="font-mono text-lg"
          style={{ color: 'var(--color-academy-accent)' }}
        >
          {formatElapsed(elapsedMs)}
        </span>
      </div>

      {/* Difficulty indicator */}
      <div className="flex items-center gap-1">
        {Array.from({ length: 5 }, (_, i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full"
            style={{
              backgroundColor:
                i < question.difficulty
                  ? 'var(--color-academy-primary)'
                  : 'var(--color-academy-secondary)',
            }}
          />
        ))}
        <span
          className="ml-2 text-xs"
          style={{ color: 'var(--color-academy-muted)' }}
        >
          Difficulty {question.difficulty}/5
        </span>
      </div>

      {/* Question stem */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="p-5 rounded-xl text-lg leading-relaxed"
        style={{
          backgroundColor: 'var(--color-academy-surface)',
          color: 'var(--color-academy-text)',
          border: '1px solid var(--color-academy-secondary)',
        }}
      >
        {question.stem}
      </motion.div>

      {/* Options grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
        {question.options.map((option, index) => {
          const style = getOptionStyle(index);
          return (
            <motion.button
              key={index}
              data-testid="quiz-option"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.25, delay: index * 0.06 }}
              whileHover={result === null ? { scale: 1.02 } : undefined}
              whileTap={result === null ? { scale: 0.98 } : undefined}
              className="flex items-center gap-3 p-4 rounded-xl text-left cursor-pointer disabled:cursor-default transition-colors"
              style={{
                backgroundColor: style.bg,
                border: style.border,
                color: style.text,
              }}
              disabled={result !== null}
              onClick={() => handleSelect(index)}
            >
              <span
                className="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm"
                style={{
                  backgroundColor: 'var(--color-academy-secondary)',
                  color: style.text,
                }}
              >
                {OPTION_LABELS[index]}
              </span>
              <span className="text-sm">{option}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Answer feedback panel */}
      <AnimatePresence>
        {result !== null && (
          <motion.div
            initial={{ opacity: 0, y: 30, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: 30, height: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="rounded-xl p-5 flex flex-col gap-3"
            style={{
              backgroundColor: result.isCorrect
                ? 'rgba(46, 204, 113, 0.1)'
                : 'rgba(231, 76, 60, 0.1)',
              border: result.isCorrect
                ? '1px solid var(--color-academy-success)'
                : '1px solid var(--color-academy-danger)',
            }}
          >
            {/* Score row */}
            <div className="flex items-center justify-between">
              <span
                className="text-lg font-bold"
                style={{
                  color: result.isCorrect
                    ? 'var(--color-academy-success)'
                    : 'var(--color-academy-danger)',
                }}
              >
                {result.isCorrect ? 'Correct!' : 'Incorrect'}
              </span>
              <div className="flex items-center gap-3">
                <span
                  className="text-sm"
                  style={{ color: 'var(--color-academy-muted)' }}
                >
                  Score: {result.score}/{result.maxScore}
                </span>
                {result.timeBonus > 0 && (
                  <motion.span
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    className="px-2 py-0.5 rounded text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--color-academy-primary)',
                      color: 'var(--color-academy-bg)',
                    }}
                  >
                    +{result.timeBonus} time bonus
                  </motion.span>
                )}
              </div>
            </div>

            {/* Explanation */}
            <div className="flex flex-col gap-1">
              <p
                className="text-sm leading-relaxed"
                style={{ color: 'var(--color-academy-text)' }}
              >
                {question.explanationEn}
              </p>
              <p
                className="text-sm leading-relaxed"
                style={{ color: 'var(--color-academy-muted)' }}
              >
                {question.explanationZh}
              </p>
            </div>

            {/* Continue button */}
            <motion.button
              data-testid="quiz-continue"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="self-end px-6 py-2 rounded-lg font-semibold text-sm cursor-pointer"
              style={{
                backgroundColor: 'var(--color-academy-primary)',
                color: 'var(--color-academy-bg)',
              }}
              onClick={handleContinue}
            >
              Next
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
