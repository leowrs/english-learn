/**
 * Tests for Chapter 8 content validation.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { z } from 'zod';
import { chapterSchema } from '../../src/data/schemas/storySchema';

const chapterPath = resolve(__dirname, '../../content/story/chapter-08.json');

const wrapperSchema = z.object({
  chapters: z.array(chapterSchema),
});

describe('Chapter 8 content', () => {
  const raw = readFileSync(chapterPath, 'utf-8');
  const data = JSON.parse(raw);

  it('passes schema validation', () => {
    const result = wrapperSchema.safeParse(data);
    if (!result.success) {
      console.error(result.error.issues);
    }
    expect(result.success).toBe(true);
  });

  it('has correct chapter metadata', () => {
    const chapter = data.chapters[0];
    expect(chapter.id).toBe('chapter-08');
    expect(chapter.number).toBe(8);
    expect(chapter.title).toBe('The Final Word');
  });

  it('has at least 38 nodes', () => {
    const nodes = data.chapters[0].nodes;
    expect(nodes.length).toBeGreaterThanOrEqual(38);
  });

  it('has unique node IDs', () => {
    const nodes = data.chapters[0].nodes;
    const ids = nodes.map((n: { id: string }) => n.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('all nextNodeId references point to existing nodes', () => {
    const nodes = data.chapters[0].nodes;
    const idSet = new Set(nodes.map((n: { id: string }) => n.id));
    for (const node of nodes) {
      if (node.nextNodeId) {
        expect(idSet.has(node.nextNodeId)).toBe(true);
      }
      if (node.choices) {
        for (const choice of node.choices) {
          expect(idSet.has(choice.nextNodeId)).toBe(true);
        }
      }
    }
  });

  it('uses generated finale backgrounds for gate and chamber scenes', () => {
    const nodes = data.chapters[0].nodes;
    const expectedBackgrounds = new Map([
      ['c08-013', 'subjunctive-gate'],
      ['c08-014', 'subjunctive-gate'],
      ['c08-017', 'subjunctive-gate'],
      ['c08-020', 'subjunctive-gate'],
      ['c08-022', 'final-word-chamber'],
      ['c08-027', 'final-word-chamber'],
      ['c08-032', 'final-word-chamber'],
      ['c08-036', 'final-word-chamber'],
    ]);

    for (const [nodeId, background] of expectedBackgrounds) {
      const node = nodes.find((candidate: { id: string }) => candidate.id === nodeId);
      expect(node?.background).toBe(background);
    }
  });
});
