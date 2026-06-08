/**
 * Time threshold in milliseconds for earning a time bonus on grammar answers.
 */
const TIME_BONUS_THRESHOLD_MS = 15000;

/**
 * Points awarded per difficulty level for answering within the time threshold.
 */
const TIME_BONUS_PER_DIFFICULTY = 2;

/**
 * Base points per correct answer.
 */
const BASE_POINTS = 10;

/**
 * Result of scoring a single grammar answer.
 */
export interface GrammarAnswerResult {
  readonly isCorrect: boolean;
  readonly score: number;
  readonly maxScore: number;
  readonly timeBonus: number;
}

/**
 * Aggregate result of a grammar session.
 */
export interface GrammarSessionResult {
  readonly total: number;
  readonly correct: number;
  readonly accuracy: number;
  readonly averageDifficulty: number;
}

/**
 * Score a single grammar answer.
 *
 * Score calculation:
 * - If correct: BASE_POINTS * difficulty
 * - Time bonus if correct and answered in < 15 seconds: +2 * difficulty
 * - If incorrect: 0
 * - Max score: BASE_POINTS * difficulty + TIME_BONUS_PER_DIFFICULTY * difficulty
 *
 * @param selectedIndex - The index the player selected
 * @param correctIndex - The correct answer index
 * @param timeSpentMs - Time spent answering in milliseconds
 * @param difficulty - Difficulty multiplier (1+)
 * @returns Scoring result
 */
export function scoreGrammarAnswer(
  selectedIndex: number,
  correctIndex: number,
  timeSpentMs: number,
  difficulty: number,
): GrammarAnswerResult {
  const normalizedDifficulty = normalizeDifficulty(difficulty);
  const isCorrect = selectedIndex === correctIndex;
  const maxTimeBonus = TIME_BONUS_PER_DIFFICULTY * normalizedDifficulty;
  const maxScore = BASE_POINTS * normalizedDifficulty + maxTimeBonus;

  if (!isCorrect) {
    return {
      isCorrect: false,
      score: 0,
      maxScore,
      timeBonus: 0,
    };
  }

  const baseScore = BASE_POINTS * normalizedDifficulty;
  const timeBonus =
    timeSpentMs < TIME_BONUS_THRESHOLD_MS ? maxTimeBonus : 0;

  return {
    isCorrect: true,
    score: baseScore + timeBonus,
    maxScore,
    timeBonus,
  };
}

function normalizeDifficulty(difficulty: number): number {
  return Number.isFinite(difficulty) && difficulty > 0 ? difficulty : 0;
}

/**
 * Aggregate statistics for a grammar exercise session.
 *
 * @param results - Array of individual answer results
 * @returns Session-level statistics
 */
export function scoreGrammarSession(
  results: readonly { readonly isCorrect: boolean; readonly difficulty: number }[],
): GrammarSessionResult {
  if (results.length === 0) {
    return {
      total: 0,
      correct: 0,
      accuracy: 0,
      averageDifficulty: 0,
    };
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

  return {
    total,
    correct,
    accuracy,
    averageDifficulty,
  };
}
