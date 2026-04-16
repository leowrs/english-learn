import { z } from 'zod';

export const clozeBlankSchema = z.object({
  index: z.number().int().min(0),
  answer: z.string().min(1),
  distractors: z.array(z.string()).length(3),
});

export const clozeQuestionSchema = z.object({
  id: z.string().min(1),
  sentence: z.string().min(10),
  blanks: z.array(clozeBlankSchema).min(1),
  explanation: z.string().min(5),
  difficulty: z.number().int().min(1).max(5),
  tags: z.array(z.string()).default([]),
});

export type ClozeBlank = z.infer<typeof clozeBlankSchema>;
export type ClozeQuestion = z.infer<typeof clozeQuestionSchema>;
export const clozeFileSchema = z.array(clozeQuestionSchema);
