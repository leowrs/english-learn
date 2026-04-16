import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

interface StoryStoreState {
  readonly currentChapterId: string;
  readonly currentNodeId: string;
  readonly visitedNodes: readonly string[];
  readonly choicesMade: Readonly<Record<string, number>>;
  readonly isDialogueActive: boolean;
  readonly completedChapters: readonly string[];
}

interface StoryStoreActions {
  readonly startChapter: (chapterId: string, startNodeId: string) => void;
  readonly advanceToNode: (nodeId: string) => void;
  readonly makeChoice: (nodeId: string, choiceIndex: number, nextNodeId: string) => void;
  readonly endDialogue: () => void;
  readonly resetChapter: () => void;
  readonly completeChapter: (chapterId: string) => void;
}

export const useStoryStore = create<StoryStoreState & StoryStoreActions>()(
  persist(
  (set) => ({
  currentChapterId: '',
  currentNodeId: '',
  visitedNodes: [],
  choicesMade: {},
  isDialogueActive: false,
  completedChapters: [],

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
      storage: createJSONStorage(() => localStorage),
    },
  ),
);
