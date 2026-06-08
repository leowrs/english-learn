/**
 * Cloze (fill-in-the-blank) scoring — pure functions.
 *
 * Score calculation:
 * - Correct blank: BASE_POINTS * difficulty
 * - Time bonus if all blanks answered in < 20 seconds: +3 * difficulty
 * - Incorrect: 0
 * - Multi-blank: average score across all blanks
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

/**
 * Score a multi-blank cloze question.
 * Each blank is scored independently; the result aggregates all blanks.
 * isCorrect is true only if ALL blanks are correct.
 */
export function scoreMultiBlankCloze(
  selectedIndices: readonly number[],
  correctIndices: readonly number[],
  timeSpentMs: number,
  difficulty: number,
): ClozeAnswerResult {
  const normalizedDifficulty = normalizeDifficulty(difficulty);
  const blankCount = correctIndices.length;
  if (blankCount === 0) {
    return { isCorrect: true, score: 0, maxScore: 0, timeBonus: 0 };
  }

  let correctCount = 0;
  for (let i = 0; i < blankCount; i++) {
    if (selectedIndices[i] === correctIndices[i]) {
      correctCount++;
    }
  }

  const allCorrect = correctCount === blankCount;
  const perBlankBase = BASE_POINTS * normalizedDifficulty;
  const perBlankTimeBonus = TIME_BONUS_PER_DIFFICULTY * normalizedDifficulty;
  const maxScore = blankCount * (perBlankBase + perBlankTimeBonus);
  const baseScore = correctCount * perBlankBase;
  const timeBonus = allCorrect && timeSpentMs < TIME_BONUS_THRESHOLD_MS
    ? blankCount * perBlankTimeBonus
    : 0;

  return {
    isCorrect: allCorrect,
    score: baseScore + timeBonus,
    maxScore,
    timeBonus,
  };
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
  const validDifficulties = results
    .map((result) => normalizeDifficulty(result.difficulty))
    .filter((difficulty) => difficulty > 0);
  const averageDifficulty = validDifficulties.length === 0
    ? 0
    : validDifficulties.reduce((sum, difficulty) => sum + difficulty, 0) / validDifficulties.length;

  return { total, correct, accuracy, averageDifficulty };
}
