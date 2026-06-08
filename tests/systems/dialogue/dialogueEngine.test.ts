import { describe, it, expect } from 'vitest';
import {
  createStoryState,
  findNode,
  checkChapterRequirements,
  checkSkillGate,
  filterAvailableChoices,
  isChoiceAvailable,
  advanceToNode,
  makeChoice,
  advanceNext,
  getChapterProgress,
} from '../../../src/systems/dialogue/dialogueEngine';
import type { ChapterData, DialogueNode, DialogueChoice } from '../../../src/types/story';
import type { SkillProfile } from '../../../src/types/game';

function makeSkills(overrides: Partial<Record<string, { level: number }>> = {}): SkillProfile {
  const base = { level: 1, xp: 0, maxXp: 100 };
  return {
    hearing: { ...base, ...(overrides['hearing'] ?? {}) },
    reading: { ...base, ...(overrides['reading'] ?? {}) },
    grammar: { ...base, ...(overrides['grammar'] ?? {}) },
    lexicon: { ...base, ...(overrides['lexicon'] ?? {}) },
    expression: { ...base, ...(overrides['expression'] ?? {}) },
    synthesis: { ...base, ...(overrides['synthesis'] ?? {}) },
  };
}

const sampleChapter: ChapterData = {
  id: 'chapter-01',
  number: 1,
  title: 'The First Word',
  titleZh: '入学试炼',
  requiredSkills: {},
  characters: ['shen-he', 'lu-yan'],
  nodes: [
    {
      id: 'start',
      characterId: 'shen-he',
      text: 'Welcome to the Academy of Linguistic Arts.',
      expression: 'neutral',
      nextNodeId: 'intro-2',
    },
    {
      id: 'intro-2',
      text: 'You look around the grand hall, taking in the ancient architecture.',
      nextNodeId: 'choice-1',
    },
    {
      id: 'choice-1',
      characterId: 'shen-he',
      text: 'Tell me, what interests you most about language?',
      choices: [
        { text: 'Grammar and structure', nextNodeId: 'grammar-path' },
        { text: 'Vocabulary and expression', nextNodeId: 'vocab-path' },
        {
          text: 'The deeper patterns (advanced)',
          nextNodeId: 'advanced-path',
          requiredSkill: 'grammar',
          requiredLevel: 5,
          isHidden: true,
        },
      ],
    },
    {
      id: 'grammar-path',
      characterId: 'shen-he',
      text: 'A fine choice! Grammar is the backbone of language.',
      nextNodeId: 'gate-node',
    },
    {
      id: 'vocab-path',
      characterId: 'shen-he',
      text: 'Words are the building blocks of thought.',
      nextNodeId: 'gate-node',
    },
    {
      id: 'advanced-path',
      text: 'You perceive the underlying patterns of language...',
      nextNodeId: 'gate-node',
    },
    {
      id: 'gate-node',
      text: 'You approach the testing chamber.',
      skillGate: {
        skill: 'grammar',
        minLevel: 3,
        failNodeId: 'gate-fail',
      },
      nextNodeId: 'challenge-node',
    },
    {
      id: 'gate-fail',
      characterId: 'shen-he',
      text: 'Your grammar skills need improvement. Come back after more training.',
    },
    {
      id: 'challenge-node',
      text: 'The trial begins!',
      triggerChallenge: {
        type: 'grammar',
        challengeId: 'grammar-basic-01',
      },
      nextNodeId: 'end-node',
    },
    {
      id: 'end-node',
      characterId: 'shen-he',
      text: 'Well done. You have completed the first trial.',
    },
  ],
};

describe('createStoryState', () => {
  it('should create initial state with empty visited and choices', () => {
    const state = createStoryState('chapter-01', 'start');
    expect(state.currentChapterId).toBe('chapter-01');
    expect(state.currentNodeId).toBe('start');
    expect(state.visitedNodes.length).toBe(0);
    expect(Object.keys(state.choicesMade)).toHaveLength(0);
  });
});

describe('findNode', () => {
  it('should find existing node by ID', () => {
    const node = findNode(sampleChapter, 'start');
    expect(node).toBeDefined();
    expect(node?.text).toContain('Welcome');
  });

  it('should return undefined for non-existent node', () => {
    expect(findNode(sampleChapter, 'nonexistent')).toBeUndefined();
  });
});

