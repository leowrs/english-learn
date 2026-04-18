/**
 * Tests for listening content validation.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { z } from 'zod';

const listeningPath = resolve(__dirname, '../../content/listening/listening-01.json');

const questionSchema = z.object({
  id: z.string().min(1),
  sentence: z.string().min(5),
  translation: z.string().min(2),
  distractors: z.array(z.string()).length(3),
  difficulty: z.number().int().min(1).max(5),
  tags: z.array(z.string()),
});

describe('Listening content (listening-01)', () => {
  const raw = readFileSync(listeningPath, 'utf-8');
  const data = JSON.parse(raw);

  it('has questions array', () => {
    expect(data.questions).toBeDefined();
    expect(Array.isArray(data.questions)).toBe(true);
  });

  it('has at least 15 questions', () => {
    expect(data.questions.length).toBeGreaterThanOrEqual(15);
  });

  it('all questions pass schema validation', () => {
    for (const q of data.questions) {
      const result = questionSchema.safeParse(q);
      expect(result.success).toBe(true);
    }
  });

  it('all question IDs are unique', () => {
    const ids = data.questions.map((q: { id: string }) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('each question has exactly 3 distractors', () => {
    for (const q of data.questions) {
      expect(q.distractors).toHaveLength(3);
    }
  });

  it('covers difficulty range 2-5', () => {
    const difficulties = new Set(data.questions.map((q: { difficulty: number }) => q.difficulty));
    expect(difficulties.has(2)).toBe(true);
    expect(difficulties.has(5)).toBe(true);
  });

  it('translation differs from all distractors', () => {
    for (const q of data.questions) {
      expect(q.distractors).not.toContain(q.translation);
    }
  });
});
