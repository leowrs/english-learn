import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import { resolve } from 'path';
import { clozeQuestionSchema } from '@/data/schemas/clozeSchema';

const clozeDir = resolve(__dirname, '../../content/cloze');

const expectedFiles = [
  ['cloze-tense-01.json', 20],
  ['cloze-connectors-01.json', 15],
  ['cloze-multi-blank-01.json', 15],
  ['cloze-vocab-01.json', 15],
] as const;

interface ClozeBlank {
  readonly index: number;
  readonly answer: string;
  readonly distractors: readonly string[];
}

interface ClozeQuestion {
  readonly id: string;
  readonly sentence: string;
  readonly blanks: readonly ClozeBlank[];
  readonly difficulty: number;
}

function readQuestions(fileName: string): readonly ClozeQuestion[] {
  const raw = readFileSync(resolve(clozeDir, fileName), 'utf-8');
  const data = JSON.parse(raw) as unknown;
  expect(Array.isArray(data)).toBe(true);
  return data as readonly ClozeQuestion[];
}

function readAllQuestions(): readonly ClozeQuestion[] {
  return readdirSync(clozeDir)
    .filter((file) => file.endsWith('.json') && file !== 'schema.json')
    .flatMap((file) => [...readQuestions(file)]);
}

function countBlankMarkers(sentence: string): number {
  return sentence.match(/\{\{blank\}\}/g)?.length ?? 0;
}

describe('Phase 8 expanded cloze content', () => {
  it('adds the four planned cloze files with target question counts', () => {
    for (const [file, count] of expectedFiles) {
      expect(readQuestions(file)).toHaveLength(count);
    }
  });

  it('validates every new cloze question against the schema', () => {
    for (const [file] of expectedFiles) {
      for (const question of readQuestions(file)) {
        expect(clozeQuestionSchema.safeParse(question).success).toBe(true);
      }
    }
  });

  it('reaches at least 120 cloze questions with unique IDs', () => {
    const questions = readAllQuestions();
    const ids = questions.map((question) => question.id);

    expect(questions.length).toBeGreaterThanOrEqual(120);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps blank marker counts aligned with blank arrays', () => {
    for (const question of readAllQuestions()) {
      expect(countBlankMarkers(question.sentence)).toBe(question.blanks.length);
    }
  });

  it('adds multi-blank questions with two or three blanks', () => {
    const multiBlankQuestions = readQuestions('cloze-multi-blank-01.json');

    expect(multiBlankQuestions).toHaveLength(15);
    for (const question of multiBlankQuestions) {
      expect(question.blanks.length).toBeGreaterThanOrEqual(2);
      expect(question.blanks.length).toBeLessThanOrEqual(3);
    }
  });
});
