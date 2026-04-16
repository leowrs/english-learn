import { z } from 'zod';

export const writingPromptSchema = z.object({
  id: z.string().min(1),
  type: z.enum(['rewrite', 'compose']),
  prompt: z.string().min(10),
  referenceAnswer: z.string().min(5),
  keywords: z.array(z.string()).min(1),
  hints: z.array(z.string()).default([]),
  difficulty: z.number().int().min(1).max(5),
  tags: z.array(z.string()).default([]),
});

export type WritingPrompt = z.infer<typeof writingPromptSchema>;
export const writingFileSchema = z.array(writingPromptSchema);
