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
import type { ChapterData, Character } from '../types/story';
import type { SkillProfile } from '../types/game';

export interface StoryScreenProps {
  readonly chapter: ChapterData;
  readonly characters: readonly Character[];
  readonly skills: SkillProfile;
  readonly textSpeed?: number;
  readonly onChapterEnd: () => void;
  readonly onChallengeTriggered: (type: string, challengeId: string) => void;
  readonly onBack: () => void;
}

type StoryPhase = 'dialogue' | 'choices' | 'challenge' | 'ended';

export function StoryScreen({
  chapter,
  characters,
  skills,
  textSpeed = 30,
  onChapterEnd,
  onChallengeTriggered,
  onBack,
}: StoryScreenProps) {
  const storyStore = useStoryStore();
  const firstNodeId = chapter.nodes[0]?.id ?? '';

  // Resume from saved progress or start fresh
  const startNodeId = useMemo(() => {
    if (storyStore.currentChapterId === chapter.id && storyStore.currentNodeId) {
      const savedNode = chapter.nodes.find((n) => n.id === storyStore.currentNodeId);
      if (savedNode) return storyStore.currentNodeId;
    }
    return firstNodeId;
  }, [chapter.id, chapter.nodes, storyStore.currentChapterId, storyStore.currentNodeId, firstNodeId]);

  const initialState = useMemo(
    () => createStoryState(chapter.id, startNodeId),
    [chapter.id, startNodeId],
  );

  const initialResult = useMemo(
    () => advanceToNode(chapter, initialState, startNodeId, skills),
    [chapter, initialState, startNodeId, skills],
  );

  const [currentResult, setCurrentResult] = useState<DialogueAdvanceResult | null>(initialResult);
  const [phase, setPhase] = useState<StoryPhase>(
    initialResult?.availableChoices.length ? 'choices' : 'dialogue',
  );

  // Derive initial background from chapter nodes up to the starting node
  const initialBackground = useMemo(() => {
    let bg = 'academy-hall';
    for (const node of chapter.nodes) {
      if (node.background) bg = node.background;
      if (node.id === startNodeId) break;
    }
    return bg;
  }, [chapter.nodes, startNodeId]);

  const [currentBackground, setCurrentBackground] = useState<string>(initialBackground);

  const characterMap = useMemo(() => {
    const map = new Map<string, Character>();
    for (const c of characters) {
      map.set(c.id, c);
    }
    return map;
  }, [characters]);

  const currentNode = currentResult?.node;
  const currentState = currentResult?.state ?? initialState;

  // Update background when node changes
  useEffect(() => {
    if (currentNode?.background) {
      setCurrentBackground(currentNode.background);
    }
  }, [currentNode]);

  // Persist progress to storyStore
  const prevNodeIdRef = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (currentNode && currentNode.id !== prevNodeIdRef.current) {
      prevNodeIdRef.current = currentNode.id;
      if (storyStore.currentChapterId !== chapter.id) {
        storyStore.startChapter(chapter.id, currentNode.id);
      } else {
        storyStore.advanceToNode(currentNode.id);
      }
    }
  }, [currentNode, chapter.id, storyStore]);

  const speakingCharacter = currentNode?.characterId
    ? characterMap.get(currentNode.characterId)
    : undefined;

  const activeCharacters: readonly CharacterSlot[] = useMemo(() => {
    if (!currentNode?.characterId) return [];
    const char = characterMap.get(currentNode.characterId);
    if (!char) return [];

    const expression = currentNode.expression ?? 'neutral';
    const portraitUrl = char.portraits[expression] ?? char.portraits['neutral'] ?? '';

    return [{
      characterId: char.id,
      expression,
      portraitUrl,
      position: 'center' as const,
      isSpeaking: true,
    }];
  }, [currentNode, characterMap]);

  const handleAdvance = useCallback(() => {
    if (!currentResult) return;

    if (currentResult.isEnd) {
      setPhase('ended');
      onChapterEnd();
      return;
    }

    if (currentResult.challengeTriggered && currentNode?.triggerChallenge) {
      const { type, challengeId } = currentNode.triggerChallenge;
      setPhase('challenge');
      onChallengeTriggered(type, challengeId);
      return;
    }

    if (currentResult.availableChoices.length > 0) {
      setPhase('choices');
      return;
    }

    const nextResult = advanceNext(chapter, currentState, skills);
    if (nextResult) {
      setCurrentResult(nextResult);
      setPhase(nextResult.availableChoices.length > 0 ? 'choices' : 'dialogue');
    }
  }, [currentResult, currentNode, currentState, chapter, skills, onChapterEnd, onChallengeTriggered]);

  const handleChoice = useCallback((index: number) => {
    const nextResult = makeChoice(chapter, currentState, index, skills);
    if (nextResult) {
      setCurrentResult(nextResult);
      setPhase(nextResult.availableChoices.length > 0 ? 'choices' : 'dialogue');
    }
  }, [chapter, currentState, skills]);

  // Keyboard navigation: Space/Enter to advance dialogue
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (phase === 'dialogue' && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        handleAdvance();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [phase, handleAdvance]);

  if (!currentNode) {
    return (
      <div className="w-full h-full flex items-center justify-center"
           style={{ backgroundColor: 'var(--color-academy-bg)' }}>
        <p style={{ color: 'var(--color-academy-muted)' }}>Loading chapter...</p>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative overflow-hidden">
      <Background imageUrl={currentBackground} />

      <CharacterDisplay characters={activeCharacters} />

      <button
        className="absolute top-4 left-4 z-50 px-3 py-1 rounded text-sm cursor-pointer"
        style={{
          backgroundColor: 'rgba(26, 26, 46, 0.8)',
          color: 'var(--color-academy-muted)',
          border: '1px solid rgba(100, 100, 100, 0.3)',
        }}
        onClick={onBack}
      >
        Menu
      </button>

      {phase === 'dialogue' && (
        <DialogueBox
          characterName={speakingCharacter?.name}
          text={currentNode.text}
          textSpeed={textSpeed}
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
        <div className="absolute inset-0 flex items-center justify-center bg-black/60">
          <div className="text-center">
            <h2 className="text-3xl font-bold mb-4"
                style={{ color: 'var(--color-academy-primary)' }}>
              Chapter Complete
            </h2>
            <button
              className="px-6 py-3 rounded-lg cursor-pointer"
              style={{
                backgroundColor: 'var(--color-academy-primary)',
                color: 'var(--color-academy-bg)',
              }}
              onClick={onBack}
            >
              Return to Menu
            </button>
          </div>
        </div>
      )}

      {phase === 'challenge' && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60">
          <div className="text-center">
            <h2 className="text-2xl font-bold mb-2"
                style={{ color: 'var(--color-academy-primary)' }}>
              Challenge Time!
            </h2>
            <p style={{ color: 'var(--color-academy-muted)' }}>
              Loading challenge...
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
