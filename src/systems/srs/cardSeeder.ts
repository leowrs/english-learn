/**
 * SRS Card Seeder — creates initial SRS cards from vocabulary entries.
 * Pure function, no side effects.
 */

import type { SrsCard, SrsCardSourceContext, SrsSeedEntry } from '../../types/srs';

interface CreateSrsCardOptions {
  readonly today?: string;
  readonly sourceContext?: SrsCardSourceContext;
}

function getToday(): string {
  return new Date().toISOString().split('T')[0]!;
}

function normalizeDifficultyForSort(difficulty: number): number {
  return Number.isFinite(difficulty) && difficulty > 0 ? difficulty : Number.POSITIVE_INFINITY;
}

function buildCard(
  entry: SrsSeedEntry,
  today: string,
  sourceContext?: SrsCardSourceContext,
): SrsCard {
  const sentence = entry.examples[0];
  const resolvedSourceContext = sourceContext
    ? {
        ...sourceContext,
        ...(sentence ? { sentence } : {}),
      }
    : undefined;

  return {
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
    ...(resolvedSourceContext ? { sourceContext: resolvedSourceContext } : {}),
  };
}

/**
 * Generate new SRS cards from vocabulary entries that don't already exist.
 * @param vocabulary - Available vocabulary entries
 * @param existingIds - Set of vocabulary IDs that already have SRS cards
 * @param limit - Maximum number of new cards to create
 * @returns Array of new SRS cards with default SM-2 values
 */
export function seedNewCards(
  vocabulary: readonly SrsSeedEntry[],
  existingIds: ReadonlySet<string>,
  limit: number,
): readonly SrsCard[] {
  const today = getToday();

  const newEntries = vocabulary.filter((v) => !existingIds.has(v.id));

  const sorted = [...newEntries].sort(
    (a, b) => normalizeDifficultyForSort(a.difficulty) - normalizeDifficultyForSort(b.difficulty),
  );

  const selected = sorted.slice(0, Math.max(0, limit));

  return selected.map((entry) => buildCard(entry, today));
}

/**
 * Create SRS cards from a known set of vocabulary entries.
 * Preserves input order because callers use it for words the learner just saw.
 */
export function createSrsCardsFromVocabulary(
  entries: readonly SrsSeedEntry[],
  existingVocabularyIds: ReadonlySet<string>,
  options: CreateSrsCardOptions = {},
): readonly SrsCard[] {
  const today = options.today ?? getToday();
  const seen = new Set<string>();
  const cards: SrsCard[] = [];

  for (const entry of entries) {
    if (seen.has(entry.id) || existingVocabularyIds.has(entry.id)) {
      continue;
    }
    seen.add(entry.id);
    cards.push(buildCard(entry, today, options.sourceContext));
  }

  return cards;
}
