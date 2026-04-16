/**
 * WritingExercise — sentence rewrite / composition exercise component.
 * Shows a prompt, provides text input, and compares with reference answer.
 */

import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  scoreWritingAnswer,
  type WritingAnswerResult,
} from '../../../systems/scoring/writingScorer';
import type { WritingPrompt } from '../../../data/schemas/writingSchema';

export interface WritingExerciseProps {
  readonly prompt: WritingPrompt;
  readonly onComplete: (result: WritingAnswerResult) => void;
}

export function WritingExercise({ prompt, onComplete }: WritingExerciseProps) {
  const [userAnswer, setUserAnswer] = useState('');
  const [result, setResult] = useState<WritingAnswerResult | null>(null);
  const [showHints, setShowHints] = useState(false);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setUserAnswer('');
    setResult(null);
    setShowHints(false);
    textAreaRef.current?.focus();
  }, [prompt.id]);

  const handleSubmit = useCallback(() => {
    if (userAnswer.trim().length === 0) return;

    const answerResult = scoreWritingAnswer(userAnswer, prompt.keywords);
    setResult(answerResult);
  }, [userAnswer, prompt.keywords]);

  const handleContinue = useCallback(() => {
    if (result) {
      onComplete(result);
    }
  }, [result, onComplete]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && e.ctrlKey && !result) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [result, handleSubmit],
  );

  const typeLabel = prompt.type === 'rewrite' ? 'Sentence Rewrite' : 'Composition';

  return (
    <div className="flex flex-col items-center px-6 py-8 max-w-2xl mx-auto w-full">
      {/* Header */}
      <div className="w-full flex justify-between items-center mb-6">
        <div className="flex items-center gap-2">
          <span className="text-xs px-2 py-1 rounded"
                style={{ backgroundColor: 'var(--color-academy-secondary)', color: 'var(--color-academy-muted)' }}>
            {typeLabel}
          </span>
          <span className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
            {'★'.repeat(prompt.difficulty)}{'☆'.repeat(5 - prompt.difficulty)}
          </span>
        </div>
      </div>

      {/* Prompt */}
      <motion.div
        className="w-full mb-6 p-6 rounded-xl"
        style={{ backgroundColor: 'var(--color-academy-surface)' }}
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <p className="text-lg leading-relaxed" style={{ color: 'var(--color-academy-text)' }}>
          {prompt.prompt}
        </p>
      </motion.div>

      {/* Hints toggle */}
      {prompt.hints.length > 0 && !result && (
        <div className="w-full mb-4">
          <button
            className="text-sm underline cursor-pointer"
            style={{ color: 'var(--color-academy-primary)' }}
            onClick={() => setShowHints((prev) => !prev)}
          >
            {showHints ? 'Hide hints' : 'Show hints'}
          </button>
          <AnimatePresence>
            {showHints && (
              <motion.ul
                className="mt-2 pl-4 list-disc"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                {prompt.hints.map((hint, i) => (
                  <li key={i} className="text-sm mb-1" style={{ color: 'var(--color-academy-muted)' }}>
                    {hint}
                  </li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Text input */}
      {!result && (
        <div className="w-full mb-4">
          <textarea
            ref={textAreaRef}
            className="w-full p-4 rounded-lg text-sm resize-none"
            style={{
              backgroundColor: 'var(--color-academy-surface)',
              color: 'var(--color-academy-text)',
              border: '2px solid var(--color-academy-secondary)',
              minHeight: '100px',
            }}
            placeholder="Type your answer here..."
            value={userAnswer}
            onChange={(e) => setUserAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <p className="text-xs mt-1" style={{ color: 'var(--color-academy-muted)' }}>
            Press Ctrl+Enter to submit
          </p>
        </div>
      )}

      {/* Submit button */}
      {!result && (
        <motion.button
          className="px-6 py-3 rounded-lg font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--color-academy-primary)',
            color: '#1a1a2e',
          }}
          whileHover={userAnswer.trim().length > 0 ? { scale: 1.05 } : undefined}
          onClick={handleSubmit}
          disabled={userAnswer.trim().length === 0}
        >
          Submit Answer
        </motion.button>
      )}

      {/* Result feedback */}
      <AnimatePresence>
        {result && (
          <motion.div
            className="w-full space-y-4"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {/* Score */}
            <div
              className="p-4 rounded-lg"
              style={{
                backgroundColor: result.score > 0
                  ? 'rgba(16, 185, 129, 0.1)'
                  : 'rgba(239, 68, 68, 0.1)',
              }}
            >
              <div className="flex items-center gap-2 mb-2">
                <span
                  className="text-lg font-bold"
                  style={{
                    color: result.score > 0
                      ? 'var(--color-academy-success)'
                      : 'var(--color-academy-error, #ef4444)',
                  }}
                >
                  Score: {result.score}/{result.maxScore}
                </span>
              </div>
              <p className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
                Keywords matched: {result.matchedKeywords.length}/{result.totalKeywords}
                {result.meetsLengthRequirement ? ' | Length requirement met' : ' | Answer too short'}
              </p>
            </div>

            {/* Your answer */}
            <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--color-academy-surface)' }}>
              <h4 className="text-sm font-semibold mb-2" style={{ color: 'var(--color-academy-muted)' }}>
                Your Answer:
              </h4>
              <p className="text-sm" style={{ color: 'var(--color-academy-text)' }}>
                {userAnswer}
              </p>
            </div>

            {/* Reference answer */}
            <div className="p-4 rounded-lg" style={{ backgroundColor: 'var(--color-academy-surface)' }}>
              <h4 className="text-sm font-semibold mb-2" style={{ color: 'var(--color-academy-primary)' }}>
                Reference Answer:
              </h4>
              <p className="text-sm" style={{ color: 'var(--color-academy-text)' }}>
                {prompt.referenceAnswer}
              </p>
            </div>

            {/* Continue button */}
            <div className="flex justify-center">
              <motion.button
                className="px-6 py-3 rounded-lg font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--color-academy-primary)',
                  color: '#1a1a2e',
                }}
                whileHover={{ scale: 1.05 }}
                onClick={handleContinue}
              >
                Continue
              </motion.button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
