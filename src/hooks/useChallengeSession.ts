/**
 * useChallengeSession — manages in-story challenge mini-game state.
 */

import { useState, useCallback } from 'react';

export type ChallengePhase = 'idle' | 'active' | 'complete';

export interface ChallengeSessionState {
  readonly phase: ChallengePhase;
  readonly challengeType: string | null;
  readonly challengeId: string | null;
  readonly score: number;
  readonly totalQuestions: number;
}

const INITIAL_STATE: ChallengeSessionState = {
  phase: 'idle',
  challengeType: null,
  challengeId: null,
  score: 0,
  totalQuestions: 0,
};

export function useChallengeSession() {
  const [session, setSession] = useState<ChallengeSessionState>(INITIAL_STATE);

  const startChallenge = useCallback((type: string, id: string) => {
    setSession({
      phase: 'active',
      challengeType: type,
      challengeId: id,
      score: 0,
      totalQuestions: 0,
    });
  }, []);

  const completeChallenge = useCallback((score: number, total: number) => {
    setSession((prev) => ({
      ...prev,
      phase: 'complete',
      score,
      totalQuestions: total,
    }));
  }, []);

  const dismissChallenge = useCallback(() => {
    setSession(INITIAL_STATE);
  }, []);

  return {
    session,
    startChallenge,
    completeChallenge,
    dismissChallenge,
  };
}
