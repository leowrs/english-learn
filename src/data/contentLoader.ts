/**
 * Content loader: loads and validates JSON content files from content/ directory.
 * Works in both browser (via fetch) and test (via direct import) environments.
 */

import { z } from 'zod';
import {
  vocabularyEntrySchema,
  type VocabularyEntry,
} from './schemas/vocabularySchema';
import {
  grammarQuestionSchema,
  type GrammarQuestion,
} from './schemas/grammarSchema';
import {
  readingPassageSchema,
  readingQuestionSchema,
  type ReadingPassage,
  type ReadingQuestion,
} from './schemas/readingSchema';

export type { VocabularyEntry, GrammarQuestion, ReadingPassage, ReadingQuestion };

export interface ContentValidationError {
  readonly file: string;
  readonly errors: readonly string[];
}

// ---- Loader functions ----

/**
 * Parse and validate a JSON array against a Zod schema.
 * Returns validated items and any validation errors.
 */
function validateArray<T>(
  data: unknown,
  schema: z.ZodType<T>,
  fileName: string,
): { items: readonly T[]; errors: readonly ContentValidationError[] } {
  if (!Array.isArray(data)) {
    return {
      items: [],
      errors: [{ file: fileName, errors: ['Expected an array'] }],
    };
  }

  const items: T[] = [];
  const errors: ContentValidationError[] = [];

  for (let i = 0; i < data.length; i++) {
    const result = schema.safeParse(data[i]);
    if (result.success) {
      items.push(result.data);
    } else {
      const messages = result.error.issues.map(
        (issue) => `[${i}].${issue.path.join('.')}: ${issue.message}`,
      );
      errors.push({ file: fileName, errors: messages });
    }
  }

  return { items, errors };
}

/**
 * Load and validate vocabulary entries from a JSON string.
 */
export function loadVocabulary(
  jsonString: string,
  fileName = 'vocabulary.json',
): { items: readonly VocabularyEntry[]; errors: readonly ContentValidationError[] } {
  const data: unknown = JSON.parse(jsonString);
  return validateArray(data, vocabularyEntrySchema, fileName);
}

/**
 * Load and validate grammar questions from a JSON string.
 */
export function loadGrammarQuestions(
  jsonString: string,
  fileName = 'grammar.json',
): { items: readonly GrammarQuestion[]; errors: readonly ContentValidationError[] } {
  const data: unknown = JSON.parse(jsonString);
  return validateArray(data, grammarQuestionSchema, fileName);
}

/**
 * Load and validate reading passages from a JSON string.
 */
export function loadReadingPassages(
  jsonString: string,
  fileName = 'passages.json',
): { items: readonly ReadingPassage[]; errors: readonly ContentValidationError[] } {
  const data: unknown = JSON.parse(jsonString);
  return validateArray(data, readingPassageSchema, fileName);
}

/**
 * Load and validate reading questions from a JSON string.
 */
export function loadReadingQuestions(
  jsonString: string,
  fileName = 'questions.json',
): { items: readonly ReadingQuestion[]; errors: readonly ContentValidationError[] } {
  const data: unknown = JSON.parse(jsonString);
  return validateArray(data, readingQuestionSchema, fileName);
}

/**
 * Filter content by difficulty level.
 */
export function filterByDifficulty<T extends { difficulty: number }>(
  items: readonly T[],
  minDifficulty: number,
  maxDifficulty: number,
): readonly T[] {
  return items.filter(
    (item) => item.difficulty >= minDifficulty && item.difficulty <= maxDifficulty,
  );
}

/**
 * Filter content by tags (any match).
 */
export function filterByTags<T extends { tags: readonly string[] }>(
  items: readonly T[],
  tags: readonly string[],
): readonly T[] {
  const tagSet = new Set(tags);
  return items.filter((item) => item.tags.some((t) => tagSet.has(t)));
}
