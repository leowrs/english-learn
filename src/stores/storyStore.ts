import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { StorySaveSlot, StoryState } from '../types/story';
import {
  asBoolean,
  asNonNegativeInteger,
  asString,
  asStringArray,
  createVersionedStorage,
  isRecord,
  uniqueStrings,
} from './persistUtils';

interface StoryStoreState {
  readonly currentChapterId: string;
  readonly currentNodeId: string;
  readonly visitedNodes: readonly string[];
  readonly choicesMade: Readonly<Record<string, number>>;
  readonly isDialogueActive: boolean;
  readonly completedChapters: readonly string[];
  readonly saveSlots: readonly StorySaveSlot[];
}

interface StorySaveMetadata {
  readonly chapterNumber: number;
  readonly chapterTitle: string;
  readonly previewText: string;
  readonly savedAt?: string;
}

interface StoryStoreActions {
  readonly startChapter: (chapterId: string, startNodeId: string) => void;
  readonly advanceToNode: (nodeId: string) => void;
  readonly makeChoice: (nodeId: string, choiceIndex: number, nextNodeId: string) => void;
  readonly syncProgress: (state: StoryState) => void;
  readonly saveToSlot: (slotId: string, metadata: StorySaveMetadata) => void;
  readonly loadSaveSlot: (slotId: string) => void;
  readonly deleteSaveSlot: (slotId: string) => void;
  readonly endDialogue: () => void;
  readonly resetChapter: () => void;
  readonly completeChapter: (chapterId: string) => void;
}

type StoryStore = StoryStoreState & StoryStoreActions;
type StoryPersistedState = StoryStoreState;

const STORY_STORE_VERSION = 2;
const DEFAULT_STORY_STATE: StoryPersistedState = {
  currentChapterId: '',
  currentNodeId: '',
  visitedNodes: [],
  choicesMade: {},
  isDialogueActive: false,
  completedChapters: [],
  saveSlots: [],
};

function normalizeChoicesMade(value: unknown): Readonly<Record<string, number>> {
  if (!isRecord(value)) {
    return {};
  }

  return Object.fromEntries(
    Object.entries(value)
      .filter(([, choiceIndex]) => typeof choiceIndex === 'number' && Number.isFinite(choiceIndex))
      .map(([nodeId, choiceIndex]) => [nodeId, asNonNegativeInteger(choiceIndex, 0)]),
  );
}

function normalizeStoryPersistedState(value: unknown): StoryPersistedState {
  if (!isRecord(value)) {
    return DEFAULT_STORY_STATE;
  }

  return {
    currentChapterId: asString(value.currentChapterId, DEFAULT_STORY_STATE.currentChapterId),
    currentNodeId: asString(value.currentNodeId, DEFAULT_STORY_STATE.currentNodeId),
    visitedNodes: uniqueStrings(asStringArray(value.visitedNodes)),
    choicesMade: normalizeChoicesMade(value.choicesMade),
    isDialogueActive: asBoolean(value.isDialogueActive, DEFAULT_STORY_STATE.isDialogueActive),
    completedChapters: uniqueStrings(asStringArray(value.completedChapters)),
    saveSlots: normalizeSaveSlots(value.saveSlots),
  };
}

function normalizeSaveSlot(value: unknown): StorySaveSlot | null {
  if (!isRecord(value)) {
    return null;
  }

  const id = asString(value.id, '');
  const chapterId = asString(value.chapterId, '');
  const currentNodeId = asString(value.currentNodeId, '');

  if (!id || !chapterId || !currentNodeId) {
    return null;
  }

  return {
    id,
    chapterId,
    chapterNumber: asNonNegativeInteger(value.chapterNumber, 0),
    chapterTitle: asString(value.chapterTitle, ''),
    currentNodeId,
    previewText: asString(value.previewText, ''),
    visitedNodes: uniqueStrings(asStringArray(value.visitedNodes)),
    choicesMade: normalizeChoicesMade(value.choicesMade),
    savedAt: asString(value.savedAt, ''),
  };
}

