/**
 * ClozeQuiz — fill-in-the-blank quiz component (supports multi-blank).
 * Displays a sentence with one or more blanks, provides 4-choice options per blank.
 * Keyboard shortcuts: 1-4 to select, Tab to switch blank (multi), Enter/Space to continue.
 */

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  scoreClozeAnswer,
  scoreMultiBlankCloze,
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
 */
function buildOptions(
  answer: string,
  distractors: readonly string[],
): { options: readonly [string, string, string, string]; correctIndex: 0 | 1 | 2 | 3 } {
  const all = [answer, ...distractors];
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

interface BlankShuffledData {
  readonly options: readonly [string, string, string, string];
  readonly correctIndex: 0 | 1 | 2 | 3;
}

/** Render sentence with blanks: filled answers, current blank highlighted, or underscores. */
function renderMultiSentence(
  sentence: string,
  blanks: readonly { answer: string }[],
  filledAnswers: readonly (string | null)[],
  currentBlankIndex: number,
  showCorrect: boolean,
): string {
  let result = sentence;
  // Replace blanks from last to first to preserve indices
  for (let i = blanks.length - 1; i >= 0; i--) {
    const replacement = showCorrect
      ? `[ ${blanks[i]!.answer} ]`
      : filledAnswers[i]
        ? `[ ${filledAnswers[i]} ]`
        : i === currentBlankIndex
          ? '[ _?_ ]'
          : '______';
    result = result.replace('{{blank}}', replacement);
  }
  return result;
}

export function ClozeQuiz({ question, onComplete }: ClozeQuizProps) {
  const isMultiBlank = question.blanks.length > 1;
  const totalBlanks = question.blanks.length;

  // Build shuffled options for each blank
  const allShuffledData = useMemo<readonly BlankShuffledData[]>(() => {
    return question.blanks.map((blank) => {
      if (!blank) return { options: ['', '', '', ''] as unknown as readonly [string, string, string, string], correctIndex: 0 as 0 | 1 | 2 | 3 };
      return buildOptions(blank.answer, blank.distractors);
    });
  }, [question.blanks]);

  const [currentBlankIndex, setCurrentBlankIndex] = useState(0);
  const [selectedPerBlank, setSelectedPerBlank] = useState<readonly (number | null)[]>(
    () => Array(totalBlanks).fill(null),
  );
  const [finalResult, setFinalResult] = useState<ClozeAnswerResult | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);

  const startTimeRef = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const currentSelected = selectedPerBlank[currentBlankIndex] ?? null;
  const currentShuffled = allShuffledData[currentBlankIndex];

  useEffect(() => {
    if (finalResult !== null) {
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
  }, [finalResult]);

  const handleSelect = useCallback(
    (index: number) => {
      if (finalResult !== null) return;
      if (selectedPerBlank[currentBlankIndex] !== null) return;

      const updated = selectedPerBlank.map((val, i) => (i === currentBlankIndex ? index : val));
      setSelectedPerBlank(updated);

      if (!isMultiBlank) {
        // Single blank: score immediately
        const timeSpent = Date.now() - startTimeRef.current;
        const result = scoreClozeAnswer(
          index,
          allShuffledData[0]!.correctIndex,
          timeSpent,
          question.difficulty,
        );
        setFinalResult(result);
      } else {
        // Multi blank: auto-advance to next unfilled blank
        const nextUnfilled = updated.findIndex((val, i) => val === null && i > currentBlankIndex);
        if (nextUnfilled !== -1) {
          setCurrentBlankIndex(nextUnfilled);
        } else {
          // Check if all blanks are filled
          const allFilled = updated.every((v) => v !== null);
          if (allFilled) {
            const timeSpent = Date.now() - startTimeRef.current;
            const result = scoreMultiBlankCloze(
              updated as number[],
              allShuffledData.map((d) => d.correctIndex),
              timeSpent,
              question.difficulty,
            );
            setFinalResult(result);
          }
        }
      }
    },
    [finalResult, selectedPerBlank, currentBlankIndex, isMultiBlank, allShuffledData, question.difficulty],
  );

  const handleContinue = useCallback(() => {
    if (finalResult) {
      onComplete(finalResult);
    }
  }, [finalResult, onComplete]);

  const handleTabSwitch = useCallback(() => {
    if (finalResult !== null || !isMultiBlank) return;
    setCurrentBlankIndex((prev) => (prev + 1) % totalBlanks);
  }, [finalResult, isMultiBlank, totalBlanks]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (finalResult === null && currentSelected === null) {
        const num = parseInt(e.key, 10);
        if (num >= 1 && num <= 4) {
          e.preventDefault();
          handleSelect(num - 1);
          return;
        }
      }
      if (e.key === 'Tab' && isMultiBlank && finalResult === null) {
        e.preventDefault();
        handleTabSwitch();
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && finalResult !== null) {
        e.preventDefault();
        handleContinue();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [finalResult, currentSelected, handleSelect, handleContinue, handleTabSwitch, isMultiBlank]);

  if (!currentShuffled) return null;

  const filledAnswers = selectedPerBlank.map((sel, i) =>
    sel !== null ? allShuffledData[i]!.options[sel] ?? null : null,
  );
  const displaySentence = renderMultiSentence(
    question.sentence,
    question.blanks,
    filledAnswers,
    currentBlankIndex,
    finalResult !== null,
  );

  return (
    <div className="flex flex-col items-center px-6 py-8 max-w-2xl mx-auto w-full">
      {/* Header */}
      <div className="w-full flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-1 rounded"
                style={{ backgroundColor: 'var(--color-academy-secondary)', color: 'var(--color-academy-muted)' }}>
            {isMultiBlank ? `Fill blanks (${currentBlankIndex + 1}/${totalBlanks})` : 'Fill in the blank'}
          </span>
          <span className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
            {'★'.repeat(question.difficulty)}{'☆'.repeat(5 - question.difficulty)}
          </span>
        </div>
        <span className="text-sm font-mono" style={{ color: 'var(--color-academy-muted)' }}>
          {formatElapsed(elapsedMs)}
        </span>
      </div>

      {/* Multi-blank tab indicators */}
      {isMultiBlank && (
        <div className="w-full flex gap-2 mb-4">
          {question.blanks.map((_, i) => (
            <button
              key={i}
              className="flex-1 h-2 rounded-full cursor-pointer"
              style={{
                backgroundColor: selectedPerBlank[i] !== null
                  ? 'var(--color-academy-success)'
                  : i === currentBlankIndex
                    ? 'var(--color-academy-primary)'
                    : 'var(--color-academy-secondary)',
              }}
              onClick={() => {
                if (finalResult === null) setCurrentBlankIndex(i);
              }}
            />
          ))}
        </div>
      )}

      {/* Sentence with blank(s) */}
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

      {/* Options for current blank */}
      <div className="flex flex-col gap-3 w-full mb-6">
        {currentShuffled.options.map((option, i) => {
          const isSelected = currentSelected === i;
          const isCorrect = i === currentShuffled.correctIndex;
          const showResult = finalResult !== null;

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
          } else if (isSelected) {
            bgColor = 'rgba(226, 179, 64, 0.15)';
            borderColor = 'var(--color-academy-primary)';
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
              whileHover={currentSelected === null && finalResult === null ? { scale: 1.02 } : undefined}
              onClick={() => handleSelect(i)}
              disabled={currentSelected !== null || finalResult !== null}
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

      {/* Tab hint for multi-blank */}
      {isMultiBlank && finalResult === null && (
        <p className="text-xs mb-4" style={{ color: 'var(--color-academy-muted)' }}>
          Press [Tab] to switch between blanks
        </p>
      )}

      {/* Result feedback + explanation */}
      <AnimatePresence>
        {finalResult && (
          <motion.div
            className="w-full p-4 rounded-lg mb-4"
            style={{
              backgroundColor: finalResult.isCorrect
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
                  color: finalResult.isCorrect
                    ? 'var(--color-academy-success)'
                    : 'var(--color-academy-error, #ef4444)',
                }}
              >
                {finalResult.isCorrect ? 'Correct!' : 'Incorrect'}
              </span>
              <span className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
                +{finalResult.score} pts
              </span>
            </div>
            <p className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
              {question.explanation}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Continue */}
      {finalResult && (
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
