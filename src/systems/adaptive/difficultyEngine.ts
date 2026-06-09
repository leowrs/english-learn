/**
 * Adaptive Difficulty Engine — pure functions.
 *
 * Uses an ELO-inspired approach to recommend difficulty based on
 * recent performance history. No side effects, no store dependencies.
 */

/** A single answer record used for difficulty calculation. */
export interface PerformanceRecord {
  readonly isCorrect: boolean;
  readonly difficulty: number;
  readonly timestamp: number;
  readonly tags?: readonly string[];
}

/** Recommended difficulty range output. */
export interface DifficultyRecommendation {
  readonly min: number;
  readonly max: number;
  readonly target: number;
}

/** Per-tag accuracy stats. */
export interface TagAccuracy {
  readonly tag: string;
  readonly total: number;
  readonly correct: number;
  readonly accuracy: number;
}

const MIN_DIFFICULTY = 1;
const MAX_DIFFICULTY = 5;
const DEFAULT_TARGET = 3;
const HISTORY_WINDOW = 20;
const ACCURACY_RAISE_THRESHOLD = 0.8;
const ACCURACY_LOWER_THRESHOLD = 0.5;
const DIFFICULTY_STEP = 1;
const RANGE_SPREAD = 1;

function normalizeDifficulty(difficulty: number): number {
  if (!Number.isFinite(difficulty)) {
    return DEFAULT_TARGET;
  }

  return Math.max(MIN_DIFFICULTY, Math.min(MAX_DIFFICULTY, difficulty));
}

function isValidDifficulty(difficulty: number): boolean {
  return (
    Number.isFinite(difficulty)
    && difficulty >= MIN_DIFFICULTY
    && difficulty <= MAX_DIFFICULTY
  );
}

function normalizeHistoryWindow(window: number): number {
  return Number.isFinite(window) && window > 0 ? Math.floor(window) : HISTORY_WINDOW;
}

function normalizeRecommendation(
  recommendation: DifficultyRecommendation,
): DifficultyRecommendation {
  const target = normalizeDifficulty(recommendation.target);
  const shouldRebuildRange =
    !Number.isFinite(recommendation.min)
    || !Number.isFinite(recommendation.max);

  if (shouldRebuildRange) {
    return {
      min: Math.max(MIN_DIFFICULTY, Math.floor(target - RANGE_SPREAD)),
      max: Math.min(MAX_DIFFICULTY, Math.ceil(target + RANGE_SPREAD)),
      target,
    };
  }

  const rawMin = normalizeDifficulty(recommendation.min);
  const rawMax = normalizeDifficulty(recommendation.max);

  if (rawMin > rawMax) {
    return {
      min: Math.max(MIN_DIFFICULTY, Math.floor(target - RANGE_SPREAD)),
      max: Math.min(MAX_DIFFICULTY, Math.ceil(target + RANGE_SPREAD)),
      target,
    };
  }

  return {
    min: rawMin,
    max: rawMax,
    target,
  };
}

