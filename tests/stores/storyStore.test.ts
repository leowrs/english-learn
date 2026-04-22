import { beforeEach, describe, expect, it } from 'vitest';
import { useStoryStore } from '../../src/stores/storyStore';

type StoryPersistedState = {
  readonly currentChapterId: string;
  readonly currentNodeId: string;
  readonly visitedNodes: readonly string[];
  readonly choicesMade: Readonly<Record<string, number>>;
  readonly isDialogueActive: boolean;
  readonly completedChapters: readonly string[];
  readonly saveSlots: readonly {
    readonly id: string;
    readonly chapterId: string;
    readonly chapterTitle: string;
  }[];
};

const initialState = useStoryStore.getState();

function resetStoryStore(): void {
  useStoryStore.setState({
    currentChapterId: initialState.currentChapterId,
    currentNodeId: '',
    visitedNodes: [],
    choicesMade: {},
    isDialogueActive: false,
    completedChapters: [],
    saveSlots: [],
  });
}

function readPersistedStoryState(): StoryPersistedState {
  const raw = localStorage.getItem('wkc-story-store');
  expect(raw).not.toBeNull();

  const parsed = JSON.parse(raw ?? 'null') as {
    readonly state?: StoryPersistedState;
  } | null;

  expect(parsed?.state).toBeDefined();
  return parsed!.state!;
}

beforeEach(() => {
  resetStoryStore();
  localStorage.clear();
});

describe('useStoryStore', () => {
  it('tracks chapter progress, visited nodes, and choices', () => {
    const store = useStoryStore.getState();

    store.startChapter('chapter-01', 'start');
    store.advanceToNode('middle');
    store.advanceToNode('middle');
    store.makeChoice('middle', 2, 'branch-a');
    store.endDialogue();

    const state = useStoryStore.getState();
    expect(state.currentChapterId).toBe('chapter-01');
    expect(state.currentNodeId).toBe('branch-a');
    expect(state.visitedNodes).toEqual(['start', 'middle', 'branch-a']);
    expect(state.choicesMade).toEqual({ middle: 2 });
    expect(state.isDialogueActive).toBe(false);
  });

  it('resets current chapter state without erasing completed chapters', () => {
    const store = useStoryStore.getState();

    store.startChapter('chapter-02', 'intro');
    store.completeChapter('chapter-02');
    store.resetChapter();

    const state = useStoryStore.getState();
    expect(state.currentChapterId).toBe('chapter-02');
    expect(state.currentNodeId).toBe('');
    expect(state.visitedNodes).toEqual([]);
    expect(state.choicesMade).toEqual({});
    expect(state.isDialogueActive).toBe(false);
    expect(state.completedChapters).toEqual(['chapter-02']);
  });

  it('deduplicates completed chapters and persists the state', () => {
    const store = useStoryStore.getState();

    store.completeChapter('chapter-03');
    store.completeChapter('chapter-03');

    const state = useStoryStore.getState();
    expect(state.completedChapters).toEqual(['chapter-03']);

    const persisted = readPersistedStoryState();
    expect(persisted.completedChapters).toEqual(['chapter-03']);
  });

  it('saves, loads, and deletes manual story slots', () => {
    const store = useStoryStore.getState();

    store.startChapter('chapter-01', 'start');
    store.makeChoice('start', 0, 'branch-a');
    store.saveToSlot('slot-1', {
      chapterNumber: 1,
      chapterTitle: 'The First Word',
      previewText: 'You chose path A.',
      savedAt: '2026-04-22T10:30:00.000Z',
    });

    store.startChapter('chapter-02', 'intro');

    expect(useStoryStore.getState().saveSlots).toEqual([
      expect.objectContaining({
        id: 'slot-1',
        chapterId: 'chapter-01',
        chapterTitle: 'The First Word',
        currentNodeId: 'branch-a',
        previewText: 'You chose path A.',
      }),
    ]);

    store.loadSaveSlot('slot-1');

    expect(useStoryStore.getState()).toMatchObject({
      currentChapterId: 'chapter-01',
      currentNodeId: 'branch-a',
      visitedNodes: ['start', 'branch-a'],
      choicesMade: { start: 0 },
      isDialogueActive: true,
    });

    store.deleteSaveSlot('slot-1');
    expect(useStoryStore.getState().saveSlots).toEqual([]);
  });
});
