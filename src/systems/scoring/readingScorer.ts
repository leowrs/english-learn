/**
 * Base score for a correct standard reading answer.
 */
const BASE_SCORE = 10;

/**
 * Score for a correct inference-type question (harder).
 */
const INFERENCE_SCORE = 15;

/**
 * Result of scoring a single reading answer.
 */
export interface ReadingAnswerResult {
  readonly isCorrect: boolean;
  readonly score: number;
  readonly maxScore: number;
}

/**
 * Per-type breakdown for session stats.
 */
export interface TypeBreakdown {
  readonly total: number;
  readonly correct: number;
}

/**
 * Aggregate result of a reading session.
 */
export interface ReadingSessionResult {
  readonly total: number;
  readonly correct: number;
  readonly accuracy: number;
  readonly byType: Readonly<Record<string, TypeBreakdown>>;
}

/**
 * Get the max score for a given question type.
 */
function maxScoreForType(questionType: string): number {
  const normalizedQuestionType = normalizeQuestionType(questionType);
  if (normalizedQuestionType === 'inference' || normalizedQuestionType === 'main-idea') {
    return INFERENCE_SCORE;
  }
  return BASE_SCORE;
}

function normalizeQuestionType(questionType: string): string {
  return questionType.trim().toLowerCase();
}

/**
 * Score a single reading comprehension answer.
 *
 * - Standard questions: 10 points when correct
 * - Inference & main-idea questions: 15 points when correct (harder)
 * - Incorrect: 0 points
 *
 * @param selectedIndex - The index the player selected
 * @param correctIndex - The correct answer index
 * @param questionType - Type of question (e.g. "inference", "detail", "main-idea")
 * @returns Scoring result
 */
export function scoreReadingAnswer(
  selectedIndex: number,
  correctIndex: number,
  questionType: string,
): ReadingAnswerResult {
  const isCorrect = selectedIndex === correctIndex;
  const maxScore = maxScoreForType(questionType);

  return {
    isCorrect,
    score: isCorrect ? maxScore : 0,
    maxScore,
  };
}

/**
 * Aggregate statistics for a reading comprehension session.
 *
 * @param results - Array of individual answer results with question types
 * @returns Session-level statistics including per-type breakdown
 */
export function scoreReadingSession(
  results: readonly {
    readonly isCorrect: boolean;
    readonly questionType: string;
  }[],
): ReadingSessionResult {
  if (results.length === 0) {
    return {
      total: 0,
      correct: 0,
      accuracy: 0,
      byType: {},
    };
  }

  const total = results.length;
  const correct = results.filter((r) => r.isCorrect).length;
  const accuracy = correct / total;

  const byType: Record<string, { total: number; correct: number }> = {};

  for (const result of results) {
    const questionType = normalizeQuestionType(result.questionType);
    const existing = byType[questionType];
    if (existing === undefined) {
      byType[questionType] = {
        total: 1,
        correct: result.isCorrect ? 1 : 0,
      };
    } else {
      byType[questionType] = {
        total: existing.total + 1,
        correct: existing.correct + (result.isCorrect ? 1 : 0),
      };
    }
  }

  return {
    total,
    correct,
    accuracy,
    byType,
  };
}
