import { z } from 'zod';

export const grammarQuestionSchema = z.object({
  id: z.string(),
  category: z.enum([
    'subjunctive',
    'non-finite',
    'clause',
    'tense',
    'article',
    'preposition',
    'agreement',
    'situational-grammar',
    'contextual-tense',
    'pragmatic-grammar',
    'conditional-in-context',
    'relative-clauses-in-context',
  ]),
  stem: z.string().min(10),
  options: z.tuple([z.string(), z.string(), z.string(), z.string()]),
  correctIndex: z.number().int().min(0).max(3),
  explanationEn: z.string().min(10),
  explanationZh: z.string().min(5),
  difficulty: z.number().int().min(1).max(5),
  relatedRule: z.string(),
  source: z.enum(['internet', 'ai-generated', 'manual']),
  tags: z.array(z.string()).default([]),
});

export type GrammarQuestion = z.infer<typeof grammarQuestionSchema>;
export const grammarFileSchema = z.array(grammarQuestionSchema);
