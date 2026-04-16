/**
 * Cloze (fill-in-the-blank) scoring — pure functions.
 *
 * Score calculation:
 * - Correct blank: BASE_POINTS * difficulty
 * - Time bonus if all blanks answered in < 20 seconds: +3 * difficulty
 * - Incorrect: 0
 */

const BASE_POINTS = 10;
const TIME_BONUS_THRESHOLD_MS = 20000;
const TIME_BONUS_PER_DIFFICULTY = 3;

export interface ClozeAnswerResult {
  readonly isCorrect: boolean;
  readonly score: number;
  readonly maxScore: number;
  readonly timeBonus: number;
}

export interface ClozeSessionResult {
  readonly total: number;
  readonly correct: number;
  readonly accuracy: number;
  readonly averageDifficulty: number;
}

export function scoreClozeAnswer(
  selectedIndex: number,
  correctIndex: number,
  timeSpentMs: number,
  difficulty: number,
): ClozeAnswerResult {
  const isCorrect = selectedIndex === correctIndex;
  const maxTimeBonus = TIME_BONUS_PER_DIFFICULTY * difficulty;
  const maxScore = BASE_POINTS * difficulty + maxTimeBonus;

  if (!isCorrect) {
    return { isCorrect: false, score: 0, maxScore, timeBonus: 0 };
  }

  const baseScore = BASE_POINTS * difficulty;
  const timeBonus = timeSpentMs < TIME_BONUS_THRESHOLD_MS ? maxTimeBonus : 0;

  return { isCorrect: true, score: baseScore + timeBonus, maxScore, timeBonus };
}

export function scoreClozeSession(
  results: readonly { readonly isCorrect: boolean; readonly difficulty: number }[],
): ClozeSessionResult {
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
