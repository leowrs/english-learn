/** Visual novel / dialogue system types */

import type { SkillDimension } from './game';

/** Character definition */
export interface Character {
  readonly id: string;
  readonly name: string;
  readonly nameZh: string;
  readonly role: string;
  readonly description: string;
  /** Map of expression name to portrait image path */
  readonly portraits: Readonly<Record<string, string>>;
}

/** A single choice in a dialogue branch */
export interface DialogueChoice {
  readonly text: string;
  readonly nextNodeId: string;
  /** Skill required to see this choice */
  readonly requiredSkill?: SkillDimension;
  /** Minimum skill level to see this choice */
  readonly requiredLevel?: number;
  /** If true, choice is hidden until skill requirement met */
  readonly isHidden?: boolean;
}

/** Skill gate — blocks progression unless skill meets threshold */
export interface SkillGate {
  readonly skill: SkillDimension;
  readonly minLevel: number;
  /** Node to jump to if gate check fails */
  readonly failNodeId: string;
}

/** Challenge trigger — launches a mini-game mid-dialogue */
export interface ChallengeTrigger {
  readonly type: 'grammar' | 'reading' | 'vocabulary' | 'cloze' | 'listening';
  readonly challengeId?: string;
  readonly difficulty?: number;
}

/** Single dialogue node in the story graph */
export interface DialogueNode {
  readonly id: string;
  /** Character speaking. Null/undefined = narrator */
  readonly characterId?: string;
  readonly text: string;
  /** Character expression/portrait variant */
  readonly expression?: string;
  /** Background image path for this node (overrides current background) */
  readonly background?: string;
  /** Next node (linear flow). Null/undefined = end or choices required */
  readonly nextNodeId?: string | null;
  /** Branching choices */
  readonly choices?: readonly DialogueChoice[];
  /** Trigger a mini-game challenge */
  readonly triggerChallenge?: ChallengeTrigger;
  /** Skill check gate */
  readonly skillGate?: SkillGate;
}

/** Chapter metadata */
export interface ChapterMeta {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly titleZh: string;
  /** Minimum skill levels required to unlock */
  readonly requiredSkills: Readonly<Partial<Record<SkillDimension, number>>>;
  readonly unlocked: boolean;
  readonly completed: boolean;
  readonly completedAt?: string;
}

/** Chapter data file structure */
export interface ChapterData {
  readonly id: string;
  readonly number: number;
  readonly title: string;
  readonly titleZh: string;
  readonly requiredSkills: Readonly<Partial<Record<SkillDimension, number>>>;
  readonly nodes: readonly DialogueNode[];
  readonly characters: readonly string[];
}

/** Runtime story state (in memory during play) */
export interface StoryState {
  readonly currentChapterId: string;
  readonly currentNodeId: string;
  readonly visitedNodes: readonly string[];
  readonly choicesMade: Readonly<Record<string, number>>;
}

export interface StorySaveSlot {
  readonly id: string;
  readonly chapterId: string;
  readonly chapterNumber: number;
  readonly chapterTitle: string;
  readonly currentNodeId: string;
  readonly previewText: string;
  readonly visitedNodes: readonly string[];
  readonly choicesMade: Readonly<Record<string, number>>;
  readonly savedAt: string;
}
