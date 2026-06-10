/**
 * ListeningQuiz — single-question listening comprehension component.
 * Plays a sentence via SpeechSynthesis, shows Chinese translation options.
 * Player must identify the correct translation after hearing the sentence.
 */

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { speak, isSupported } from '../../../systems/audio/speechService';
import {
  scoreListeningAnswer,
  type ListeningAnswerResult,
} from '../../../systems/scoring/listeningScorer';
import type { ListeningQuestion } from '../../../data/schemas/listeningSchema';
import { shuffle } from '../../../utils/shuffle';
import { findFourItemIndex, toFourItems, type FourItems } from '../../../utils/optionTuple';

export interface ListeningQuizProps {
  readonly question: ListeningQuestion;
  readonly onComplete: (result: ListeningAnswerResult) => void;
}

function shuffleOptions(
  correctTranslation: string,
  distractors: readonly string[],
): FourItems<{ readonly text: string; readonly isCorrect: boolean }> {
  const options = [
    { text: correctTranslation, isCorrect: true },
    ...distractors.map((d) => ({ text: d, isCorrect: false })),
  ];
  return toFourItems(
    shuffle(options),
    { text: correctTranslation, isCorrect: false },
  );
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export function ListeningQuiz({ question, onComplete }: ListeningQuizProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [result, setResult] = useState<ListeningAnswerResult | null>(null);
  const [replaysUsed, setReplaysUsed] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const correctIndexRef = useRef(0);
  const questionSignature = `${question.id}:${question.sentence}:${question.translation}:${question.distractors.join('|')}`;
  const options: FourItems<{ readonly text: string; readonly isCorrect: boolean }> = useMemo(
    () => shuffleOptions(question.translation, question.distractors),
    [questionSignature],
  );

  // Reset and shuffle when question changes
  useEffect(() => {
    setSelectedIndex(null);
    setResult(null);
    setReplaysUsed(0);
    setIsPlaying(false);
    correctIndexRef.current = findFourItemIndex(options, (option) => option.isCorrect);

    // Auto-play on new question
    if (isSupported()) {
      setIsPlaying(true);
      speak(question.sentence, 'en-US', 0.85)
        .then(() => setIsPlaying(false))
        .catch(() => setIsPlaying(false));
    }
  }, [questionSignature, question.sentence, options]);

  const handleReplay = useCallback(() => {
    if (isPlaying || result !== null) return;
    setIsPlaying(true);
    setReplaysUsed((prev) => prev + 1);
    speak(question.sentence, 'en-US', 0.85)
      .then(() => setIsPlaying(false))
      .catch(() => setIsPlaying(false));
  }, [isPlaying, result, question.sentence]);

  const handleSelect = useCallback(
    (index: number) => {
      if (result !== null) return;
      setSelectedIndex(index);

      const answerResult = scoreListeningAnswer(
        index,
        correctIndexRef.current,
        replaysUsed,
        question.difficulty,
      );
      setResult(answerResult);
    },
    [result, replaysUsed, question.difficulty],
  );

  const handleContinue = useCallback(() => {
    if (result) onComplete(result);
  }, [result, onComplete]);

  // Keyboard: 1-4 select, R replay, Enter/Space continue
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (result !== null) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleContinue();
        }
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        handleReplay();
        return;
      }
      const num = parseInt(e.key, 10);
      if (num >= 1 && num <= options.length) {
        e.preventDefault();
        handleSelect(num - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [result, options.length, handleSelect, handleContinue, handleReplay]);

  function getOptionStyle(index: number): string {
    if (result === null) {
      return 'bg-stone-800/60 border-2 border-amber-900/30 text-amber-50 hover:border-amber-600/60 cursor-pointer';
    }
    const isCorrectOption = index === correctIndexRef.current;
    const isSelected = index === selectedIndex;
    if (isCorrectOption) {
      return 'bg-emerald-900/40 border-2 border-emerald-500 text-emerald-200';
    }
    if (isSelected && !isCorrectOption) {
      return 'bg-red-900/40 border-2 border-red-500 text-red-200';
    }
    return 'bg-stone-800/30 border-2 border-stone-700/30 text-stone-500';
  }

  return (
    <div className="flex flex-col gap-5 p-6 max-w-2xl mx-auto">
      {/* Audio controls */}
      <div className="flex flex-col items-center gap-3">
        <div className="text-sm text-amber-400/70 tracking-wider uppercase">
          Listen and choose the correct translation
        </div>

        <button
          onClick={handleReplay}
          disabled={isPlaying || result !== null}
          className={`
            flex items-center gap-2 px-6 py-3 rounded-xl
            font-medium text-lg transition-all
            ${isPlaying
              ? 'bg-amber-700/40 text-amber-300 animate-pulse cursor-wait'
              : result !== null
                ? 'bg-stone-800/40 text-stone-500 cursor-not-allowed'
                : 'bg-amber-900/40 text-amber-200 hover:bg-amber-800/50 cursor-pointer'
            }
          `}
        >
          <span className="text-2xl">{isPlaying ? '🔊' : '🔈'}</span>
          <span>{isPlaying ? 'Playing...' : 'Replay (R)'}</span>
          {replaysUsed > 0 && (
            <span className="text-xs text-amber-400/50 ml-1">
              × {replaysUsed}
            </span>
          )}
        </button>

        {!isSupported() && (
          <div className="text-red-400 text-sm">
            Speech synthesis is not supported in this browser.
          </div>
        )}
      </div>

      {/* Options */}
      <div className="flex flex-col gap-3">
        {options.map((option, index) => (
          <motion.button
            key={`${question.id}-${index}`}
            data-testid="quiz-option"
            onClick={() => handleSelect(index)}
            disabled={result !== null}
            className={`
              flex items-start gap-3 p-4 rounded-xl text-left transition-colors
              ${getOptionStyle(index)}
            `}
            whileHover={result === null ? { scale: 1.01 } : undefined}
            whileTap={result === null ? { scale: 0.99 } : undefined}
          >
            <span className="font-bold text-amber-500/80 min-w-[1.5rem]">
              {OPTION_LABELS[index]}
            </span>
            <span className="flex-1">{option.text}</span>
          </motion.button>
        ))}
      </div>

      {/* Feedback */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`
              p-4 rounded-xl text-center
              ${result.isCorrect
                ? 'bg-emerald-900/30 border border-emerald-700/50 text-emerald-200'
                : 'bg-red-900/30 border border-red-700/50 text-red-200'
              }
            `}
          >
            <div className="font-medium text-lg mb-1">
              {result.isCorrect ? 'Correct!' : 'Incorrect'}
            </div>
            <div className="text-sm opacity-70 mb-2">
              Score: {result.score} / {result.maxScore}
              {result.replaysUsed > 1 && ` (${result.replaysUsed - 1} extra replays)`}
            </div>
            {!result.isCorrect && (
              <div className="text-sm opacity-80 mb-2 italic">
                &ldquo;{question.sentence}&rdquo;
              </div>
            )}
            <button
              data-testid="quiz-continue"
              onClick={handleContinue}
              className="mt-2 px-6 py-2 rounded-lg bg-amber-800/50 text-amber-200 hover:bg-amber-700/50 transition-colors"
            >
              Continue (Enter)
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
