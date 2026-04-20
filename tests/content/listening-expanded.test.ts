import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { resolve } from 'path';
import { listeningQuestionSchema } from '@/data/schemas/listeningSchema';

const listeningDir = resolve(__dirname, '../../content/listening');

const expectedFiles = [
  ['listening-03.json', 15],
  ['listening-04.json', 15],
  ['listening-05.json', 10],
  ['listening-06.json', 10],
] as const;

interface ListeningQuestion {
  readonly id: string;
  readonly sentence: string;
  readonly translation: string;
  readonly distractors: readonly string[];
  readonly difficulty: number;
  readonly tags: readonly string[];
}

function readQuestions(fileName: string): readonly ListeningQuestion[] {
  const raw = readFileSync(resolve(listeningDir, fileName), 'utf-8');
  const data = JSON.parse(raw) as { readonly questions?: unknown };
  expect(Array.isArray(data.questions)).toBe(true);
  return data.questions as readonly ListeningQuestion[];
}

function readAllQuestions(): readonly ListeningQuestion[] {
  return readdirSync(listeningDir)
    .filter((file) => file.endsWith('.json') && file !== 'schema.json')
    .flatMap((file) => [...readQuestions(file)]);
}

describe('Phase 8 expanded listening content', () => {
  it('adds the four planned listening files with target question counts', () => {
    for (const [file, count] of expectedFiles) {
      expect(readQuestions(file)).toHaveLength(count);
    }
  });

  it('validates every new listening question against the schema', () => {
    for (const [file] of expectedFiles) {
      for (const question of readQuestions(file)) {
        expect(listeningQuestionSchema.safeParse(question).success).toBe(true);
      }
    }
  });

  it('reaches at least 80 listening questions with unique IDs', () => {
    const questions = readAllQuestions();
    const ids = questions.map((question) => question.id);

    expect(questions.length).toBeGreaterThanOrEqual(80);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps each correct translation distinct from all distractors', () => {
    for (const question of readAllQuestions()) {
      expect(question.distractors).toHaveLength(3);
      expect(question.distractors).not.toContain(question.translation);
    }
  });

  it('includes daily, academic, news, and idiom listening tags', () => {
    const tags = new Set(readAllQuestions().flatMap((question) => [...question.tags]));

    expect(tags.has('daily')).toBe(true);
    expect(tags.has('academic')).toBe(true);
    expect(tags.has('news')).toBe(true);
    expect(tags.has('idiom')).toBe(true);
  });
});
