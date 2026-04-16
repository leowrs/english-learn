/**
 * ClozeQuiz — fill-in-the-blank quiz component.
 * Displays a sentence with blanks, provides 4-choice options.
 * Keyboard shortcuts: 1-4 to select, Enter/Space to continue.
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  scoreClozeAnswer,
  type ClozeAnswerResult,
} from '../../../systems/scoring/clozeScorer';
import type { ClozeQuestion } from '../../../data/schemas/clozeSchema';

export interface ClozeQuizProps {
  readonly question: ClozeQuestion;
  readonly onComplete: (result: ClozeAnswerResult) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

function formatElapsed(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${seconds}s`;
}

/**
 * Build options array: correct answer + 3 distractors, shuffled.
 * Returns [options, correctIndex].
 */
function buildOptions(
  answer: string,
  distractors: readonly string[],
): { options: readonly [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const all = [answer, ...distractors];
  // Fisher-Yates shuffle
  const shuffled = [...all];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
  }
  const correctIndex = shuffled.indexOf(answer) as 0 | 1 | 2 | 3;
  return {
    options: shuffled as unknown as readonly [string, string, string, string],
    correctIndex,
  };
}

/** Render sentence with blank highlighted */
function renderSentence(sentence: string, showAnswer: string | null): string {
  if (showAnswer) {
    return sentence.replace('{{blank}}', `[ ${showAnswer} ]`);
  }
  return sentence.replace('{{blank}}', '______');
}

export function ClozeQuiz({ question, onComplete }: ClozeQuizProps) {
  const blank = question.blanks[0];

  const [shuffledData] = useState(() => {
    if (!blank) return { options: ['', '', '', ''] as unknown as readonly [string, string, string, string], correctIndex: 0 as 0 | 1 | 2 | 3 };
    return buildOptions(blank.answer, blank.distractors);
  });
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [result, setResult] = useState<ClozeAnswerResult | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  const startTimeRef = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (result !== null) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    startTimeRef.current = Date.now();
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

      const answerResult = scoreClozeAnswer(
        index,
        shuffledData.correctIndex,
        timeSpent,
        question.difficulty,
      );
      setResult(answerResult);
    },
    [selectedIndex, shuffledData.correctIndex, question.difficulty],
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

  if (!blank) return null;

  const selectedOption = selectedIndex !== null ? shuffledData.options[selectedIndex] : null;
  const displaySentence = renderSentence(
    question.sentence,
    result ? blank.answer : selectedOption ?? null,
  );

  return (
    <div className="flex flex-col items-center px-6 py-8 max-w-2xl mx-auto w-full">
      {/* Header */}
      <div className="w-full flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-1 rounded"
                style={{ backgroundColor: 'var(--color-academy-secondary)', color: 'var(--color-academy-muted)' }}>
            Fill in the blank
          </span>
          <span className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
            {'★'.repeat(question.difficulty)}{'☆'.repeat(5 - question.difficulty)}
          </span>
        </div>
        <span className="text-sm font-mono" style={{ color: 'var(--color-academy-muted)' }}>
          {formatElapsed(elapsedMs)}
        </span>
      </div>

      {/* Sentence with blank */}
      <motion.div
        className="w-full text-center mb-8 p-6 rounded-xl"
        style={{ backgroundColor: 'var(--color-academy-surface)' }}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <p className="text-lg leading-relaxed" style={{ color: 'var(--color-academy-text)' }}>
          {displaySentence}
        </p>
      </motion.div>

      {/* Options */}
      <div className="flex flex-col gap-3 w-full mb-6">
        {shuffledData.options.map((option, i) => {
          const isSelected = selectedIndex === i;
          const isCorrect = i === shuffledData.correctIndex;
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

      {/* Result feedback + explanation */}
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
              </span>
            </div>
            <p className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
              {question.explanation}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Continue */}
      {result && (
        <motion.button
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
