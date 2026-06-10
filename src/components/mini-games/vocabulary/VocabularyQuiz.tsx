/**
 * VocabularyQuiz — single-question vocabulary quiz component.
 * Supports word-to-definition and definition-to-word modes.
 * Keyboard shortcuts: 1-4 to select, Enter/Space to continue.
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  scoreVocabAnswer,
  type VocabAnswerResult,
} from '../../../systems/scoring/vocabScorer';

export interface VocabQuizQuestion {
  readonly id: string;
  readonly prompt: string;
  readonly options: readonly [string, string, string, string];
  readonly correctIndex: 0 | 1 | 2 | 3;
  readonly difficulty: number;
  readonly mode: 'word-to-def' | 'def-to-word';
}

export interface VocabularyQuizProps {
  readonly question: VocabQuizQuestion;
  readonly onComplete: (result: VocabAnswerResult) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${seconds}s`;
}

export function VocabularyQuiz({ question, onComplete }: VocabularyQuizProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [result, setResult] = useState<VocabAnswerResult | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  const startTimeRef = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setSelectedIndex(null);
    setResult(null);
    setElapsedMs(0);
    startTimeRef.current = Date.now();
  }, [question.id]);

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
      if (selectedIndex !== null) return;

      const timeSpent = Date.now() - startTimeRef.current;
      setSelectedIndex(index);

      const answerResult = scoreVocabAnswer(
        index,
        question.correctIndex,
        timeSpent,
        question.difficulty,
      );
      setResult(answerResult);
    },
    [selectedIndex, question.correctIndex, question.difficulty],
  );

  const handleContinue = useCallback(() => {
    if (result) {
      onComplete(result);
    }
  }, [result, onComplete]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (selectedIndex === null) {
        const num = parseInt(e.key, 10);
        if (num >= 1 && num <= 4) {
          e.preventDefault();
          handleSelect(num - 1);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleContinue();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex, handleSelect, handleContinue]);

  const modeLabel = question.mode === 'word-to-def'
    ? 'Choose the correct definition'
    : 'Choose the correct word';

  return (
    <div className="flex flex-col items-center px-6 py-8 max-w-2xl mx-auto w-full">
      {/* Header: timer + difficulty */}
      <div className="w-full flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-1 rounded"
                style={{ backgroundColor: 'var(--color-academy-secondary)', color: 'var(--color-academy-muted)' }}>
            {modeLabel}
          </span>
          <span className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
            {'★'.repeat(question.difficulty)}{'☆'.repeat(5 - question.difficulty)}
          </span>
        </div>
        <span className="text-sm font-mono" style={{ color: 'var(--color-academy-muted)' }}>
          {formatElapsed(elapsedMs)}
        </span>
      </div>

      {/* Prompt */}
      <motion.div
        className="w-full text-center mb-8 p-6 rounded-xl"
        style={{ backgroundColor: 'var(--color-academy-surface)' }}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <p className="text-xl font-semibold" style={{ color: 'var(--color-academy-text)' }}>
          {question.prompt}
        </p>
      </motion.div>

      {/* Options */}
      <div className="flex flex-col gap-3 w-full mb-6">
        {question.options.map((option, i) => {
          const isSelected = selectedIndex === i;
          const isCorrect = i === question.correctIndex;
          const showResult = selectedIndex !== null;

          let bgColor = 'var(--color-academy-surface)';
          let borderColor = 'transparent';

          if (showResult) {
            if (isCorrect) {
              bgColor = 'rgba(16, 185, 129, 0.15)';
              borderColor = 'var(--color-academy-success)';
            } else if (isSelected && !isCorrect) {
              bgColor = 'rgba(239, 68, 68, 0.15)';
              borderColor = 'var(--color-academy-error, #ef4444)';
            }
          }

          return (
            <motion.button
              key={i}
              data-testid="quiz-option"
              className="flex items-center gap-3 px-4 py-3 rounded-lg text-left cursor-pointer"
              style={{
                backgroundColor: bgColor,
                border: `2px solid ${borderColor}`,
                opacity: showResult && !isSelected && !isCorrect ? 0.5 : 1,
              }}
              whileHover={selectedIndex === null ? { scale: 1.02 } : undefined}
              onClick={() => handleSelect(i)}
              disabled={selectedIndex !== null}
            >
              <span
                className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                style={{
                  backgroundColor: 'var(--color-academy-secondary)',
                  color: 'var(--color-academy-primary)',
                }}
              >
                {OPTION_LABELS[i]}
              </span>
              <span className="text-sm" style={{ color: 'var(--color-academy-text)' }}>
                {option}
              </span>
              <span className="ml-auto text-xs opacity-50" style={{ color: 'var(--color-academy-muted)' }}>
                [{i + 1}]
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Result feedback */}
      <AnimatePresence>
        {result && (
          <motion.div
            className="w-full p-4 rounded-lg mb-4"
            style={{
              backgroundColor: result.isCorrect
                ? 'rgba(16, 185, 129, 0.1)'
                : 'rgba(239, 68, 68, 0.1)',
            }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            <div className="flex items-center gap-2 mb-2">
              <span
                className="text-lg font-bold"
                style={{
                  color: result.isCorrect
                    ? 'var(--color-academy-success)'
                    : 'var(--color-academy-error, #ef4444)',
                }}
              >
                {result.isCorrect ? 'Correct!' : 'Incorrect'}
              </span>
              <span className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
                +{result.score} pts
                {result.timeBonus > 0 && ` (time bonus: +${result.timeBonus})`}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Continue button */}
      {result && (
        <motion.button
          data-testid="quiz-continue"
          className="px-6 py-3 rounded-lg font-semibold cursor-pointer"
          style={{
            backgroundColor: 'var(--color-academy-primary)',
            color: '#1a1a2e',
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          whileHover={{ scale: 1.05 }}
          onClick={handleContinue}
        >
          Continue [Enter]
        </motion.button>
      )}
    </div>
  );
}
