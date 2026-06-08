/**
 * Vocabulary quiz scoring — pure functions.
 *
 * Score calculation:
 * - Correct: BASE_POINTS * difficulty
 * - Time bonus if answered in < 10 seconds: +2 * difficulty
 * - Incorrect: 0
 */

const BASE_POINTS = 10;
const TIME_BONUS_THRESHOLD_MS = 10000;
const TIME_BONUS_PER_DIFFICULTY = 2;

export interface VocabAnswerResult {
  readonly isCorrect: boolean;
  readonly score: number;
  readonly maxScore: number;
  readonly timeBonus: number;
}

export interface VocabSessionResult {
  readonly total: number;
  readonly correct: number;
  readonly accuracy: number;
  readonly averageDifficulty: number;
}

export function scoreVocabAnswer(
  selectedIndex: number,
  correctIndex: number,
  timeSpentMs: number,
  difficulty: number,
): VocabAnswerResult {
  const normalizedDifficulty = normalizeDifficulty(difficulty);
  const isCorrect = selectedIndex === correctIndex;
  const maxTimeBonus = TIME_BONUS_PER_DIFFICULTY * normalizedDifficulty;
  const maxScore = BASE_POINTS * normalizedDifficulty + maxTimeBonus;

  if (!isCorrect) {
    return { isCorrect: false, score: 0, maxScore, timeBonus: 0 };
  }

  const baseScore = BASE_POINTS * normalizedDifficulty;
  const timeBonus = timeSpentMs < TIME_BONUS_THRESHOLD_MS ? maxTimeBonus : 0;

  return { isCorrect: true, score: baseScore + timeBonus, maxScore, timeBonus };
}

function normalizeDifficulty(difficulty: number): number {
  return Number.isFinite(difficulty) && difficulty > 0 ? difficulty : 0;
}

export function scoreVocabSession(
  results: readonly { readonly isCorrect: boolean; readonly difficulty: number }[],
): VocabSessionResult {
  if (results.length === 0) {
    return { total: 0, correct: 0, accuracy: 0, averageDifficulty: 0 };
  }

  const total = results.length;
  const correct = results.filter((r) => r.isCorrect).length;
  const accuracy = correct / total;
  const validDifficulties = results
    .map((result) => normalizeDifficulty(result.difficulty))
    .filter((difficulty) => difficulty > 0);
  const averageDifficulty = validDifficulties.length === 0
    ? 0
    : validDifficulties.reduce((sum, difficulty) => sum + difficulty, 0) / validDifficulties.length;

  return { total, correct, accuracy, averageDifficulty };
}