function normalizeSaveSlots(value: unknown): readonly StorySaveSlot[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const deduped = new Map<string, StorySaveSlot>();
  for (const slot of value) {
    const normalizedSlot = normalizeSaveSlot(slot);
    if (!normalizedSlot) {
      continue;
    }
    deduped.set(normalizedSlot.id, normalizedSlot);
  }

  return [...deduped.values()].sort((left, right) => left.id.localeCompare(right.id));
}

function buildSaveSlot(
  state: StoryPersistedState,
  slotId: string,
  metadata: StorySaveMetadata,
): StorySaveSlot | null {
  if (!state.currentChapterId || !state.currentNodeId) {
    return null;
  }

  return {
    id: slotId,
    chapterId: state.currentChapterId,
    chapterNumber: metadata.chapterNumber,
    chapterTitle: metadata.chapterTitle,
    currentNodeId: state.currentNodeId,
    previewText: metadata.previewText,
    visitedNodes: [...state.visitedNodes],
    choicesMade: { ...state.choicesMade },
    savedAt: metadata.savedAt ?? new Date().toISOString(),
  };
}

function mergeStoryState(persistedState: unknown, currentState: StoryStore): StoryStore {
  return {
    ...currentState,
    ...normalizeStoryPersistedState(persistedState),
  };
}

export const useStoryStore = create<StoryStoreState & StoryStoreActions>()(
  persist(
    (set) => ({
      ...DEFAULT_STORY_STATE,

      startChapter: (chapterId, startNodeId) =>
        set({
          currentChapterId: chapterId,
          currentNodeId: startNodeId,
          visitedNodes: [startNodeId],
          choicesMade: {},
          isDialogueActive: true,
        }),

      advanceToNode: (nodeId) =>
        set((state) => ({
          currentNodeId: nodeId,
          visitedNodes: state.visitedNodes.includes(nodeId)
            ? state.visitedNodes
            : [...state.visitedNodes, nodeId],
        })),

      makeChoice: (nodeId, choiceIndex, nextNodeId) =>
        set((state) => ({
          currentNodeId: nextNodeId,
          visitedNodes: state.visitedNodes.includes(nextNodeId)
            ? state.visitedNodes
            : [...state.visitedNodes, nextNodeId],
          choicesMade: { ...state.choicesMade, [nodeId]: choiceIndex },
        })),

      syncProgress: (progress) =>
        set({
          currentChapterId: progress.currentChapterId,
          currentNodeId: progress.currentNodeId,
          visitedNodes: [...progress.visitedNodes],
          choicesMade: { ...progress.choicesMade },
          isDialogueActive: true,
        }),

      saveToSlot: (slotId, metadata) =>
        set((state) => {
          const slot = buildSaveSlot(state, slotId, metadata);
          if (!slot) {
            return {};
          }

          return {
            saveSlots: normalizeSaveSlots([
              ...state.saveSlots.filter((existingSlot) => existingSlot.id !== slotId),
              slot,
            ]),
          };
        }),

      loadSaveSlot: (slotId) =>
        set((state) => {
          const slot = state.saveSlots.find((entry) => entry.id === slotId);
          if (!slot) {
            return {};
          }

          return {
            currentChapterId: slot.chapterId,
            currentNodeId: slot.currentNodeId,
            visitedNodes: [...slot.visitedNodes],
            choicesMade: { ...slot.choicesMade },
            isDialogueActive: true,
          };
        }),

      deleteSaveSlot: (slotId) =>
        set((state) => ({
          saveSlots: state.saveSlots.filter((slot) => slot.id !== slotId),
        })),

      endDialogue: () => set({ isDialogueActive: false }),

      resetChapter: () =>
        set({
          currentNodeId: '',
          visitedNodes: [],
          choicesMade: {},
          isDialogueActive: false,
        }),

      completeChapter: (chapterId) =>
        set((state) => ({
          completedChapters: state.completedChapters.includes(chapterId)
            ? state.completedChapters
            : [...state.completedChapters, chapterId],
        })),
    }),
    {
      name: 'wkc-story-store',
      version: STORY_STORE_VERSION,
      storage: createVersionedStorage<StoryPersistedState>(),
      migrate: (persistedState) => normalizeStoryPersistedState(persistedState),
      merge: (persistedState, currentState) => mergeStoryState(persistedState, currentState),
    },
  ),
);
