import { z } from 'zod';

export const readingPassageSchema = z.object({
  id: z.string(),
  title: z.string(),
  content: z.string().min(100),
  difficulty: z.number().int().min(1).max(5),
  genre: z.enum(['argumentative', 'narrative', 'expository', 'comparative']),
  wordCount: z.number().int().positive(),
  fleschKincaid: z.number().optional(),
  source: z.enum(['internet', 'ai-generated', 'manual']),
  sourceUrl: z.string().url().optional(),
});

export type ReadingPassage = z.infer<typeof readingPassageSchema>;
export const readingPassageFileSchema = z.array(readingPassageSchema);

export const readingQuestionSchema = z.object({
  id: z.string(),
  passageId: z.string(),
  stem: z.string(),
  options: z.tuple([z.string(), z.string(), z.string(), z.string()]),
  correctIndex: z.number().int().min(0).max(3),
  explanationEn: z.string(),
  explanationZh: z.string(),
  questionType: z.enum(['main-idea', 'detail', 'inference', 'vocabulary']),
});

export type ReadingQuestion = z.infer<typeof readingQuestionSchema>;
export const readingQuestionFileSchema = z.array(readingQuestionSchema);