describe('checkChapterRequirements', () => {
  it('should pass when no requirements exist', () => {
    const skills = makeSkills();
    const result = checkChapterRequirements(sampleChapter, skills);
    expect(result.met).toBe(true);
    expect(result.unmet).toHaveLength(0);
  });

  it('should fail when skill does not meet requirement', () => {
    const chapter: ChapterData = {
      ...sampleChapter,
      requiredSkills: { grammar: 15, lexicon: 20 },
    };
    const skills = makeSkills({ grammar: { level: 10 }, lexicon: { level: 25 } });
    const result = checkChapterRequirements(chapter, skills);
    expect(result.met).toBe(false);
    expect(result.unmet).toHaveLength(1);
    expect(result.unmet[0]).toContain('grammar');
  });

  it('should pass when all skills meet requirements', () => {
    const chapter: ChapterData = {
      ...sampleChapter,
      requiredSkills: { grammar: 5, reading: 3 },
    };
    const skills = makeSkills({ grammar: { level: 5 }, reading: { level: 10 } });
    const result = checkChapterRequirements(chapter, skills);
    expect(result.met).toBe(true);
  });
});

describe('checkSkillGate', () => {
  it('should pass when node has no skill gate', () => {
    const node: DialogueNode = { id: 'test', text: 'Hello' };
    const result = checkSkillGate(node, makeSkills());
    expect(result.passed).toBe(true);
    expect(result.redirectNodeId).toBeNull();
  });

  it('should pass when skill meets threshold', () => {
    const node = findNode(sampleChapter, 'gate-node');
    const skills = makeSkills({ grammar: { level: 5 } });
    const result = checkSkillGate(node!, skills);
    expect(result.passed).toBe(true);
  });

  it('should fail and redirect when skill below threshold', () => {
    const node = findNode(sampleChapter, 'gate-node');
    const skills = makeSkills({ grammar: { level: 2 } });
    const result = checkSkillGate(node!, skills);
    expect(result.passed).toBe(false);
    expect(result.redirectNodeId).toBe('gate-fail');
  });

  it('should pass when skill exactly meets threshold', () => {
    const node = findNode(sampleChapter, 'gate-node');
    const skills = makeSkills({ grammar: { level: 3 } });
    const result = checkSkillGate(node!, skills);
    expect(result.passed).toBe(true);
  });

  it('should normalize malformed skill gate levels before comparison', () => {
    const node = findNode(sampleChapter, 'gate-node');

    expect(checkSkillGate(node!, makeSkills({ grammar: { level: Number.POSITIVE_INFINITY } })).passed)
      .toBe(false);
    expect(checkSkillGate(node!, makeSkills({ grammar: { level: Number.NaN } })).passed)
      .toBe(false);
    expect(checkSkillGate(node!, makeSkills({ grammar: { level: -2 } })).passed)
      .toBe(false);
    expect(checkSkillGate(node!, makeSkills({ grammar: { level: 3.9 } })).passed)
      .toBe(true);
  });
});

describe('filterAvailableChoices', () => {
  const choices: readonly DialogueChoice[] = [
    { text: 'Option A', nextNodeId: 'a' },
    { text: 'Option B', nextNodeId: 'b', requiredSkill: 'grammar', requiredLevel: 5 },
    { text: 'Hidden C', nextNodeId: 'c', requiredSkill: 'grammar', requiredLevel: 10, isHidden: true },
  ];

  it('should show all choices when skills are high enough', () => {
    const skills = makeSkills({ grammar: { level: 10 } });
    const result = filterAvailableChoices(choices, skills);
    expect(result).toHaveLength(3);
  });

  it('should hide hidden choices when skill is too low', () => {
    const skills = makeSkills({ grammar: { level: 5 } });
    const result = filterAvailableChoices(choices, skills);
    expect(result).toHaveLength(2);
    expect(result.find((c) => c.text === 'Hidden C')).toBeUndefined();
  });

  it('should keep visible choices with unmet requirements', () => {
    const skills = makeSkills({ grammar: { level: 1 } });
    const result = filterAvailableChoices(choices, skills);
    expect(result).toHaveLength(2);
    expect(result.find((c) => c.text === 'Option B')).toBeDefined();
  });

  it('should show choices without skill requirements', () => {
    const skills = makeSkills();
    const result = filterAvailableChoices(choices, skills);
    expect(result.find((c) => c.text === 'Option A')).toBeDefined();
  });

  it('should normalize malformed choice requirement levels before filtering', () => {
    const hiddenChoice: DialogueChoice = {
      text: 'Hidden malformed',
      nextNodeId: 'hidden',
      requiredSkill: 'grammar',
      requiredLevel: Number.POSITIVE_INFINITY,
      isHidden: true,
    };

    expect(filterAvailableChoices([hiddenChoice], makeSkills({ grammar: { level: 10 } }))).toHaveLength(0);
    expect(filterAvailableChoices([{ ...hiddenChoice, requiredLevel: Number.NaN }], makeSkills())).toHaveLength(1);
  });
});

