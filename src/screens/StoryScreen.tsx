/**
 * StoryScreen — the visual novel gameplay screen.
 * Manages dialogue flow, character display, choices, and challenge triggers.
 * Persists story progress via storyStore and supports background transitions.
 */

import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { Background } from '../components/story/Background';
import { CharacterDisplay, type CharacterSlot } from '../components/story/CharacterDisplay';
import { DialogueBox } from '../components/story/DialogueBox';
import { ChoicePanel } from '../components/story/ChoicePanel';
import {
  createStoryState,
  advanceToNode,
  advanceNext,
  makeChoice,
  type DialogueAdvanceResult,
} from '../systems/dialogue/dialogueEngine';
import { useStoryStore } from '../stores/storyStore';
import { useSrsStore } from '../stores/srsStore';
import { useQuestStore } from '../stores/questStore';
import { playSfx } from '../systems/audio/audioManager';
import { SFX_KEYS } from '../systems/audio/audioKeys';
import { useChallengeSession } from '../hooks/useChallengeSession';
import { useGrammarQuestions, useVocabulary, useClozeQuestions, useListeningQuestions, useReadingPassages, useReadingQuestions } from '../hooks/useContent';
import { GrammarQuiz } from '../components/mini-games/grammar/GrammarQuiz';
import { VocabularyQuiz, type VocabQuizQuestion } from '../components/mini-games/vocabulary/VocabularyQuiz';
import { shuffle } from '../utils/shuffle';
import { ClozeQuiz } from '../components/mini-games/cloze/ClozeQuiz';
import { ListeningQuiz } from '../components/mini-games/listening/ListeningQuiz';
import { ReadingChallenge } from '../components/mini-games/reading/ReadingChallenge';
import type { GrammarAnswerResult } from '../systems/scoring/grammarScorer';
import type { VocabAnswerResult } from '../systems/scoring/vocabScorer';
import type { ClozeAnswerResult } from '../systems/scoring/clozeScorer';
import type { ListeningAnswerResult } from '../systems/scoring/listeningScorer';
import type { ReadingAnswerResult } from '../systems/scoring/readingScorer';
import type { ChapterData, Character, StoryState } from '../types/story';
import type { SkillDimension, SkillProfile } from '../types/game';
import { usePlayerStore, type LearningHistoryEntry } from '../stores/playerStore';
import type { PerformanceRecord } from '../systems/adaptive/difficultyEngine';

export interface StoryScreenProps {
  readonly chapter: ChapterData;
  readonly characters: readonly Character[];
  readonly skills: SkillProfile;
  readonly textSpeed?: number;
  readonly autoPlayDialogue?: boolean;
  readonly onChapterEnd: () => void;
  readonly onBack: () => void;
  readonly onOpenSettings?: () => void;
}

type StoryPhase = 'dialogue' | 'choices' | 'challenge' | 'ended';
const MANUAL_SAVE_SLOTS = [
  { id: 'slot-1', label: 'Slot 1' },
  { id: 'slot-2', label: 'Slot 2' },
  { id: 'slot-3', label: 'Slot 3' },
] as const;

interface StoryResumeState {
  readonly currentChapterId: string;
  readonly currentNodeId: string;
  readonly visitedNodes: readonly string[];
  readonly choicesMade: Readonly<Record<string, number>>;
  readonly isDialogueActive: boolean;
}

function resolveInitialStoryState(
  chapter: ChapterData,
  storyStore: StoryResumeState,
): StoryState | null {
  const defaultStartNodeId = chapter.nodes[0]?.id ?? '';

  if (!defaultStartNodeId) {
    return null;
  }

  if (
    storyStore.isDialogueActive
    && storyStore.currentChapterId === chapter.id
    && storyStore.currentNodeId
  ) {
    const savedNode = chapter.nodes.find((node) => node.id === storyStore.currentNodeId);
    if (savedNode) {
      return {
        currentChapterId: chapter.id,
        currentNodeId: storyStore.currentNodeId,
        visitedNodes: [...storyStore.visitedNodes],
        choicesMade: { ...storyStore.choicesMade },
      };
    }
  }

  return createStoryState(chapter.id, defaultStartNodeId);
}

