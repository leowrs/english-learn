import { z } from 'zod';

export const vocabularyEntrySchema = z.object({
  id: z.string(),
  word: z.string().min(1),
  phonetic: z.string(),
  partOfSpeech: z.enum([
    'noun',
    'verb',
    'adjective',
    'adverb',
    'preposition',
    'conjunction',
    'pronoun',
    'determiner',
    'interjection',
    'phrase',
  ]),
  definitionEn: z.string().min(1),
  definitionZh: z.string().min(1),
  examples: z.array(z.string()).min(1).max(5),
  collocations: z.array(z.string()).default([]),
  difficulty: z.number().int().min(1).max(5),
  tags: z.array(z.string()).default([]),
  source: z.enum(['internet', 'ai-generated', 'manual']),
  sourceUrl: z.string().url().optional(),
  chapterIds: z.array(z.string()).default([]),
});

export type VocabularyEntry = z.infer<typeof vocabularyEntrySchema>;
export const vocabularyFileSchema = z.array(vocabularyEntrySchema);
