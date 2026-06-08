/**
 * Listening quiz scoring — pure functions.
 *
 * Score calculation:
 * - Correct: BASE_POINTS * difficulty
 * - Replay penalty: -2 per extra replay (first play is free)
 * - Incorrect: 0
 */

const BASE_POINTS = 10;
const REPLAY_PENALTY = 2;

function normalizeReplayCount(replaysUsed: number): number {
  if (!Number.isFinite(replaysUsed)) {
    return 0;
  }

  return Math.max(0, Math.floor(replaysUsed));
}

export interface ListeningAnswerResult {
  readonly isCorrect: boolean;
  readonly score: number;
  readonly maxScore: number;
  readonly replaysUsed: number;
}

export interface ListeningSessionResult {
  readonly total: number;
  readonly correct: number;
  readonly accuracy: number;
  readonly averageDifficulty: number;
}

export function scoreListeningAnswer(
  selectedIndex: number,
  correctIndex: number,
  replaysUsed: number,
  difficulty: number,
): ListeningAnswerResult {
  const normalizedReplaysUsed = normalizeReplayCount(replaysUsed);
  const maxScore = BASE_POINTS * difficulty;
  const isCorrect = selectedIndex === correctIndex;

  if (!isCorrect) {
    return { isCorrect: false, score: 0, maxScore, replaysUsed: normalizedReplaysUsed };
  }

  // First play is free, penalty for additional replays
  const penalty = Math.max(0, normalizedReplaysUsed - 1) * REPLAY_PENALTY;
  const score = Math.max(1, maxScore - penalty);

  return { isCorrect: true, score, maxScore, replaysUsed: normalizedReplaysUsed };
}

export function scoreListeningSession(
  results: readonly { readonly isCorrect: boolean; readonly difficulty: number }[],
): ListeningSessionResult {
  if (results.length === 0) {
    return { total: 0, correct: 0, accuracy: 0, averageDifficulty: 0 };
  }

  const total = results.length;
  const correct = results.filter((r) => r.isCorrect).length;
  const accuracy = correct / total;
  const averageDifficulty =
    results.reduce((sum, r) => sum + r.difficulty, 0) / total;

  return { total, correct, accuracy, averageDifficulty };
}
