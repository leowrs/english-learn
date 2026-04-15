import { create } from 'zustand';

interface StoryStoreState {
  readonly currentChapterId: string;
  readonly currentNodeId: string;
  readonly visitedNodes: ReadonlySet<string>;
  readonly choicesMade: Readonly<Record<string, number>>;
  readonly isDialogueActive: boolean;
}

interface StoryStoreActions {
  readonly startChapter: (chapterId: string, startNodeId: string) => void;
  readonly advanceToNode: (nodeId: string) => void;
  readonly makeChoice: (nodeId: string, choiceIndex: number, nextNodeId: string) => void;
  readonly endDialogue: () => void;
  readonly resetChapter: () => void;
}

export const useStoryStore = create<StoryStoreState & StoryStoreActions>()((set) => ({
  currentChapterId: '',
  currentNodeId: '',
  visitedNodes: new Set<string>(),
  choicesMade: {},
  isDialogueActive: false,

  startChapter: (chapterId, startNodeId) =>
    set({
      currentChapterId: chapterId,
      currentNodeId: startNodeId,
      visitedNodes: new Set([startNodeId]),
      choicesMade: {},
      isDialogueActive: true,
    }),

  advanceToNode: (nodeId) =>
    set((state) => ({
      currentNodeId: nodeId,
      visitedNodes: new Set([...state.visitedNodes, nodeId]),
    })),

  makeChoice: (nodeId, choiceIndex, nextNodeId) =>
    set((state) => ({
      currentNodeId: nextNodeId,
      visitedNodes: new Set([...state.visitedNodes, nextNodeId]),
      choicesMade: { ...state.choicesMade, [nodeId]: choiceIndex },
    })),

  endDialogue: () => set({ isDialogueActive: false }),

  resetChapter: () =>
    set({
      currentNodeId: '',
      visitedNodes: new Set<string>(),
      choicesMade: {},
      isDialogueActive: false,
    }),
}));
