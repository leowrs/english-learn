/**
 * Tests for Chapter 5 content validation.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { z } from 'zod';
import { chapterSchema } from '../../src/data/schemas/storySchema';

const chapterPath = resolve(__dirname, '../../content/story/chapter-05.json');

const wrapperSchema = z.object({
  chapters: z.array(chapterSchema),
});

describe('Chapter 5 content', () => {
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
    expect(chapter.id).toBe('chapter-05');
    expect(chapter.number).toBe(5);
    expect(chapter.title).toBe('Bonds and Rivalries');
  });

  it('has at least 28 nodes', () => {
    const nodes = data.chapters[0].nodes;
    expect(nodes.length).toBeGreaterThanOrEqual(28);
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
});
