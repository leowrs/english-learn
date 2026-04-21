/**
 * SRS Card Seeder — creates initial SRS cards from vocabulary entries.
 * Pure function, no side effects.
 */

import type { SrsCard } from '../../types/srs';

/** Minimal vocabulary entry shape needed for seeding */
interface SeedableVocabEntry {
  readonly id: string;
  readonly word: string;
  readonly phonetic: string;
  readonly partOfSpeech: string;
  readonly definitionZh: string;
  readonly examples: readonly string[];
  readonly difficulty: number;
}

/**
 * Generate new SRS cards from vocabulary entries that don't already exist.
 * @param vocabulary - Available vocabulary entries
 * @param existingIds - Set of vocabulary IDs that already have SRS cards
 * @param limit - Maximum number of new cards to create
 * @returns Array of new SRS cards with default SM-2 values
 */
export function seedNewCards(
  vocabulary: readonly SeedableVocabEntry[],
  existingIds: ReadonlySet<string>,
  limit: number,
): readonly SrsCard[] {
  const today = new Date().toISOString().split('T')[0]!;

  const newEntries = vocabulary.filter((v) => !existingIds.has(v.id));

  const sorted = [...newEntries].sort((a, b) => a.difficulty - b.difficulty);

  const selected = sorted.slice(0, Math.max(0, limit));

  return selected.map((entry) => ({
    id: `srs-${entry.id}`,
    vocabularyId: entry.id,
    easeFactor: 2.5,
    interval: 0,
    repetitions: 0,
    nextReviewDate: today,
    lastReviewDate: null,
    lastGrade: null,
    isLeech: false,
    leechCount: 0,
    word: entry.word,
    definitionZh: entry.definitionZh,
    phonetic: entry.phonetic,
    partOfSpeech: entry.partOfSpeech,
    examples: entry.examples,
  }));
}
