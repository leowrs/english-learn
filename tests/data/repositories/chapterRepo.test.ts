import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { initDatabase, closeDatabase } from '../../../src/data/database';
import {
  getChapter,
  getAllChapters,
  unlockChapter,
  updateChapterProgress,
} from '../../../src/data/repositories/chapterRepo';

describe('chapterRepo', () => {
  beforeEach(async () => {
    await initDatabase();
  });

  afterEach(() => {
    closeDatabase();
  });

  describe('getChapter', () => {
    it('should return the default chapter-01', () => {
      const chapter = getChapter('chapter-01');
      expect(chapter).not.toBeNull();
      expect(chapter!.chapterId).toBe('chapter-01');
      expect(chapter!.chapterNumber).toBe(1);
      expect(chapter!.unlocked).toBe(true);
      expect(chapter!.completed).toBe(false);
      expect(chapter!.completedAt).toBeNull();
      expect(chapter!.currentNodeId).toBeNull();
    });

    it('should return null for a non-existent chapter', () => {
      expect(getChapter('chapter-99')).toBeNull();
    });
  });

  describe('getAllChapters', () => {
    it('should return the default chapter', () => {
      const chapters = getAllChapters();
      expect(chapters).toHaveLength(1);
      expect(chapters[0]!.chapterId).toBe('chapter-01');
    });

    it('should return chapters sorted by chapter number', () => {
      unlockChapter('chapter-03', 3);
      unlockChapter('chapter-02', 2);

      const chapters = getAllChapters();
      expect(chapters).toHaveLength(3);
      expect(chapters[0]!.chapterNumber).toBe(1);
      expect(chapters[1]!.chapterNumber).toBe(2);
      expect(chapters[2]!.chapterNumber).toBe(3);
    });
  });

  describe('unlockChapter', () => {
    it('should create and unlock a new chapter', () => {
      unlockChapter('chapter-02', 2);
      const chapter = getChapter('chapter-02');
      expect(chapter).not.toBeNull();
      expect(chapter!.chapterId).toBe('chapter-02');
      expect(chapter!.chapterNumber).toBe(2);
      expect(chapter!.unlocked).toBe(true);
      expect(chapter!.completed).toBe(false);
    });

    it('should be idempotent for already unlocked chapters', () => {
      unlockChapter('chapter-01', 1);
      const chapter = getChapter('chapter-01');
      expect(chapter).not.toBeNull();
      expect(chapter!.unlocked).toBe(true);
    });

    it('should not reset other fields when re-unlocking', () => {
      unlockChapter('chapter-02', 2);
      updateChapterProgress('chapter-02', { currentNodeId: 'node-5' });
      unlockChapter('chapter-02', 2);

      const chapter = getChapter('chapter-02');
      expect(chapter!.unlocked).toBe(true);
      expect(chapter!.currentNodeId).toBe('node-5');
    });
  });

  describe('updateChapterProgress', () => {
    it('should update completed status', () => {
      updateChapterProgress('chapter-01', {
        completed: true,
        completedAt: '2024-01-15T12:00:00',
      });
      const chapter = getChapter('chapter-01');
      expect(chapter!.completed).toBe(true);
      expect(chapter!.completedAt).toBe('2024-01-15T12:00:00');
    });

    it('should update current node id', () => {
      updateChapterProgress('chapter-01', { currentNodeId: 'node-3' });
      const chapter = getChapter('chapter-01');
      expect(chapter!.currentNodeId).toBe('node-3');
    });

    it('should set currentNodeId to null', () => {
      updateChapterProgress('chapter-01', { currentNodeId: 'node-3' });
      updateChapterProgress('chapter-01', { currentNodeId: null });
      const chapter = getChapter('chapter-01');
      expect(chapter!.currentNodeId).toBeNull();
    });

    it('should throw for a non-existent chapter', () => {
      expect(() =>
        updateChapterProgress('chapter-99', { completed: true })
      ).toThrow('Chapter not found: chapter-99');
    });

    it('should preserve unchanged fields', () => {
      updateChapterProgress('chapter-01', { currentNodeId: 'node-1' });
      updateChapterProgress('chapter-01', { completed: true });
      const chapter = getChapter('chapter-01');
      expect(chapter!.currentNodeId).toBe('node-1');
      expect(chapter!.completed).toBe(true);
    });

    it('should handle empty updates without error', () => {
      updateChapterProgress('chapter-01', {});
      const chapter = getChapter('chapter-01');
      expect(chapter!.unlocked).toBe(true);
    });
  });
});