describe('isChoiceAvailable', () => {
  it('should return true for choice without requirements', () => {
    const choice: DialogueChoice = { text: 'Go', nextNodeId: 'next' };
    expect(isChoiceAvailable(choice, makeSkills())).toBe(true);
  });

  it('should return true when skill meets requirement', () => {
    const choice: DialogueChoice = {
      text: 'Advanced', nextNodeId: 'next',
      requiredSkill: 'reading', requiredLevel: 5,
    };
    expect(isChoiceAvailable(choice, makeSkills({ reading: { level: 5 } }))).toBe(true);
  });

  it('should return false when skill below requirement', () => {
    const choice: DialogueChoice = {
      text: 'Advanced', nextNodeId: 'next',
      requiredSkill: 'reading', requiredLevel: 5,
    };
    expect(isChoiceAvailable(choice, makeSkills({ reading: { level: 3 } }))).toBe(false);
  });

  it('should normalize malformed choice levels before availability checks', () => {
    const choice: DialogueChoice = {
      text: 'Advanced',
      nextNodeId: 'next',
      requiredSkill: 'reading',
      requiredLevel: 4,
    };

    expect(isChoiceAvailable(choice, makeSkills({ reading: { level: Number.POSITIVE_INFINITY } })))
      .toBe(false);
    expect(isChoiceAvailable(choice, makeSkills({ reading: { level: 4.8 } }))).toBe(true);
    expect(isChoiceAvailable({ ...choice, requiredLevel: Number.NaN }, makeSkills())).toBe(true);
  });
});

describe('advanceToNode', () => {
  it('should advance to a valid node and track visit', () => {
    const state = createStoryState('chapter-01', 'start');
    const skills = makeSkills();
    const result = advanceToNode(sampleChapter, state, 'intro-2', skills);

    expect(result).not.toBeNull();
    expect(result?.node.id).toBe('intro-2');
    expect(result?.state.currentNodeId).toBe('intro-2');
    expect(result?.state.visitedNodes.includes('intro-2')).toBe(true);
    expect(result?.isEnd).toBe(false);
  });

  it('should return null for non-existent node', () => {
    const state = createStoryState('chapter-01', 'start');
    expect(advanceToNode(sampleChapter, state, 'missing', makeSkills())).toBeNull();
  });

  it('should detect end nodes', () => {
    const state = createStoryState('chapter-01', 'start');
    const result = advanceToNode(sampleChapter, state, 'end-node', makeSkills());
    expect(result?.isEnd).toBe(true);
  });

  it('should detect challenge triggers', () => {
    const state = createStoryState('chapter-01', 'start');
    const result = advanceToNode(sampleChapter, state, 'challenge-node', makeSkills());
    expect(result?.challengeTriggered).toBe(true);
  });

  it('should detect skill gate blocks', () => {
    const state = createStoryState('chapter-01', 'start');
    const skills = makeSkills({ grammar: { level: 1 } });
    const result = advanceToNode(sampleChapter, state, 'gate-node', skills);
    expect(result?.skillGateBlocked).toBe(true);
  });

  it('should not mutate original state', () => {
    const state = createStoryState('chapter-01', 'start');
    const originalLength = state.visitedNodes.length;
    advanceToNode(sampleChapter, state, 'intro-2', makeSkills());
    expect(state.visitedNodes.length).toBe(originalLength);
    expect(state.currentNodeId).toBe('start');
  });

  it('should provide available choices at choice nodes', () => {
    const state = createStoryState('chapter-01', 'start');
    const skills = makeSkills();
    const result = advanceToNode(sampleChapter, state, 'choice-1', skills);
    expect((result?.availableChoices.length ?? 0) > 0).toBe(true);
  });
});

