/**
 * Tests for Chapter 6 content validation.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { z } from 'zod';
import { chapterSchema } from '../../src/data/schemas/storySchema';

const chapterPath = resolve(__dirname, '../../content/story/chapter-06.json');

const wrapperSchema = z.object({
  chapters: z.array(chapterSchema),
});

describe('Chapter 6 content', () => {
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
    expect(chapter.id).toBe('chapter-06');
    expect(chapter.number).toBe(6);
    expect(chapter.title).toBe('The Subjunctive Gate');
  });

  it('has at least 33 nodes', () => {
    const nodes = data.chapters[0].nodes;
    expect(nodes.length).toBeGreaterThanOrEqual(33);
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

  it('uses the subjunctive gate generated background for gate scenes', () => {
    const nodes = data.chapters[0].nodes;
    const gateSceneIds = ['c06-010', 'c06-013', 'c06-020', 'c06-027', 'c06-032', 'c06-035'];

    for (const nodeId of gateSceneIds) {
      const node = nodes.find((candidate: { id: string }) => candidate.id === nodeId);
      expect(node?.background).toBe('subjunctive-gate');
    }
  });
});