function closestItemsByDifficulty<T extends { readonly difficulty: number }>(
  items: readonly T[],
  target: number,
): readonly T[] {
  return items
    .map((item) => ({
      item,
      distance: Math.abs(item.difficulty - target),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, Math.min(items.length, 10))
    .map((entry) => entry.item);
}

function normalizeRecordTags(tags: readonly string[] | undefined): readonly string[] {
  if (!tags) return [];

  return Array.from(
    new Set(
      tags
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0),
    ),
  );
}

/**
 * Calculate the accuracy rate from recent performance records.
 * Only considers the most recent `window` records.
 */
export function calculateAccuracy(
  records: readonly PerformanceRecord[],
  window: number = HISTORY_WINDOW,
): number {
  if (records.length === 0) return 0;

  const recent = records.slice(-normalizeHistoryWindow(window));
  const correct = recent.filter((r) => r.isCorrect).length;
  return correct / recent.length;
}

/**
 * Calculate a weighted accuracy that gives more weight to recent answers.
 * More recent answers have higher weight using exponential decay.
 */
export function calculateWeightedAccuracy(
  records: readonly PerformanceRecord[],
  window: number = HISTORY_WINDOW,
): number {
  if (records.length === 0) return 0;

  const recent = records.slice(-normalizeHistoryWindow(window));
  const decay = 0.9;
  let weightedCorrect = 0;
  let totalWeight = 0;

  for (let i = 0; i < recent.length; i++) {
    const weight = Math.pow(decay, recent.length - 1 - i);
    totalWeight += weight;
    if (recent[i]!.isCorrect) {
      weightedCorrect += weight;
    }
  }

  return totalWeight > 0 ? weightedCorrect / totalWeight : 0;
}

/**
 * Compute the current ELO-style difficulty rating from performance history.
 * Starts at DEFAULT_TARGET and adjusts based on accuracy thresholds.
 */
export function computeTargetDifficulty(
  records: readonly PerformanceRecord[],
): number {
  if (records.length < 3) return DEFAULT_TARGET;

  const accuracy = calculateWeightedAccuracy(records);

  // Calculate average difficulty of recent attempts
  const recent = records.slice(-HISTORY_WINDOW);
  const avgDifficulty =
    recent.reduce((sum, r) => sum + normalizeDifficulty(r.difficulty), 0) / recent.length;

  let target = avgDifficulty;

  if (accuracy >= ACCURACY_RAISE_THRESHOLD) {
    target = Math.min(target + DIFFICULTY_STEP, MAX_DIFFICULTY);
  } else if (accuracy < ACCURACY_LOWER_THRESHOLD) {
    target = Math.max(target - DIFFICULTY_STEP, MIN_DIFFICULTY);
  }

  // Clamp and round to nearest 0.5
  return Math.round(Math.max(MIN_DIFFICULTY, Math.min(MAX_DIFFICULTY, target)) * 2) / 2;
}

/**
 * Get the recommended difficulty range for the next question.
 * Returns min, max, and target difficulty values (1-5).
 */
export function recommendDifficulty(
  records: readonly PerformanceRecord[],
): DifficultyRecommendation {
  const target = computeTargetDifficulty(records);

  return {
    min: Math.max(MIN_DIFFICULTY, Math.floor(target - RANGE_SPREAD)),
    max: Math.min(MAX_DIFFICULTY, Math.ceil(target + RANGE_SPREAD)),
    target,
  };
}

/**
 * Filter questions by recommended difficulty range.
 * Returns items whose difficulty falls within [min, max].
 */
export function filterByDifficulty<T extends { readonly difficulty: number }>(
  items: readonly T[],
  recommendation: DifficultyRecommendation,
): readonly T[] {
  const normalizedRecommendation = normalizeRecommendation(recommendation);
  const validItems = items.filter((item) => isValidDifficulty(item.difficulty));
  const filtered = validItems.filter(
    (item) =>
      item.difficulty >= normalizedRecommendation.min
      && item.difficulty <= normalizedRecommendation.max,
  );

  // If too few items match, expand range incrementally
  if (filtered.length < 3) {
    return closestItemsByDifficulty(validItems, normalizedRecommendation.target);
  }

  return filtered;
}

/**
 * Calculate per-tag accuracy from performance records.
 * Returns tags sorted by accuracy (weakest first).
 */
export function calculateTagAccuracy(
  records: readonly PerformanceRecord[],
): readonly TagAccuracy[] {
  const tagMap = new Map<string, { total: number; correct: number }>();

  for (const record of records) {
    for (const tag of normalizeRecordTags(record.tags)) {
      const existing = tagMap.get(tag) ?? { total: 0, correct: 0 };
      tagMap.set(tag, {
        total: existing.total + 1,
        correct: existing.correct + (record.isCorrect ? 1 : 0),
      });
    }
  }

  return Array.from(tagMap.entries())
    .map(([tag, stats]) => ({
      tag,
      total: stats.total,
      correct: stats.correct,
      accuracy: stats.total > 0 ? stats.correct / stats.total : 0,
    }))
    .sort((a, b) => a.accuracy - b.accuracy);
}
