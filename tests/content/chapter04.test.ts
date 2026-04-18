/**
 * Tests for Chapter 4 content validation.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { z } from 'zod';
import { chapterSchema } from '../../src/data/schemas/storySchema';

const chapterPath = resolve(__dirname, '../../content/story/chapter-04.json');

const wrapperSchema = z.object({
  chapters: z.array(chapterSchema),
});

describe('Chapter 4 content', () => {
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
    expect(chapter.id).toBe('chapter-04');
    expect(chapter.number).toBe(4);
    expect(chapter.title).toBe('Midnight Resonance');
  });

  it('has at least 30 nodes', () => {
    const nodes = data.chapters[0].nodes;
    expect(nodes.length).toBeGreaterThanOrEqual(30);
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

  it('has at least 2 branching choices', () => {
    const nodes = data.chapters[0].nodes;
    const choiceNodes = nodes.filter((n: { choices?: unknown[] }) => n.choices && n.choices.length > 0);
    expect(choiceNodes.length).toBeGreaterThanOrEqual(2);
  });

  it('has at least 2 triggerChallenge nodes', () => {
    const nodes = data.chapters[0].nodes;
    const challengeNodes = nodes.filter((n: { triggerChallenge?: unknown }) => n.triggerChallenge);
    expect(challengeNodes.length).toBeGreaterThanOrEqual(2);
  });

  it('uses dormitory background', () => {
    const nodes = data.chapters[0].nodes;
    const backgrounds = nodes.filter((n: { background?: string }) => n.background === 'dormitory');
    expect(backgrounds.length).toBeGreaterThan(0);
  });

  it('features luyan and suwan characters', () => {
    expect(data.chapters[0].characters).toContain('luyan');
    expect(data.chapters[0].characters).toContain('suwan');
  });

  it('has a terminal end node without nextNodeId', () => {
    const nodes = data.chapters[0].nodes;
    const endNode = nodes.find((n: { id: string }) => n.id === 'c04-end');
    expect(endNode).toBeDefined();
    expect(endNode.nextNodeId).toBeUndefined();
    expect(endNode.choices).toBeUndefined();
  });
});
