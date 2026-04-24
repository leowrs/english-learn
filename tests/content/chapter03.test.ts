/**
 * Tests for Chapter 3 content structure and integrity.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const chapterPath = resolve(__dirname, '../../content/story/chapter-03.json');
const rawJson = readFileSync(chapterPath, 'utf-8');
const chapterData = JSON.parse(rawJson);
const chapter = chapterData.chapters[0];

describe('Chapter 3: The Forbidden Archive', () => {
  it('has valid chapter metadata', () => {
    expect(chapter.id).toBe('chapter-03');
    expect(chapter.number).toBe(3);
    expect(chapter.title).toBe('The Forbidden Archive');
    expect(chapter.titleZh).toBe('禁忌藏书阁');
  });

  it('has at least 35 nodes', () => {
    expect(chapter.nodes.length).toBeGreaterThanOrEqual(35);
  });

  it('uses Library and Garden backgrounds', () => {
    const backgrounds = new Set<string>();
    for (const node of chapter.nodes) {
      if (node.background) {
        backgrounds.add(node.background);
      }
    }
    expect(backgrounds.has('library')).toBe(true);
    expect(backgrounds.has('garden')).toBe(true);
  });

  it('uses the forbidden archive generated background for restricted-section scenes', () => {
    const restrictedSceneIds = ['c03-016', 'c03-038'];

    for (const nodeId of restrictedSceneIds) {
      const node = chapter.nodes.find((candidate: { id: string }) => candidate.id === nodeId);
      expect(node?.background).toBe('forbidden-archive');
    }
  });

  it('includes characters jibai and peizheng', () => {
    expect(chapter.characters).toContain('jibai');
    expect(chapter.characters).toContain('peizheng');
    expect(chapter.characters).toContain('shenhe');
  });

  it('has at least 2 branching choice points', () => {
    const choiceNodes = chapter.nodes.filter(
      (n: { choices?: unknown[] }) => Array.isArray(n.choices) && n.choices.length >= 2,
    );
    expect(choiceNodes.length).toBeGreaterThanOrEqual(2);
  });

  it('has triggerChallenge nodes for grammar, vocabulary, and cloze', () => {
    const challengeTypes = new Set<string>();
    for (const node of chapter.nodes) {
      if (node.triggerChallenge) {
        challengeTypes.add(node.triggerChallenge.type);
      }
    }
    expect(challengeTypes.has('grammar')).toBe(true);
    expect(challengeTypes.has('vocabulary')).toBe(true);
    expect(challengeTypes.has('cloze')).toBe(true);
  });

  it('has difficulty 3-4 challenges', () => {
    const difficulties: number[] = [];
    for (const node of chapter.nodes) {
      if (node.triggerChallenge) {
        difficulties.push(node.triggerChallenge.difficulty);
      }
    }
    expect(difficulties.length).toBeGreaterThan(0);
    for (const d of difficulties) {
      expect(d).toBeGreaterThanOrEqual(3);
      expect(d).toBeLessThanOrEqual(4);
    }
  });

  it('all nextNodeId references are valid', () => {
    const nodeIds = new Set(chapter.nodes.map((n: { id: string }) => n.id));
    for (const node of chapter.nodes) {
      if (node.nextNodeId) {
        expect(nodeIds.has(node.nextNodeId), `Node "${node.id}" references invalid nextNodeId "${node.nextNodeId}"`).toBe(true);
      }
      if (node.choices) {
        for (const choice of node.choices) {
          expect(nodeIds.has(choice.nextNodeId), `Choice in "${node.id}" references invalid "${choice.nextNodeId}"`).toBe(true);
        }
      }
    }
  });

  it('has a terminal end node', () => {
    const endNodes = chapter.nodes.filter(
      (n: { nextNodeId?: string; choices?: unknown[] }) => !n.nextNodeId && !n.choices,
    );
    expect(endNodes.length).toBeGreaterThanOrEqual(1);
  });

  it('has skill gate on some branches', () => {
    const hasSkillGate = chapter.nodes.some(
      (n: { choices?: Array<{ requiredSkill?: string }> }) =>
        n.choices?.some((c) => c.requiredSkill),
    );
    expect(hasSkillGate).toBe(true);
  });

  it('has required skills set for the chapter', () => {
    expect(chapter.requiredSkills).toBeDefined();
    expect(chapter.requiredSkills.grammar).toBeGreaterThanOrEqual(2);
  });
});

describe('Advanced Grammar Questions', () => {
  const grammarPath = resolve(__dirname, '../../content/grammar/advanced-grammar.json');
  const grammarRaw = readFileSync(grammarPath, 'utf-8');
  const grammarData = JSON.parse(grammarRaw);

  it('has at least 20 questions', () => {
    expect(grammarData.length).toBeGreaterThanOrEqual(20);
  });

  it('all questions are difficulty 4-5', () => {
    for (const q of grammarData) {
      expect(q.difficulty).toBeGreaterThanOrEqual(4);
      expect(q.difficulty).toBeLessThanOrEqual(5);
    }
  });

  it('each question has valid structure', () => {
    for (const q of grammarData) {
      expect(q.id).toBeTruthy();
      expect(q.category).toBeTruthy();
      expect(q.stem.length).toBeGreaterThan(10);
      expect(q.options).toHaveLength(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThanOrEqual(3);
      expect(q.explanationEn).toBeTruthy();
      expect(q.explanationZh).toBeTruthy();
    }
  });
});

describe('Advanced Cloze Questions', () => {
  const clozePath = resolve(__dirname, '../../content/cloze/cloze-grammar-03.json');
  const clozeRaw = readFileSync(clozePath, 'utf-8');
  const clozeData = JSON.parse(clozeRaw);

  it('has at least 10 questions', () => {
    expect(clozeData.length).toBeGreaterThanOrEqual(10);
  });

  it('all questions are difficulty 4-5', () => {
    for (const q of clozeData) {
      expect(q.difficulty).toBeGreaterThanOrEqual(4);
      expect(q.difficulty).toBeLessThanOrEqual(5);
    }
  });

  it('each question has valid blanks and sentence with {{blank}} markers', () => {
    for (const q of clozeData) {
      expect(q.sentence).toContain('{{blank}}');
      expect(q.blanks.length).toBeGreaterThan(0);
      for (const blank of q.blanks) {
        expect(blank.answer).toBeTruthy();
        expect(blank.distractors).toHaveLength(3);
      }
    }
  });
});
