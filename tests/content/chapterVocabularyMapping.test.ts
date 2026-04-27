import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { VocabularyEntry } from '../../src/types/content';

const repoRoot = process.cwd();

function readVocabulary(): readonly VocabularyEntry[] {
  const vocabularyDir = path.join(repoRoot, 'content', 'vocabulary');
  return readdirSync(vocabularyDir)
    .filter((file) => /^tem4-core-batch.*\.json$/.test(file))
    .flatMap((file) => JSON.parse(
      readFileSync(path.join(vocabularyDir, file), 'utf8'),
    ) as readonly VocabularyEntry[]);
}

function readChapterIds(): readonly string[] {
  const storyDir = path.join(repoRoot, 'content', 'story');
  return readdirSync(storyDir)
    .filter((file) => /^chapter-.*\.json$/.test(file))
    .flatMap((file) => {
      const raw = JSON.parse(readFileSync(path.join(storyDir, file), 'utf8')) as {
        readonly chapters: readonly { readonly id: string }[];
      };
      return raw.chapters.map((chapter) => chapter.id);
    });
}

describe('chapter vocabulary mapping', () => {
  it('maps each story chapter to at least five target vocabulary entries', () => {
    const vocabulary = readVocabulary();
    const chapterIds = readChapterIds();

    for (const chapterId of chapterIds) {
      const mapped = vocabulary.filter((entry) => entry.chapterIds.includes(chapterId));
      expect(mapped.length, `${chapterId} mapped vocabulary`).toBeGreaterThanOrEqual(5);
    }
  });

  it('only references existing story chapter ids from vocabulary entries', () => {
    const vocabulary = readVocabulary();
    const validChapterIds = new Set(readChapterIds());

    for (const entry of vocabulary) {
      for (const chapterId of entry.chapterIds) {
        expect(validChapterIds.has(chapterId), `${entry.id} -> ${chapterId}`).toBe(true);
      }
    }
  });
});
