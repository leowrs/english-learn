/**
 * ReadingChallenge -- reading comprehension component.
 * Split layout with scrollable passage text and sequential question display.
 */

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ReadingPassage, ReadingQuestion } from '../../../data/schemas/readingSchema';
import {
  scoreReadingAnswer,
  type ReadingAnswerResult,
} from '../../../systems/scoring/readingScorer';

export interface ReadingChallengeProps {
  readonly passage: ReadingPassage;
  readonly questions: readonly ReadingQuestion[];
  readonly onComplete: (results: readonly ReadingAnswerResult[]) => void;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

interface QuestionState {
  readonly selectedIndex: number | null;
  readonly answerResult: ReadingAnswerResult | null;
}

export function ReadingChallenge({
  passage,
  questions,
  onComplete,
}: ReadingChallengeProps) {
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [questionState, setQuestionState] = useState<QuestionState>({
    selectedIndex: null,
    answerResult: null,
  });
  const [collectedResults, setCollectedResults] = useState<readonly ReadingAnswerResult[]>([]);

  const currentQuestion: ReadingQuestion | undefined = questions[currentQIndex];
  const isLastQuestion = currentQIndex >= questions.length - 1;

  const handleSelect = useCallback(
    (index: number) => {
      if (questionState.answerResult !== null || !currentQuestion) return;

      const answerResult = scoreReadingAnswer(
        index,
        currentQuestion.correctIndex,
        currentQuestion.questionType,
      );

      setQuestionState({
        selectedIndex: index,
        answerResult,
      });
    },
    [questionState.answerResult, currentQuestion],
  );

  const handleNext = useCallback(() => {
    if (!questionState.answerResult) return;

    const updatedResults = [...collectedResults, questionState.answerResult];

    if (isLastQuestion) {
      onComplete(updatedResults);
      return;
    }

    setCollectedResults(updatedResults);
    setCurrentQIndex((prev) => prev + 1);
    setQuestionState({ selectedIndex: null, answerResult: null });
  }, [questionState.answerResult, collectedResults, isLastQuestion, onComplete]);

  function getOptionStyle(index: number): {
    bg: string;
    border: string;
    text: string;
  } {
    const { answerResult, selectedIndex } = questionState;
    if (answerResult === null || !currentQuestion) {
      return {
        bg: 'var(--color-academy-surface)',
        border: '2px solid var(--color-academy-secondary)',
        text: 'var(--color-academy-text)',
      };
    }
    if (index === currentQuestion.correctIndex) {
      return {
        bg: 'rgba(46, 204, 113, 0.15)',
        border: '2px solid var(--color-academy-success)',
        text: 'var(--color-academy-success)',
      };
    }
    if (index === selectedIndex && !answerResult.isCorrect) {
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

  const paragraphs = passage.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  if (!currentQuestion) {
    return null;
  }

  return (
    <div className="flex flex-col lg:flex-row h-full gap-4 p-4 overflow-hidden">
      {/* Passage panel */}
      <div
        className="lg:w-1/2 flex flex-col rounded-xl overflow-hidden"
        style={{
          backgroundColor: 'var(--color-academy-surface)',
          border: '1px solid var(--color-academy-secondary)',
        }}
      >
        <div
          className="px-5 py-3 flex items-center justify-between"
          style={{
            borderBottom: '1px solid var(--color-academy-secondary)',
          }}
        >
          <h3
            className="font-bold text-base"
            style={{ color: 'var(--color-academy-primary)' }}
          >
            {passage.title}
          </h3>
          <div className="flex items-center gap-3">
            <span
              className="text-xs"
              style={{ color: 'var(--color-academy-muted)' }}
            >
              {passage.wordCount} words
            </span>
            <span
              className="px-2 py-0.5 rounded text-xs"
              style={{
                backgroundColor: 'var(--color-academy-secondary)',
                color: 'var(--color-academy-accent)',
              }}
            >
              {passage.genre}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {paragraphs.map((paragraph, i) => (
            <p
              key={i}
              className="mb-4 text-sm leading-relaxed last:mb-0"
              style={{ color: 'var(--color-academy-text)' }}
            >
              {paragraph}
            </p>
          ))}
        </div>
      </div>

      {/* Questions panel */}
      <div className="lg:w-1/2 flex flex-col gap-4 overflow-y-auto">
        {/* Progress indicator */}
        <div className="flex items-center gap-2">
          {questions.map((_, i) => (
            <div
              key={i}
              className="h-1.5 flex-1 rounded-full transition-colors"
              style={{
                backgroundColor:
                  i < currentQIndex
                    ? 'var(--color-academy-success)'
                    : i === currentQIndex
                      ? 'var(--color-academy-primary)'
                      : 'var(--color-academy-secondary)',
              }}
            />
          ))}
          <span
            className="text-xs ml-1"
            style={{ color: 'var(--color-academy-muted)' }}
          >
            {currentQIndex + 1}/{questions.length}
          </span>
        </div>

        {/* Question type badge */}
        <div className="flex items-center gap-2">
          <span
            className="px-2 py-0.5 rounded text-xs uppercase font-semibold"
            style={{
              backgroundColor: 'var(--color-academy-secondary)',
              color: 'var(--color-academy-accent)',
            }}
          >
            {currentQuestion.questionType}
          </span>
        </div>

        {/* Question stem */}
        <motion.div
          key={currentQuestion.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="p-4 rounded-xl text-base leading-relaxed"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            color: 'var(--color-academy-text)',
            border: '1px solid var(--color-academy-secondary)',
          }}
        >
          {currentQuestion.stem}
        </motion.div>

        {/* Options */}
        <div className="flex flex-col gap-2">
          {currentQuestion.options.map((option, index) => {
            const style = getOptionStyle(index);
            return (
              <motion.button
                key={index}
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2, delay: index * 0.05 }}
                whileHover={
                  questionState.answerResult === null
                    ? { scale: 1.01 }
                    : undefined
                }
                whileTap={
                  questionState.answerResult === null
                    ? { scale: 0.99 }
                    : undefined
                }
                className="flex items-center gap-3 p-3 rounded-xl text-left cursor-pointer disabled:cursor-default"
                style={{
                  backgroundColor: style.bg,
                  border: style.border,
                  color: style.text,
                }}
                disabled={questionState.answerResult !== null}
                onClick={() => handleSelect(index)}
              >
                <span
                  className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs"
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

        {/* Answer feedback */}
        <AnimatePresence>
          {questionState.answerResult !== null && (
            <motion.div
              initial={{ opacity: 0, y: 20, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: 20, height: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              className="rounded-xl p-4 flex flex-col gap-2"
              style={{
                backgroundColor: questionState.answerResult.isCorrect
                  ? 'rgba(46, 204, 113, 0.1)'
                  : 'rgba(231, 76, 60, 0.1)',
                border: questionState.answerResult.isCorrect
                  ? '1px solid var(--color-academy-success)'
                  : '1px solid var(--color-academy-danger)',
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="font-bold"
                  style={{
                    color: questionState.answerResult.isCorrect
                      ? 'var(--color-academy-success)'
                      : 'var(--color-academy-danger)',
                  }}
                >
                  {questionState.answerResult.isCorrect ? 'Correct!' : 'Incorrect'}
                </span>
                <span
                  className="text-sm"
                  style={{ color: 'var(--color-academy-muted)' }}
                >
                  +{questionState.answerResult.score} pts
                </span>
              </div>

              <p
                className="text-sm leading-relaxed"
                style={{ color: 'var(--color-academy-text)' }}
              >
                {currentQuestion.explanationEn}
              </p>
              <p
                className="text-sm leading-relaxed"
                style={{ color: 'var(--color-academy-muted)' }}
              >
                {currentQuestion.explanationZh}
              </p>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="self-end px-5 py-2 rounded-lg font-semibold text-sm cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-academy-primary)',
                  color: 'var(--color-academy-bg)',
                }}
                onClick={handleNext}
              >
                {isLastQuestion ? 'Finish' : 'Next Question'}
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
