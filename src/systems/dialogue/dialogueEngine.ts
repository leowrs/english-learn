/**
 * Dialogue Engine — JSON-driven branching dialogue state machine.
 * Pure functions for traversing dialogue nodes, evaluating choices,
 * checking skill gates, and managing story state.
 */

import type {
  ChapterData,
  DialogueNode,
  DialogueChoice,
  StoryState,
} from '../../types/story';
import type { SkillProfile } from '../../types/game';

/** Result of advancing to a node */
export interface DialogueAdvanceResult {
  readonly node: DialogueNode;
  readonly state: StoryState;
  readonly availableChoices: readonly DialogueChoice[];
  readonly isEnd: boolean;
  readonly challengeTriggered: boolean;
  readonly skillGateBlocked: boolean;
}

/** Result of a skill gate check */
export interface SkillGateResult {
  readonly passed: boolean;
  readonly redirectNodeId: string | null;
}

/**
 * Create initial story state for a chapter.
 */
export function createStoryState(
  chapterId: string,
  startNodeId: string,
): StoryState {
  return {
    currentChapterId: chapterId,
    currentNodeId: startNodeId,
    visitedNodes: [],
    choicesMade: {},
  };
}

/**
 * Find a node by ID in chapter data.
 */
export function findNode(
  chapter: ChapterData,
  nodeId: string,
): DialogueNode | undefined {
  return chapter.nodes.find((n) => n.id === nodeId);
}

/**
 * Check if player meets skill requirements for a chapter.
 */
export function checkChapterRequirements(
  chapter: ChapterData,
  skills: SkillProfile,
): { readonly met: boolean; readonly unmet: readonly string[] } {
  const unmet: string[] = [];

  for (const [dimension, requiredLevel] of Object.entries(chapter.requiredSkills)) {
    const skill = skills[dimension as keyof SkillProfile];
    if (skill && skill.level < (requiredLevel ?? 0)) {
      unmet.push(`${dimension} requires level ${requiredLevel}, current: ${skill.level}`);
    }
  }

  return { met: unmet.length === 0, unmet };
}

/**
 * Check a node's skill gate against current player skills.
 */
export function checkSkillGate(
  node: DialogueNode,
  skills: SkillProfile,
): SkillGateResult {
  if (!node.skillGate) {
    return { passed: true, redirectNodeId: null };
  }

  const { skill, minLevel, failNodeId } = node.skillGate;
  const playerSkill = skills[skill];
  const currentLevel = playerSkill?.level ?? 0;

  if (currentLevel >= minLevel) {
    return { passed: true, redirectNodeId: null };
  }

  return { passed: false, redirectNodeId: failNodeId };
}

/**
 * Filter dialogue choices based on player skill levels.
 * Hidden choices with unmet requirements are excluded.
 * Visible choices with unmet requirements stay but can be marked.
 */
export function filterAvailableChoices(
  choices: readonly DialogueChoice[],
  skills: SkillProfile,
): readonly DialogueChoice[] {
  return choices.filter((choice) => {
    if (!choice.requiredSkill) return true;

    const playerSkill = skills[choice.requiredSkill];
    const currentLevel = playerSkill?.level ?? 0;
    const meetsRequirement = currentLevel >= (choice.requiredLevel ?? 0);

    if (choice.isHidden && !meetsRequirement) return false;

    return true;
  });
}

/**
 * Check if a specific choice's skill requirement is met.
 */
export function isChoiceAvailable(
  choice: DialogueChoice,
  skills: SkillProfile,
): boolean {
  if (!choice.requiredSkill) return true;

  const playerSkill = skills[choice.requiredSkill];
  const currentLevel = playerSkill?.level ?? 0;
  return currentLevel >= (choice.requiredLevel ?? 0);
}

/**
 * Advance to a specific node, producing the new dialogue state.
 * Does NOT mutate the input state — returns a new state object.
 */
export function advanceToNode(
  chapter: ChapterData,
  state: StoryState,
  nodeId: string,
  skills: SkillProfile,
): DialogueAdvanceResult | null {
  const node = findNode(chapter, nodeId);
  if (!node) return null;

  const newVisitedNodes = state.visitedNodes.includes(nodeId)
    ? state.visitedNodes
    : [...state.visitedNodes, nodeId];

  const newState: StoryState = {
    ...state,
    currentNodeId: nodeId,
    visitedNodes: newVisitedNodes,
  };

  const gateResult = checkSkillGate(node, skills);
  const availableChoices = node.choices
    ? filterAvailableChoices(node.choices, skills)
    : [];

  const isEnd = !node.nextNodeId && (!node.choices || node.choices.length === 0);

  return {
    node,
    state: newState,
    availableChoices,
    isEnd,
    challengeTriggered: node.triggerChallenge !== undefined,
    skillGateBlocked: !gateResult.passed,
  };
}

/**
 * Make a choice at the current node and advance to the target.
 * Returns null if the choice index is invalid.
 */
export function makeChoice(
  chapter: ChapterData,
  state: StoryState,
  choiceIndex: number,
  skills: SkillProfile,
): DialogueAdvanceResult | null {
  const currentNode = findNode(chapter, state.currentNodeId);
  if (!currentNode?.choices) return null;

  const availableChoices = filterAvailableChoices(currentNode.choices, skills);
  const choice = availableChoices[choiceIndex];
  if (!choice) return null;

  const newChoicesMade = {
    ...state.choicesMade,
    [state.currentNodeId]: choiceIndex,
  };

  const stateWithChoice: StoryState = {
    ...state,
    choicesMade: newChoicesMade,
  };

  return advanceToNode(chapter, stateWithChoice, choice.nextNodeId, skills);
}

/**
 * Advance to the next node in linear flow (no choices).
 * Handles skill gate redirects automatically.
 */
export function advanceNext(
  chapter: ChapterData,
  state: StoryState,
  skills: SkillProfile,
): DialogueAdvanceResult | null {
  const currentNode = findNode(chapter, state.currentNodeId);
  if (!currentNode) return null;

  const gateResult = checkSkillGate(currentNode, skills);
  if (!gateResult.passed && gateResult.redirectNodeId) {
    return advanceToNode(chapter, state, gateResult.redirectNodeId, skills);
  }

  if (!currentNode.nextNodeId) return null;
  return advanceToNode(chapter, state, currentNode.nextNodeId, skills);
}

/**
 * Get the total node count and visited count for progress tracking.
 */
export function getChapterProgress(
  chapter: ChapterData,
  state: StoryState,
): { readonly total: number; readonly visited: number; readonly percentage: number } {
  const total = chapter.nodes.length;
  const visited = state.visitedNodes.length;
  const percentage = total > 0 ? Math.round((visited / total) * 100) : 0;
  return { total, visited, percentage };
}
