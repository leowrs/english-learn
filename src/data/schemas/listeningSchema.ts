/**
 * Zod schema for listening content validation.
 */

import { z } from 'zod';

export const listeningQuestionSchema = z.object({
  id: z.string().min(1),
  sentence: z.string().min(5),
  translation: z.string().min(2),
  distractors: z.array(z.string()).length(3),
  difficulty: z.number().int().min(1).max(5),
  tags: z.array(z.string()).default([]),
});

export type ListeningQuestion = z.infer<typeof listeningQuestionSchema>;
