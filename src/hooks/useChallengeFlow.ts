/**
 * useChallengeFlow — generic hook for cycling through challenge questions,
 * recording performance/learning data, and detecting session completion.
 *
 * Shared across grammar, vocabulary, and cloze challenge flows.
 */

import { useState, useCallback, useRef } from 'react';
import { playSfx } from '../systems/audio/audioManager';
import { SFX_KEYS } from '../systems/audio/audioKeys';
import { usePlayerStore, type LearningHistoryEntry } from '../stores/playerStore';
import { useQuestStore } from '../stores/questStore';
import type { PerformanceRecord } from '../systems/adaptive/difficultyEngine';
import type { DailyQuest, SkillDimension } from '../types/game';

export interface QuestionRecord {
  readonly questionIndex: number;
  readonly isCorrect: boolean;
  readonly score: number;
  readonly maxScore: number;
  readonly difficulty: number;
}

export interface AnswerInput {
  readonly isCorrect: boolean;
  readonly score: number;
  readonly maxScore: number;
  readonly difficulty: number;
  readonly tags?: readonly string[];
}

export type ChallengeType = 'grammar' | 'vocabulary' | 'cloze' | 'listening' | 'reading' | 'review' | 'writing';

const CHALLENGE_SKILL_MAP: Partial<Record<ChallengeType, SkillDimension>> = {
  grammar: 'grammar',
  vocabulary: 'lexicon',
  cloze: 'grammar',
  listening: 'hearing',
  reading: 'reading',
  review: 'lexicon',
  writing: 'expression',
};

const CHALLENGE_QUEST_MAP: Partial<Record<ChallengeType, DailyQuest['type']>> = {
  grammar: 'grammar',
  vocabulary: 'vocabulary',
  cloze: 'grammar',
  reading: 'reading',
  review: 'review',
};

interface SessionScorer<TSession> {
  (results: readonly { readonly isCorrect: boolean; readonly difficulty: number }[]): TSession;
}

export interface UseChallengeFlowResult<TSession> {
  readonly currentIndex: number;
  readonly records: readonly QuestionRecord[];
  readonly session: TSession | null;
  readonly totalTimeMs: number;
  readonly phase: 'playing' | 'summary';
  readonly handleAnswer: (input: AnswerInput) => void;
}

export function useChallengeFlow<TSession>(
  totalQuestions: number,
  challengeType: ChallengeType,
  sessionScorer: SessionScorer<TSession>,
): UseChallengeFlowResult<TSession> {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [records, setRecords] = useState<readonly QuestionRecord[]>([]);
  const [session, setSession] = useState<TSession | null>(null);
  const [phase, setPhase] = useState<'playing' | 'summary'>('playing');
  const [totalTimeMs, setTotalTimeMs] = useState(0);
  const sessionStartRef = useRef(Date.now());

  const recordPerformance = usePlayerStore((s) => s.recordPerformance);
  const recordLearning = usePlayerStore((s) => s.recordLearning);
  const addXp = usePlayerStore((s) => s.addXp);
  const addSkillXp = usePlayerStore((s) => s.addSkillXp);
  const progressQuestByType = useQuestStore((s) => s.progressQuestByType);

  const handleAnswer = useCallback(
    (input: AnswerInput) => {
      const record: QuestionRecord = {
        questionIndex: currentIndex,
        isCorrect: input.isCorrect,
        score: input.score,
        maxScore: input.maxScore,
        difficulty: input.difficulty,
      };

      const updatedRecords = [...records, record];
      setRecords(updatedRecords);

      // Record for adaptive difficulty
      const perfRecord: PerformanceRecord = {
        isCorrect: input.isCorrect,
        difficulty: input.difficulty,
        timestamp: Date.now(),
        tags: input.tags ? [...input.tags] : [],
      };
      recordPerformance(perfRecord);

      // Record for learning history
      const today = new Date().toISOString().split('T')[0]!;
      const learningEntry: LearningHistoryEntry = {
        date: today,
        type: challengeType,
        correct: input.isCorrect,
        tags: input.tags ? [...input.tags] : [],
        difficulty: input.difficulty,
        score: input.score,
      };
      recordLearning(learningEntry);

      if (input.score > 0) {
        const skillDimension = CHALLENGE_SKILL_MAP[challengeType];
        addXp(input.score);
        if (skillDimension) {
          addSkillXp(skillDimension, Math.max(1, Math.ceil(input.score / 2)));
        }
      }

      const questType = CHALLENGE_QUEST_MAP[challengeType];
      if (questType) {
        const questReward = progressQuestByType(questType, 1);
        if (questReward > 0) {
          addXp(questReward);
        }
      }

      // Audio feedback
      playSfx(input.isCorrect ? SFX_KEYS.CORRECT : SFX_KEYS.INCORRECT);

      // Check if session is complete
      if (currentIndex >= totalQuestions - 1) {
        const sessionResults = updatedRecords.map((r) => ({
          isCorrect: r.isCorrect,
          difficulty: r.difficulty,
        }));
        setSession(sessionScorer(sessionResults));
        setTotalTimeMs(Date.now() - sessionStartRef.current);
        playSfx(SFX_KEYS.CHALLENGE_COMPLETE);
        setPhase('summary');
      } else {
        setCurrentIndex((prev) => prev + 1);
      }
    },
    [
      currentIndex,
      records,
      totalQuestions,
      challengeType,
      sessionScorer,
      recordPerformance,
      recordLearning,
      addXp,
      addSkillXp,
      progressQuestByType,
    ],
  );

  return {
    currentIndex,
    records,
    session,
    totalTimeMs,
    phase,
    handleAnswer,
  };
}
