/**
 * ChallengeSelectScreen — Choose between grammar, reading, vocabulary, and cloze challenges.
 */

import { motion } from 'framer-motion';

export interface ChallengeSelectScreenProps {
  readonly onSelectGrammar: () => void;
  readonly onSelectReading: () => void;
  readonly onSelectVocabulary: () => void;
  readonly onSelectCloze: () => void;
  readonly onSelectListening: () => void;
  readonly onBack: () => void;
  readonly grammarAvailable: boolean;
  readonly readingAvailable: boolean;
  readonly vocabularyAvailable: boolean;
  readonly clozeAvailable: boolean;
  readonly listeningAvailable: boolean;
}

interface ChallengeOption {
  readonly title: string;
  readonly description: string;
  readonly loadingText: string;
  readonly available: boolean;
  readonly onSelect: () => void;
}

export function ChallengeSelectScreen({
  onSelectGrammar,
  onSelectReading,
  onSelectVocabulary,
  onSelectCloze,
  onSelectListening,
  onBack,
  grammarAvailable,
  readingAvailable,
  vocabularyAvailable,
  clozeAvailable,
  listeningAvailable,
}: ChallengeSelectScreenProps) {
  const options: readonly ChallengeOption[] = [
    {
      title: 'Grammar Quiz',
      description: '10 random questions from the question bank',
      loadingText: 'Loading questions...',
      available: grammarAvailable,
      onSelect: onSelectGrammar,
    },
    {
      title: 'Reading Challenge',
      description: 'Read a passage and answer comprehension questions',
      loadingText: 'Loading passages...',
      available: readingAvailable,
      onSelect: onSelectReading,
    },
    {
      title: 'Vocabulary Quiz',
      description: 'Test your word knowledge with multiple choice',
      loadingText: 'Loading vocabulary...',
      available: vocabularyAvailable,
      onSelect: onSelectVocabulary,
    },
    {
      title: 'Fill in the Blank',
      description: 'Complete sentences with the correct word or phrase',
      loadingText: 'Loading exercises...',
      available: clozeAvailable,
      onSelect: onSelectCloze,
    },
    {
      title: 'Listening Comprehension',
      description: 'Listen to sentences and identify correct translations',
      loadingText: 'Loading audio content...',
      available: listeningAvailable,
      onSelect: onSelectListening,
    },
  ];

  return (
    <div className="flex-1 flex flex-col items-center justify-center gap-6 px-4">
      <h2 className="text-2xl font-bold" style={{ color: 'var(--color-academy-primary)' }}>
        Challenge Arena
      </h2>
      <p className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
        Choose your challenge type
      </p>

      <div className="flex flex-col gap-3 w-full max-w-sm">
        {options.map((opt) => (
          <motion.button
            key={opt.title}
            className="px-6 py-4 rounded-lg text-left cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            style={{
              backgroundColor: 'var(--color-academy-surface)',
              borderLeft: '3px solid var(--color-academy-primary)',
            }}
            whileHover={opt.available ? { scale: 1.02 } : undefined}
            onClick={opt.onSelect}
            disabled={!opt.available}
          >
            <div className="font-semibold" style={{ color: 'var(--color-academy-text)' }}>
              {opt.title}
            </div>
            <div className="text-sm" style={{ color: 'var(--color-academy-muted)' }}>
              {opt.available ? opt.description : opt.loadingText}
            </div>
          </motion.button>
        ))}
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