function resolveBackground(
  nodes: readonly { readonly id: string; readonly background?: string }[],
  startNodeId: string,
): string {
  let background = 'academy-hall';

  for (const node of nodes) {
    if (node.background) {
      background = node.background;
    }
    if (node.id === startNodeId) {
      break;
    }
  }

  return background;
}

const STORY_CHALLENGE_SKILL_MAP: Record<'grammar' | 'reading' | 'vocabulary' | 'cloze' | 'listening', SkillDimension> = {
  grammar: 'grammar',
  reading: 'reading',
  vocabulary: 'lexicon',
  cloze: 'grammar',
  listening: 'hearing',
};

const STORY_CHALLENGE_QUEST_MAP: Partial<Record<'grammar' | 'reading' | 'vocabulary' | 'cloze' | 'listening', 'grammar' | 'reading' | 'vocabulary'>> = {
  grammar: 'grammar',
  reading: 'reading',
  vocabulary: 'vocabulary',
  cloze: 'grammar',
};

export function StoryScreen({
  chapter,
  characters,
  skills,
  textSpeed = 30,
  autoPlayDialogue = false,
  onChapterEnd,
  onBack,
  onOpenSettings,
}: StoryScreenProps) {
  const storyStore = useStoryStore();
  const challengeSession = useChallengeSession();
  const addXp = usePlayerStore((s) => s.addXp);
  const addSkillXp = usePlayerStore((s) => s.addSkillXp);
  const recordPerformance = usePlayerStore((s) => s.recordPerformance);
  const recordLearning = usePlayerStore((s) => s.recordLearning);
  const captureVocabulary = useSrsStore((s) => s.captureVocabulary);
  const progressQuestByType = useQuestStore((s) => s.progressQuestByType);
  const grammarContent = useGrammarQuestions();
  const vocabularyContent = useVocabulary();
  const clozeContent = useClozeQuestions();
  const listeningContent = useListeningQuestions();
  const readingPassages = useReadingPassages();
  const readingQuestions = useReadingQuestions();
  const firstNodeId = chapter.nodes[0]?.id ?? '';
  const initialStoryState = useMemo(
    () => resolveInitialStoryState(chapter, {
      currentChapterId: storyStore.currentChapterId,
      currentNodeId: storyStore.currentNodeId,
      visitedNodes: storyStore.visitedNodes,
      choicesMade: storyStore.choicesMade,
      isDialogueActive: storyStore.isDialogueActive,
    }),
    [
      chapter,
      storyStore.currentChapterId,
      storyStore.currentNodeId,
      storyStore.visitedNodes,
      storyStore.choicesMade,
      storyStore.isDialogueActive,
    ],
  );
  const [currentResult, setCurrentResult] = useState<DialogueAdvanceResult | null>(null);
  const [phase, setPhase] = useState<StoryPhase>('dialogue');
  const [currentBackground, setCurrentBackground] = useState<string>('academy-hall');
  const [storyError, setStoryError] = useState<string | null>(null);
  const [isSavePanelOpen, setIsSavePanelOpen] = useState(false);
  const prevNodeIdRef = useRef<string | undefined>(undefined);
  const initializedStoryRef = useRef<string>('');
  const [isDialogueTextComplete, setIsDialogueTextComplete] = useState(false);

  const characterMap = useMemo(() => {
    const map = new Map<string, Character>();
    for (const c of characters) {
      map.set(c.id, c);
    }
    return map;
  }, [characters]);

  const currentNode = currentResult?.node;
  const currentState = currentResult?.state ?? initialStoryState ?? createStoryState(chapter.id, firstNodeId);

  const initializeStory = useCallback((state: StoryState | null) => {
    prevNodeIdRef.current = undefined;
    setChallengeQuestionIndex(0);
    setChallengeCorrect(0);

    if (!state?.currentNodeId) {
      setCurrentResult(null);
      setPhase('dialogue');
      setCurrentBackground('academy-hall');
      setStoryError('This chapter has no valid opening node.');
      return;
    }

    const initialResult = advanceToNode(chapter, state, state.currentNodeId, skills);

    if (!initialResult) {
      setCurrentResult(null);
      setPhase('dialogue');
      setCurrentBackground(resolveBackground(chapter.nodes, state.currentNodeId));
      setStoryError(`Unable to load the saved story node "${state.currentNodeId}".`);
      return;
    }

    setCurrentResult(initialResult);
    setPhase(initialResult.availableChoices.length > 0 ? 'choices' : 'dialogue');
    setCurrentBackground(resolveBackground(chapter.nodes, state.currentNodeId));
    setIsDialogueTextComplete(false);
    setStoryError(null);
  }, [chapter, skills]);

  useEffect(() => {
    const initializationKey = `${chapter.id}:${initialStoryState?.currentNodeId ?? ''}:${initialStoryState?.visitedNodes.length ?? 0}:${Object.keys(initialStoryState?.choicesMade ?? {}).length}`;

    if (currentResult?.state.currentChapterId === chapter.id) {
      initializedStoryRef.current = initializationKey;
      return;
    }

    if (storyError && initializedStoryRef.current === initializationKey) {
      return;
    }

    initializedStoryRef.current = initializationKey;
    initializeStory(initialStoryState);
  }, [chapter.id, currentResult?.state.currentChapterId, initialStoryState, storyError, initializeStory]);

  const recordChallengeProgress = useCallback(({
    type,
    isCorrect,
    score,
    difficulty,
    tags = [],
  }: {
    readonly type: 'grammar' | 'reading' | 'vocabulary' | 'cloze' | 'listening';
    readonly isCorrect: boolean;
    readonly score: number;
    readonly difficulty: number;
    readonly tags?: readonly string[];
  }) => {
    const performanceRecord: PerformanceRecord = {
      isCorrect,
      difficulty,
      timestamp: Date.now(),
      tags: [...tags],
    };
    recordPerformance(performanceRecord);

    const today = new Date().toISOString().split('T')[0]!;
    const learningEntry: LearningHistoryEntry = {
      date: today,
      type,
      correct: isCorrect,
      tags: [...tags],
      difficulty,
      score,
    };
    recordLearning(learningEntry);

    if (score > 0) {
      addXp(score);
      addSkillXp(STORY_CHALLENGE_SKILL_MAP[type], Math.max(1, Math.ceil(score / 2)));
    }

    const questType = STORY_CHALLENGE_QUEST_MAP[type];
    if (questType) {
      const questReward = progressQuestByType(questType, 1);
      if (questReward > 0) {
        addXp(questReward);
      }
    }
  }, [addSkillXp, addXp, recordLearning, recordPerformance, progressQuestByType]);

  // Update background when node changes
  useEffect(() => {
    if (currentNode?.background) {
      setCurrentBackground(currentNode.background);
    }
  }, [currentNode]);

  useEffect(() => {
    if (phase === 'dialogue') {
      setIsDialogueTextComplete(false);
    }
  }, [currentNode?.id, phase]);

  // Persist the full dialogue state so chapter resume can restore choices and visits.
  useEffect(() => {
    const nodeId = currentNode?.id;
    if (currentResult && phase !== 'ended' && nodeId && nodeId !== prevNodeIdRef.current) {
      prevNodeIdRef.current = nodeId;
      storyStore.syncProgress(currentResult.state);
    }
  }, [currentNode, currentResult, phase, storyStore]);

  const speakingCharacter = currentNode?.characterId
    ? characterMap.get(currentNode.characterId)
    : undefined;

  const activeCharacters: readonly CharacterSlot[] = useMemo(() => {
    if (!currentNode?.characterId) return [];
    const char = characterMap.get(currentNode.characterId);
    if (!char) return [];

    const expression = currentNode.expression ?? 'default';
    const portraitUrl = char.portraits[expression] ?? '';
    const defaultPortraitUrl = char.portraits['default'] ?? '';

    return [{
      characterId: char.id,
      expression,
      portraitUrl,
      defaultPortraitUrl,
      position: 'center' as const,
      isSpeaking: true,
    }];
  }, [currentNode, characterMap]);

  const challengeVocabEntries = useMemo(() => {
    if (vocabularyContent.data.length < 4) return [];
    return shuffle(vocabularyContent.data).slice(0, 5);
  }, [vocabularyContent.data]);

  const chapterVocabularyEntries = useMemo(
    () => vocabularyContent.data.filter((entry) => entry.chapterIds.includes(chapter.id)),
    [chapter.id, vocabularyContent.data],
  );

  const handleAdvance = useCallback(() => {
    if (!currentResult) return;

    if (currentResult.isEnd) {
      setPhase('ended');
      playSfx(SFX_KEYS.LEVEL_UP);
      storyStore.endDialogue();
      storyStore.completeChapter(chapter.id);
      if (chapterVocabularyEntries.length > 0) {
        captureVocabulary(chapterVocabularyEntries, {
          type: 'story',
          chapterId: chapter.id,
          label: chapter.title,
        });
      }
      const questReward = progressQuestByType('story', 1);
      if (questReward > 0) {
        addXp(questReward);
      }
      return;
    }

    if (currentResult.challengeTriggered && currentNode?.triggerChallenge) {
      const { type, challengeId } = currentNode.triggerChallenge;
      playSfx(SFX_KEYS.CHALLENGE_START);
      challengeSession.startChallenge(type, challengeId ?? '');
      if (type === 'vocabulary' && challengeVocabEntries.length > 0) {
        captureVocabulary(challengeVocabEntries, {
          type: 'story',
          chapterId: chapter.id,
          ...(challengeId ? { challengeId } : {}),
          label: chapter.title,
        });
      }
      setPhase('challenge');
      return;
    }

    if (currentResult.availableChoices.length > 0) {
      setPhase('choices');
      return;
    }

    const nextResult = advanceNext(chapter, currentState, skills);
    if (nextResult) {
      playSfx(SFX_KEYS.PAGE_TURN);
      setCurrentResult(nextResult);
      setPhase(nextResult.availableChoices.length > 0 ? 'choices' : 'dialogue');
    }
  }, [
    addXp,
    captureVocabulary,
    challengeSession,
    challengeVocabEntries,
    chapter,
    chapterVocabularyEntries,
    currentNode,
    currentResult,
    currentState,
    progressQuestByType,
    skills,
    storyStore,
  ]);

  const handleChoice = useCallback((index: number) => {
    const nextResult = makeChoice(chapter, currentState, index, skills);
    if (nextResult) {
      setCurrentResult(nextResult);
      setPhase(nextResult.availableChoices.length > 0 ? 'choices' : 'dialogue');
    }
  }, [chapter, currentState, skills]);

  useEffect(() => {
    if (!autoPlayDialogue || phase !== 'dialogue' || !isDialogueTextComplete) {
      return undefined;
    }

    const timeout = window.setTimeout(() => {
      handleAdvance();
    }, 900);

    return () => window.clearTimeout(timeout);
  }, [autoPlayDialogue, phase, isDialogueTextComplete, handleAdvance]);

  // Inline challenge: pick up to 5 questions for the mini-game
  const [challengeQuestionIndex, setChallengeQuestionIndex] = useState(0);
  const challengeQuestions = useMemo(() => {
    if (grammarContent.data.length === 0) return [];
    const shuffled = shuffle(grammarContent.data);
    return shuffled.slice(0, 5);
  }, [grammarContent.data]);

  // Build vocab quiz questions for inline challenges
  const challengeVocabQuestions = useMemo((): readonly VocabQuizQuestion[] => {
    if (challengeVocabEntries.length === 0) return [];
    return challengeVocabEntries.map((entry) => {
      const others = vocabularyContent.data.filter((e) => e.id !== entry.id);
      const shuffledOthers = shuffle(others).slice(0, 3);
      const options = [entry.definitionZh, ...shuffledOthers.map((o) => o.definitionZh)];
      const indexed = options.map((opt, i) => ({ opt, isCorrect: i === 0 }));
      const shuffledOptions = shuffle(indexed);
      const finalOptions = shuffledOptions.map((o) => o.opt);
      return {
        id: entry.id,
        prompt: entry.word,
        options: finalOptions as unknown as readonly [string, string, string, string],
        correctIndex: shuffledOptions.findIndex((o) => o.isCorrect) as 0 | 1 | 2 | 3,
        difficulty: entry.difficulty,
        mode: 'word-to-def' as const,
      };
    });
  }, [challengeVocabEntries, vocabularyContent.data]);

  // Pick cloze questions for inline challenges
  const challengeClozeQuestions = useMemo(() => {
    if (clozeContent.data.length === 0) return [];
    const shuffled = shuffle(clozeContent.data);
    return shuffled.slice(0, 5);
  }, [clozeContent.data]);

  // Pick listening questions for inline challenges
  const challengeListeningQuestions = useMemo(() => {
    if (listeningContent.data.length === 0) return [];
    const shuffled = shuffle(listeningContent.data);
    return shuffled.slice(0, 5);
  }, [listeningContent.data]);

  // Pick a reading passage + its questions for inline challenges
  const challengeReadingData = useMemo(() => {
    if (readingPassages.data.length === 0 || readingQuestions.data.length === 0) {
      return { passage: null, questions: [] as typeof readingQuestions.data };
    }
    const passage = shuffle(readingPassages.data)[0]!;
    const matching = readingQuestions.data.filter((q) => q.passageId === passage.id);
    return { passage, questions: matching };
  }, [readingPassages.data, readingQuestions.data]);

  // Determine challenge type from current node
  const currentChallengeType = useMemo(() => {
    if (!currentNode?.triggerChallenge) return 'grammar';
    return currentNode.triggerChallenge.type;
  }, [currentNode]);

  const [challengeCorrect, setChallengeCorrect] = useState(0);

  const handleChallengeAnswer = useCallback((result: GrammarAnswerResult | VocabAnswerResult | ClozeAnswerResult | ListeningAnswerResult) => {
    const currentChallengeQuestion = currentChallengeType === 'vocabulary'
      ? challengeVocabQuestions[challengeQuestionIndex]
      : currentChallengeType === 'cloze'
        ? challengeClozeQuestions[challengeQuestionIndex]
        : currentChallengeType === 'listening'
          ? challengeListeningQuestions[challengeQuestionIndex]
          : challengeQuestions[challengeQuestionIndex];

    if (currentChallengeQuestion) {
      recordChallengeProgress({
        type: currentChallengeType,
        isCorrect: result.isCorrect,
        score: result.score,
        difficulty: currentChallengeQuestion.difficulty,
        tags: 'tags' in currentChallengeQuestion ? currentChallengeQuestion.tags : [],
      });
    }

    const newCorrect = result.isCorrect ? challengeCorrect + 1 : challengeCorrect;
    setChallengeCorrect(newCorrect);
    playSfx(result.isCorrect ? SFX_KEYS.CORRECT : SFX_KEYS.INCORRECT);

    const totalQuestions = currentChallengeType === 'vocabulary'
      ? challengeVocabQuestions.length
      : currentChallengeType === 'cloze'
        ? challengeClozeQuestions.length
        : currentChallengeType === 'listening'
          ? challengeListeningQuestions.length
          : challengeQuestions.length;

    if (challengeQuestionIndex + 1 >= totalQuestions) {
      playSfx(SFX_KEYS.CHALLENGE_COMPLETE);
      challengeSession.completeChallenge(newCorrect, totalQuestions);
    } else {
      setChallengeQuestionIndex((prev) => prev + 1);
    }
  }, [challengeCorrect, challengeQuestionIndex, challengeQuestions, challengeQuestions.length, challengeVocabQuestions, challengeVocabQuestions.length, challengeClozeQuestions, challengeClozeQuestions.length, challengeListeningQuestions, challengeListeningQuestions.length, currentChallengeType, challengeSession, recordChallengeProgress]);

  const handleDismissChallenge = useCallback(() => {
    challengeSession.dismissChallenge();
    setChallengeQuestionIndex(0);
    setChallengeCorrect(0);
    // Advance to next node after challenge
    const nextResult = advanceNext(chapter, currentState, skills);
    if (nextResult) {
      setCurrentResult(nextResult);
      setPhase(nextResult.availableChoices.length > 0 ? 'choices' : 'dialogue');
    } else {
      setPhase('dialogue');
    }
  }, [challengeSession, chapter, currentState, skills]);

  // Reading challenge completes all at once with an array of results
  const handleReadingComplete = useCallback((results: readonly ReadingAnswerResult[]) => {
    const correct = results.filter((r) => r.isCorrect).length;
    const total = results.length;
    results.forEach((result, index) => {
      const question = challengeReadingData.questions[index];
      recordChallengeProgress({
        type: 'reading',
        isCorrect: result.isCorrect,
        score: result.score,
        difficulty: challengeReadingData.passage?.difficulty ?? 1,
        tags: question ? [question.questionType] : [],
      });
    });
    setChallengeCorrect(correct);
    playSfx(SFX_KEYS.CHALLENGE_COMPLETE);
    challengeSession.completeChallenge(correct, total);
  }, [challengeReadingData.passage?.difficulty, challengeReadingData.questions, challengeSession, recordChallengeProgress]);

  const handleSaveAndExit = useCallback(() => {
    if (currentResult) {
      storyStore.syncProgress(currentResult.state);
    }
    setIsSavePanelOpen(false);
    onBack();
  }, [currentResult, onBack, storyStore]);

  const handleSaveToSlot = useCallback((slotId: string) => {
    if (currentResult) {
      storyStore.syncProgress(currentResult.state);
    }

    storyStore.saveToSlot(slotId, {
      chapterNumber: chapter.number,
      chapterTitle: chapter.title,
      previewText: currentNode?.text ?? '',
    });
    setIsSavePanelOpen(false);
  }, [chapter.number, chapter.title, currentNode?.text, currentResult, storyStore]);

  // Keyboard navigation: Space/Enter to advance dialogue, Escape to go back
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't handle Escape during challenge — let the challenge UI handle it
      if (e.key === 'Escape' && phase !== 'challenge') {
        e.preventDefault();
        handleSaveAndExit();
        return;
      }
      if (phase === 'dialogue' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, handleAdvance, handleSaveAndExit]);

  const handleRestartChapter = useCallback(() => {
    storyStore.resetChapter();
    const restartState = firstNodeId ? createStoryState(chapter.id, firstNodeId) : null;
    initializedStoryRef.current = `${chapter.id}:${firstNodeId}:1:0`;
    initializeStory(restartState);
  }, [storyStore, initializeStory, chapter.id, firstNodeId]);

  if (storyError || !currentNode) {
    return (
      <div
        className="w-full h-full flex items-center justify-center px-6"
        style={{ backgroundColor: 'var(--color-academy-bg)' }}
        data-testid="story-load-error"
      >
        <div
          className="max-w-md rounded-xl p-6 text-center"
          style={{
            backgroundColor: 'var(--color-academy-surface)',
            border: '1px solid rgba(226, 179, 64, 0.2)',
          }}
        >
          <h2
            className="text-xl font-bold mb-3"
            style={{ color: 'var(--color-academy-primary)' }}
          >
            Unable to Load Chapter
          </h2>
          <p
            className="text-sm mb-5"
            style={{ color: 'var(--color-academy-muted)' }}
          >
            {storyError ?? 'The story could not be initialized from the saved progress.'}
          </p>
          <div className="flex justify-center gap-3">
            <button
              className="px-4 py-2 rounded-lg cursor-pointer"
              style={{
                backgroundColor: 'var(--color-academy-primary)',
                color: 'var(--color-academy-bg)',
              }}
              onClick={handleRestartChapter}
            >
              Restart Chapter
            </button>
            <button
              className="px-4 py-2 rounded-lg cursor-pointer"
              style={{
                backgroundColor: 'var(--color-academy-secondary)',
                color: 'var(--color-academy-text)',
              }}
              onClick={onBack}
            >
              Back to Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative overflow-hidden">
      <Background imageUrl={currentBackground} />

      <CharacterDisplay characters={activeCharacters} />

      <div className="absolute top-4 left-4 right-4 z-50 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            className="px-3 py-1 rounded text-sm cursor-pointer"
            style={{
              backgroundColor: 'rgba(26, 26, 46, 0.8)',
              color: 'var(--color-academy-muted)',
              border: '1px solid rgba(100, 100, 100, 0.3)',
            }}
            onClick={() => setIsSavePanelOpen((currentValue) => !currentValue)}
          >
            Save Slot
          </button>
          <button
            className="px-3 py-1 rounded text-sm cursor-pointer"
            style={{
              backgroundColor: 'rgba(26, 26, 46, 0.8)',
              color: 'var(--color-academy-muted)',
              border: '1px solid rgba(100, 100, 100, 0.3)',
            }}
            onClick={handleSaveAndExit}
          >
            Save & Exit
          </button>
        </div>
        {onOpenSettings && (
          <button
            className="px-3 py-1 rounded text-sm cursor-pointer"
            style={{
              backgroundColor: 'rgba(26, 26, 46, 0.8)',
              color: 'var(--color-academy-muted)',
              border: '1px solid rgba(100, 100, 100, 0.3)',
            }}
            onClick={onOpenSettings}
          >
            Settings
          </button>
        )}
      </div>

      {isSavePanelOpen && (
        <div
          className="absolute top-16 left-4 z-50 w-80 rounded-xl p-3 flex flex-col gap-2"
          style={{
            backgroundColor: 'rgba(26, 26, 46, 0.94)',
            border: '1px solid rgba(226, 179, 64, 0.25)',
          }}
        >
          <div className="text-xs uppercase tracking-wider" style={{ color: 'var(--color-academy-primary)' }}>
            Manual Saves
          </div>
          {MANUAL_SAVE_SLOTS.map((slot) => {
            const existingSlot = storyStore.saveSlots.find((entry) => entry.id === slot.id);

            return (
              <button
                key={slot.id}
                type="button"
                className="rounded-lg px-3 py-3 text-left cursor-pointer"
                style={{
                  backgroundColor: 'rgba(15, 52, 96, 0.35)',
                  border: '1px solid rgba(100, 100, 100, 0.25)',
                }}
                onClick={() => handleSaveToSlot(slot.id)}
              >
                <div className="font-semibold" style={{ color: 'var(--color-academy-text)' }}>
                  {`Save to ${slot.label}`}
                </div>
                <div className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
                  {existingSlot
                    ? `Overwrite ${existingSlot.chapterTitle} @ ${existingSlot.currentNodeId}`
                    : 'Empty slot'}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {phase === 'dialogue' && (
        <DialogueBox
          characterName={speakingCharacter?.name}
          text={currentNode.text}
          textSpeed={textSpeed}
          onTextComplete={() => setIsDialogueTextComplete(true)}
          onAdvance={handleAdvance}
          isLastNode={currentResult?.isEnd}
        />
      )}

      {phase === 'choices' && currentResult && (
        <ChoicePanel
          choices={currentResult.availableChoices}
          skills={skills}
          onChoose={handleChoice}
        />
      )}

      {phase === 'ended' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-50">
          <div className="text-center max-w-lg px-8">
            {chapter.id === 'chapter-08' ? (
              <>
                <h2 className="text-4xl font-bold mb-2 text-amber-300">
                  The End
                </h2>
                <p className="text-lg text-gray-300 mb-2 italic">
                  {currentNode?.text ?? ''}
                </p>
                <div className="mt-6 text-sm text-gray-500 space-y-1">
                  <p>The Word Keeper&apos;s Chronicle</p>
                  <p className="text-xs">Created with love for language learners</p>
                </div>
                <button
                  className="mt-8 px-6 py-3 rounded-lg cursor-pointer"
                  style={{
                    backgroundColor: 'var(--color-academy-primary)',
                    color: 'var(--color-academy-bg)',
                  }}
                  onClick={onChapterEnd}
                >
                  Return to Menu
                </button>
              </>
            ) : (
              <>
                <h2 className="text-3xl font-bold mb-4"
                    style={{ color: 'var(--color-academy-primary)' }}>
                  Chapter Complete
                </h2>
                {chapterVocabularyEntries.length > 0 && (
                  <div className="mb-5 text-left rounded-xl p-4"
                       style={{ backgroundColor: 'rgba(15, 52, 96, 0.55)' }}>
                    <h3 className="text-sm font-semibold mb-3"
                        style={{ color: 'var(--color-academy-primary)' }}>
                      Target Words
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {chapterVocabularyEntries.slice(0, 12).map((entry) => (
                        <div key={entry.id} className="text-sm">
                          <span className="font-semibold text-gray-100">{entry.word}</span>
                          <span className="text-gray-400"> - {entry.definitionZh}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <button
                  className="px-6 py-3 rounded-lg cursor-pointer"
                  style={{
                    backgroundColor: 'var(--color-academy-primary)',
                    color: 'var(--color-academy-bg)',
                  }}
                  onClick={onChapterEnd}
                >
                  Return to Menu
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {phase === 'challenge' && (
        <div className="absolute inset-0 z-40 flex flex-col bg-black/80">
          {challengeSession.session.phase === 'active' && (() => {
            const challengeType = currentChallengeType;

            // Reading uses a different flow — entire passage at once
            if (challengeType === 'reading' && challengeReadingData.passage && challengeReadingData.questions.length > 0) {
              return (
                <div className="flex-1 overflow-y-auto"
                     style={{ backgroundColor: 'var(--color-academy-bg)' }}>
                  <ReadingChallenge
                    passage={challengeReadingData.passage}
                    questions={challengeReadingData.questions}
                    onComplete={handleReadingComplete}
                  />
                </div>
              );
            }

            const totalQuestions = challengeType === 'vocabulary'
              ? challengeVocabQuestions.length
              : challengeType === 'cloze'
                ? challengeClozeQuestions.length
                : challengeType === 'listening'
                  ? challengeListeningQuestions.length
                  : challengeQuestions.length;

            if (totalQuestions === 0) {
              return (
                <div className="flex-1 flex items-center justify-center">
                  <p style={{ color: 'var(--color-academy-muted)' }}>No questions available</p>
                </div>
              );
            }

            return (
              <div className="flex-1 flex flex-col overflow-hidden">
                <div className="flex items-center gap-3 px-6 py-3"
                     style={{ borderBottom: '1px solid var(--color-academy-secondary)' }}>
                  <span className="text-sm font-semibold"
                        style={{ color: 'var(--color-academy-primary)' }}>
                    Story Challenge
                  </span>
                  <div className="flex-1 flex gap-1">
                    {Array.from({ length: totalQuestions }).map((_, i) => (
                      <div key={i} className="h-1 flex-1 rounded-full"
                           style={{
                             backgroundColor: i < challengeQuestionIndex
                               ? 'var(--color-academy-success)'
                               : i === challengeQuestionIndex
                                 ? 'var(--color-academy-primary)'
                                 : 'var(--color-academy-secondary)',
                           }} />
                    ))}
                  </div>
                  <span className="text-xs" style={{ color: 'var(--color-academy-muted)' }}>
                    {challengeQuestionIndex + 1}/{totalQuestions}
                  </span>
                </div>
                <div className="flex-1 overflow-y-auto"
                     style={{ backgroundColor: 'var(--color-academy-bg)' }}>
                  {challengeType === 'grammar' && challengeQuestions[challengeQuestionIndex] && (
                    <GrammarQuiz
                      key={challengeQuestions[challengeQuestionIndex]!.id}
                      question={challengeQuestions[challengeQuestionIndex]!}
                      onComplete={handleChallengeAnswer}
                    />
                  )}
                  {challengeType === 'vocabulary' && challengeVocabQuestions[challengeQuestionIndex] && (
                    <VocabularyQuiz
                      key={challengeVocabQuestions[challengeQuestionIndex]!.id}
                      question={challengeVocabQuestions[challengeQuestionIndex]!}
                      onComplete={handleChallengeAnswer}
                    />
                  )}
                  {challengeType === 'cloze' && challengeClozeQuestions[challengeQuestionIndex] && (
                    <ClozeQuiz
                      key={challengeClozeQuestions[challengeQuestionIndex]!.id}
                      question={challengeClozeQuestions[challengeQuestionIndex]!}
                      onComplete={handleChallengeAnswer}
                    />
                  )}
                  {challengeType === 'listening' && challengeListeningQuestions[challengeQuestionIndex] && (
                    <ListeningQuiz
                      key={challengeListeningQuestions[challengeQuestionIndex]!.id}
                      question={challengeListeningQuestions[challengeQuestionIndex]!}
                      onComplete={handleChallengeAnswer}
                    />
                  )}
                </div>
              </div>
            );
          })()}
          {challengeSession.session.phase === 'complete' && (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center p-8 rounded-xl"
                   style={{ backgroundColor: 'var(--color-academy-surface)' }}>
                <h2 className="text-2xl font-bold mb-2"
                    style={{ color: 'var(--color-academy-primary)' }}>
                  Challenge Complete!
                </h2>
                <p className="text-lg mb-4" style={{ color: 'var(--color-academy-text)' }}>
                  Score: {challengeSession.session.score}/{challengeSession.session.totalQuestions}
                </p>
                <button
                  className="px-6 py-3 rounded-lg cursor-pointer font-medium"
                  style={{
                    backgroundColor: 'var(--color-academy-primary)',
                    color: 'var(--color-academy-bg)',
                  }}
                  onClick={handleDismissChallenge}
                >
                  Continue Story
                </button>
              </div>
            </div>
          )}
          {challengeSession.session.phase === 'idle' && (
            <div className="flex-1 flex items-center justify-center">
              <p style={{ color: 'var(--color-academy-muted)' }}>
                Loading challenge...
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
