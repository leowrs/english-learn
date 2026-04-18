import { z } from 'zod';

export const characterSchema = z.object({
  id: z.string(),
  name: z.string(),
  nameZh: z.string(),
  role: z.string(),
  description: z.string(),
  portraits: z.record(z.string(), z.string()),
});

export type Character = z.infer<typeof characterSchema>;

export const dialogueChoiceSchema = z.object({
  text: z.string(),
  nextNodeId: z.string(),
  requiredSkill: z
    .enum([
      'hearing',
      'reading',
      'grammar',
      'lexicon',
      'expression',
      'synthesis',
    ])
    .optional(),
  requiredLevel: z.number().int().min(1).optional(),
  isHidden: z.boolean().default(false),
});

export type DialogueChoice = z.infer<typeof dialogueChoiceSchema>;

export const dialogueNodeSchema = z.object({
  id: z.string(),
  characterId: z.string().optional(),
  text: z.string(),
  expression: z.string().optional(),
  background: z.string().optional(),
  nextNodeId: z.string().nullable().optional(),
  choices: z.array(dialogueChoiceSchema).optional(),
  triggerChallenge: z
    .object({
      type: z.enum(['grammar', 'reading', 'vocabulary', 'cloze', 'listening']),
      challengeId: z.string().optional(),
      difficulty: z.number().int().min(1).max(5).optional(),
    })
    .optional(),
  skillGate: z
    .object({
      skill: z.enum([
        'hearing',
        'reading',
        'grammar',
        'lexicon',
        'expression',
        'synthesis',
      ]),
      minLevel: z.number().int(),
      failNodeId: z.string(),
    })
    .optional(),
});

export type DialogueNode = z.infer<typeof dialogueNodeSchema>;

export const chapterSchema = z.object({
  id: z.string(),
  number: z.number().int().min(1).max(10),
  title: z.string(),
  titleZh: z.string(),
  requiredSkills: z
    .object({
      hearing: z.number().int().optional(),
      reading: z.number().int().optional(),
      grammar: z.number().int().optional(),
      lexicon: z.number().int().optional(),
      expression: z.number().int().optional(),
      synthesis: z.number().int().optional(),
    })
    .default({}),
  nodes: z.array(dialogueNodeSchema),
  characters: z.array(z.string()),
});

export type Chapter = z.infer<typeof chapterSchema>;
