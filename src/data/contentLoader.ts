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
import {
  clozeQuestionSchema,
  type ClozeQuestion,
} from './schemas/clozeSchema';
import {
  writingPromptSchema,
  type WritingPrompt,
} from './schemas/writingSchema';
import {
  listeningQuestionSchema,
  type ListeningQuestion,
} from './schemas/listeningSchema';

export type { VocabularyEntry, GrammarQuestion, ReadingPassage, ReadingQuestion, ClozeQuestion, WritingPrompt, ListeningQuestion };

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

function extractItemsArray(
  data: unknown,
  propertyName: string,
): unknown {
  if (Array.isArray(data)) {
    return data;
  }

  if (
    typeof data === 'object' &&
    data !== null &&
    propertyName in data
  ) {
    return (data as Record<string, unknown>)[propertyName];
  }

  return data;
}

/**
 * Safely parse a JSON string, returning validation errors on failure.
 */
function safeJsonParse(
  jsonString: string,
  fileName: string,
): { data: unknown; error?: undefined } | { data?: undefined; error: ContentValidationError } {
  try {
    return { data: JSON.parse(jsonString) };
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Unknown JSON parse error';
    return { error: { file: fileName, errors: [`Invalid JSON: ${message}`] } };
  }
}

/**
 * Load and validate vocabulary entries from a JSON string.
 */
export function loadVocabulary(
  jsonString: string,
  fileName = 'vocabulary.json',
): { items: readonly VocabularyEntry[]; errors: readonly ContentValidationError[] } {
  const parsed = safeJsonParse(jsonString, fileName);
  if (parsed.error) return { items: [], errors: [parsed.error] };
  return validateArray(parsed.data, vocabularyEntrySchema, fileName);
}

/**
 * Load and validate grammar questions from a JSON string.
 */
export function loadGrammarQuestions(
  jsonString: string,
  fileName = 'grammar.json',
): { items: readonly GrammarQuestion[]; errors: readonly ContentValidationError[] } {
  const parsed = safeJsonParse(jsonString, fileName);
  if (parsed.error) return { items: [], errors: [parsed.error] };
  return validateArray(parsed.data, grammarQuestionSchema, fileName);
}

/**
 * Load and validate reading passages from a JSON string.
 */
export function loadReadingPassages(
  jsonString: string,
  fileName = 'passages.json',
): { items: readonly ReadingPassage[]; errors: readonly ContentValidationError[] } {
  const parsed = safeJsonParse(jsonString, fileName);
  if (parsed.error) return { items: [], errors: [parsed.error] };
  return validateArray(parsed.data, readingPassageSchema, fileName);
}

/**
 * Load and validate reading questions from a JSON string.
 */
export function loadReadingQuestions(
  jsonString: string,
  fileName = 'questions.json',
): { items: readonly ReadingQuestion[]; errors: readonly ContentValidationError[] } {
  const parsed = safeJsonParse(jsonString, fileName);
  if (parsed.error) return { items: [], errors: [parsed.error] };
  return validateArray(parsed.data, readingQuestionSchema, fileName);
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

/**
 * Load and validate cloze questions from a JSON string.
 */
export function loadClozeQuestions(
  jsonString: string,
  fileName = 'cloze.json',
): { items: readonly ClozeQuestion[]; errors: readonly ContentValidationError[] } {
  const parsed = safeJsonParse(jsonString, fileName);
  if (parsed.error) return { items: [], errors: [parsed.error] };
  return validateArray(parsed.data, clozeQuestionSchema, fileName);
}

/**
 * Load and validate writing prompts from a JSON string.
 */
export function loadWritingPrompts(
  jsonString: string,
  fileName = 'writing.json',
): { items: readonly WritingPrompt[]; errors: readonly ContentValidationError[] } {
  const parsed = safeJsonParse(jsonString, fileName);
  if (parsed.error) return { items: [], errors: [parsed.error] };
  return validateArray(parsed.data, writingPromptSchema, fileName);
}

/**
 * Load and validate listening questions from a JSON string.
 */
export function loadListeningQuestions(
  jsonString: string,
  fileName = 'listening.json',
): { items: readonly ListeningQuestion[]; errors: readonly ContentValidationError[] } {
  const parsed = safeJsonParse(jsonString, fileName);
  if (parsed.error) return { items: [], errors: [parsed.error] };
  return validateArray(
    extractItemsArray(parsed.data, 'questions'),
    listeningQuestionSchema,
    fileName,
  );
}
