/**
 * ChallengeSelectScreen — Choose between grammar and reading challenges.
 */

import { motion } from 'framer-motion';

export interface ChallengeSelectScreenProps {
  readonly onSelectGrammar: () => void;
  readonly onSelectReading: () => void;
  readonly onBack: () => void;
  readonly grammarAvailable: boolean;
  readonly readingAvailable: boolean;
}

export function ChallengeSelectScreen({
  onSelectGrammar,
  onSelectReading,
  onBack,
  grammarAvailable,
  readingAvailable,
}: ChallengeSelectScreenProps) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4">
      <h2 className="text-2xl font-bold" style={{ color: 'var(--color-academy-primary)' }}>
        Challenge Arena
      </h2>
      <p className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
        Choose your challenge type
      </p>

      <div className="flex flex-col gap-3 w-full max-w-sm">
        <motion.button
          className="px-6 py-4 rounded-lg text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            borderLeft: '3px solid var(--color-academy-primary)',
          }}
          whileHover={grammarAvailable ? { scale: 1.02 } : undefined}
          onClick={onSelectGrammar}
          disabled={!grammarAvailable}
        >
          <div className="font-semibold" style={{ color: 'var(--color-academy-text)' }}>
            Grammar Quiz
          </div>
          <div className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
            {grammarAvailable ? '10 random questions from the question bank' : 'Loading questions...'}
          </div>
        </motion.button>

        <motion.button
          className="px-6 py-4 rounded-lg text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            borderLeft: '3px solid var(--color-academy-primary)',
          }}
          whileHover={readingAvailable ? { scale: 1.02 } : undefined}
          onClick={onSelectReading}
          disabled={!readingAvailable}
        >
          <div className="font-semibold" style={{ color: 'var(--color-academy-text)' }}>
            Reading Challenge
          </div>
          <div className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
            {readingAvailable ? 'Read a passage and answer comprehension questions' : 'Loading passages...'}
          </div>
        </motion.button>
      </div>

      <button
        className="mt-4 px-6 py-2 rounded-lg cursor-pointer"
        style={{ backgroundColor: 'var(--color-academy-secondary)', color: 'var(--color-academy-text)' }}
        onClick={onBack}
      >
        Back to Menu
      </button>
    </div>
  );
}
