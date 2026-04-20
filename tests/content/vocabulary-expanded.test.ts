import { describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';

const vocabDir = resolve(__dirname, '../../content/vocabulary');
const batch40Path = resolve(vocabDir, 'tem4-core-batch40.json');

interface VocabularyEntry {
  readonly id: string;
  readonly word: string;
}

function readVocabularyFile(fileName: string): readonly VocabularyEntry[] {
  const raw = readFileSync(resolve(vocabDir, fileName), 'utf-8');
  return JSON.parse(raw) as readonly VocabularyEntry[];
}

describe('Phase 8 vocabulary completion', () => {
  it('adds exactly 23 new phase8 vocabulary entries in batch40', () => {
    const batch40 = readVocabularyFile('tem4-core-batch40.json');
    const phase8Entries = batch40.filter((entry) => entry.id.startsWith('vocab-phase8-'));

    expect(phase8Entries).toHaveLength(23);
  });

  it('keeps phase8 batch40 words unique against earlier vocabulary files', () => {
    const batch40 = readVocabularyFile('tem4-core-batch40.json');
    const phase8Entries = batch40.filter((entry) => entry.id.startsWith('vocab-phase8-'));
    const existingWords = new Set<string>();

    for (let index = 1; index <= 39; index += 1) {
      for (const entry of readVocabularyFile(`tem4-core-batch${index}.json`)) {
        existingWords.add(entry.word.toLowerCase());
      }
    }

    for (const entry of batch40.filter((item) => !item.id.startsWith('vocab-phase8-'))) {
      existingWords.add(entry.word.toLowerCase());
    }

    for (const entry of phase8Entries) {
      expect(existingWords.has(entry.word.toLowerCase())).toBe(false);
    }
  });

  it('keeps all batch40 words unique against batches 1-39', () => {
    const batch40 = readVocabularyFile('tem4-core-batch40.json');
    const existingWords = new Set<string>();

    for (let index = 1; index <= 39; index += 1) {
      for (const entry of readVocabularyFile(`tem4-core-batch${index}.json`)) {
        existingWords.add(entry.word.toLowerCase());
      }
    }

    for (const entry of batch40) {
      expect(existingWords.has(entry.word.toLowerCase())).toBe(false);
    }
  });
});
