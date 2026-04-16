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

export function scoreVocabSession(
  results: readonly { readonly isCorrect: boolean; readonly difficulty: number }[],
): VocabSessionResult {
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