describe('makeChoice', () => {
  it('should advance to chosen path', () => {
    const state = createStoryState('chapter-01', 'choice-1');
    const skills = makeSkills();
    const result = makeChoice(sampleChapter, state, 0, skills);

    expect(result).not.toBeNull();
    expect(result?.node.id).toBe('grammar-path');
    expect(result?.state.choicesMade['choice-1']).toBe(0);
  });

  it('should return null for invalid choice index', () => {
    const state = createStoryState('chapter-01', 'choice-1');
    expect(makeChoice(sampleChapter, state, 99, makeSkills())).toBeNull();
  });

  it('should return null if node has no choices', () => {
    const state = createStoryState('chapter-01', 'start');
    expect(makeChoice(sampleChapter, state, 0, makeSkills())).toBeNull();
  });

  it('should track choice in state', () => {
    const state = createStoryState('chapter-01', 'choice-1');
    const result = makeChoice(sampleChapter, state, 1, makeSkills());
    expect(result?.state.choicesMade).toHaveProperty('choice-1', 1);
  });

  it('should not mutate original state choices', () => {
    const state = createStoryState('chapter-01', 'choice-1');
    makeChoice(sampleChapter, state, 0, makeSkills());
    expect(Object.keys(state.choicesMade)).toHaveLength(0);
  });
});

describe('advanceNext', () => {
  it('should advance to next node in linear flow', () => {
    const state = createStoryState('chapter-01', 'start');
    const result = advanceNext(sampleChapter, state, makeSkills());

    expect(result).not.toBeNull();
    expect(result?.node.id).toBe('intro-2');
  });

  it('should return null at end node', () => {
    const state = createStoryState('chapter-01', 'end-node');
    expect(advanceNext(sampleChapter, state, makeSkills())).toBeNull();
  });

  it('should redirect on failed skill gate', () => {
    const state = createStoryState('chapter-01', 'gate-node');
    const skills = makeSkills({ grammar: { level: 1 } });
    const result = advanceNext(sampleChapter, state, skills);

    expect(result).not.toBeNull();
    expect(result?.node.id).toBe('gate-fail');
  });

  it('should pass through gate and advance when skill is met', () => {
    const state = createStoryState('chapter-01', 'gate-node');
    const skills = makeSkills({ grammar: { level: 5 } });
    const result = advanceNext(sampleChapter, state, skills);

    expect(result).not.toBeNull();
    expect(result?.node.id).toBe('challenge-node');
  });

  it('should return null for non-existent current node', () => {
    const state = createStoryState('chapter-01', 'missing');
    expect(advanceNext(sampleChapter, state, makeSkills())).toBeNull();
  });
});

describe('getChapterProgress', () => {
  it('should return 0% for fresh state', () => {
    const state = createStoryState('chapter-01', 'start');
    const progress = getChapterProgress(sampleChapter, state);
    expect(progress.total).toBe(10);
    expect(progress.visited).toBe(0);
    expect(progress.percentage).toBe(0);
  });

  it('should track visited nodes', () => {
    let state = createStoryState('chapter-01', 'start');
    const result1 = advanceToNode(sampleChapter, state, 'start', makeSkills());
    state = result1!.state;
    const result2 = advanceToNode(sampleChapter, state, 'intro-2', makeSkills());
    state = result2!.state;

    const progress = getChapterProgress(sampleChapter, state);
    expect(progress.visited).toBe(2);
    expect(progress.percentage).toBe(20);
  });

  it('should handle empty chapter', () => {
    const emptyChapter: ChapterData = { ...sampleChapter, nodes: [] };
    const state = createStoryState('chapter-01', 'start');
    const progress = getChapterProgress(emptyChapter, state);
    expect(progress.total).toBe(0);
    expect(progress.percentage).toBe(0);
  });
});
