/**
 * Writing exercise scoring — pure functions.
 *
 * Scoring approach: keyword matching + length check.
 * - Each matched keyword: KEYWORD_POINTS
 * - Minimum length met: LENGTH_BONUS
 * - Max score: keywords * KEYWORD_POINTS + LENGTH_BONUS
 */

const KEYWORD_POINTS = 10;
const LENGTH_BONUS = 5;
const MIN_LENGTH_CHARS = 10;

export interface WritingAnswerResult {
  readonly score: number;
  readonly maxScore: number;
  readonly matchedKeywords: readonly string[];
  readonly totalKeywords: number;
  readonly meetsLengthRequirement: boolean;
}

export interface WritingSessionResult {
  readonly total: number;
  readonly totalScore: number;
  readonly maxTotalScore: number;
  readonly averageScore: number;
}

/**
 * Score a writing answer by matching keywords in the user's response.
 * Case-insensitive matching, trims whitespace.
 */
export function scoreWritingAnswer(
  userAnswer: string,
  keywords: readonly string[],
  minLength: number = MIN_LENGTH_CHARS,
): WritingAnswerResult {
  const normalizedMinLength = normalizeMinLength(minLength);
  const normalizedAnswer = userAnswer.trim().toLowerCase();
  const validKeywords = keywords
    .map((keyword) => keyword.trim())
    .filter((keyword) => keyword.length > 0);
  const totalKeywords = validKeywords.length;
  const maxScore = totalKeywords * KEYWORD_POINTS + LENGTH_BONUS;

  if (normalizedAnswer.length === 0) {
    return {
      score: 0,
      maxScore,
      matchedKeywords: [],
      totalKeywords,
      meetsLengthRequirement: false,
    };
  }

  const matchedKeywords = validKeywords.filter((keyword) =>
    normalizedAnswer.includes(keyword.toLowerCase()),
  );

  const meetsLengthRequirement = normalizedAnswer.length >= normalizedMinLength;
  const keywordScore = matchedKeywords.length * KEYWORD_POINTS;
  const lengthScore = meetsLengthRequirement ? LENGTH_BONUS : 0;

  return {
    score: keywordScore + lengthScore,
    maxScore,
    matchedKeywords,
    totalKeywords,
    meetsLengthRequirement,
  };
}

function normalizeMinLength(minLength: number): number {
  return Number.isFinite(minLength) && minLength > 0 ? minLength : MIN_LENGTH_CHARS;
}

function normalizeSessionScore(score: number): number {
  return Number.isFinite(score) && score > 0 ? score : 0;
}

export function scoreWritingSession(
  results: readonly { readonly score: number; readonly maxScore: number }[],
): WritingSessionResult {
  if (results.length === 0) {
    return { total: 0, totalScore: 0, maxTotalScore: 0, averageScore: 0 };
  }

  const total = results.length;
  const totalScore = results.reduce((sum, r) => sum + normalizeSessionScore(r.score), 0);
  const maxTotalScore = results.reduce((sum, r) => sum + normalizeSessionScore(r.maxScore), 0);
  const averageScore = totalScore / total;

  return { total, totalScore, maxTotalScore, averageScore };
}
