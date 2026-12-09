/**
 * useChallengeFlow — generic hook for cycling through challenge questions,
 * recording performance/learning data, and detecting session completion.
 *
 * Shared across grammar, vocabulary, and cloze challenge flows.
 */

import { useState, useCallback, useRef } from 'react';
import { playSfx } from '../systems/audio/audioManager';
import { SFX_KEYS } from '../systems/audio/audioKeys';
import { useLearningProgressRecorder } from './useLearningProgressRecorder';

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
  const settledQuestionIndexRef = useRef<number | null>(null);

  const learningProgress = useLearningProgressRecorder();

  const handleAnswer = useCallback(
    (input: AnswerInput) => {
      if (settledQuestionIndexRef.current === currentIndex) {
        return;
      }
      settledQuestionIndexRef.current = currentIndex;

      const record: QuestionRecord = {
        questionIndex: currentIndex,
        isCorrect: input.isCorrect,
        score: input.score,
        maxScore: input.maxScore,
        difficulty: input.difficulty,
      };

      const updatedRecords = [...records, record];
      setRecords(updatedRecords);

      learningProgress.recordLearningProgress({
        type: challengeType,
        isCorrect: input.isCorrect,
        score: input.score,
        difficulty: input.difficulty,
        tags: input.tags,
      });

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
      learningProgress,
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
