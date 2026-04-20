import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { resolve } from 'path';
import { writingPromptSchema } from '@/data/schemas/writingSchema';

const writingDir = resolve(__dirname, '../../content/writing');

const expectedFiles = [
  'sentence-rewrite-02.json',
  'situational-compose-01.json',
  'opinion-writing-01.json',
  'translation-rewrite-01.json',
] as const;

interface WritingPrompt {
  readonly id: string;
  readonly type: 'rewrite' | 'compose';
  readonly difficulty: number;
}

function readPrompts(fileName: string): readonly WritingPrompt[] {
  const raw = readFileSync(resolve(writingDir, fileName), 'utf-8');
  const data = JSON.parse(raw) as unknown;
  expect(Array.isArray(data)).toBe(true);
  return data as readonly WritingPrompt[];
}

function readAllPrompts(): readonly WritingPrompt[] {
  return readdirSync(writingDir)
    .filter((file) => file.endsWith('.json') && file !== 'schema.json')
    .flatMap((file) => [...readPrompts(file)]);
}

describe('Phase 8 expanded writing content', () => {
  it('adds four planned writing files with 12 prompts each', () => {
    for (const file of expectedFiles) {
      expect(readPrompts(file)).toHaveLength(12);
    }
  });

  it('validates every new writing prompt against the schema', () => {
    for (const file of expectedFiles) {
      for (const prompt of readPrompts(file)) {
        expect(writingPromptSchema.safeParse(prompt).success).toBe(true);
      }
    }
  });

  it('reaches at least 60 writing prompts with unique IDs', () => {
    const prompts = readAllPrompts();
    const ids = prompts.map((prompt) => prompt.id);

    expect(prompts.length).toBeGreaterThanOrEqual(60);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('covers rewrite and compose prompt types across D2-D5', () => {
    const prompts = readAllPrompts();
    const types = new Set(prompts.map((prompt) => prompt.type));
    const difficulties = new Set(prompts.map((prompt) => prompt.difficulty));

    expect(types.has('rewrite')).toBe(true);
    expect(types.has('compose')).toBe(true);
    expect(difficulties.has(2)).toBe(true);
    expect(difficulties.has(3)).toBe(true);
    expect(difficulties.has(4)).toBe(true);
    expect(difficulties.has(5)).toBe(true);
  });
});
