/**
 * Tests for listeningScorer — pure function scoring.
 */

import { describe, it, expect } from 'vitest';
import {
  scoreListeningAnswer,
  scoreListeningSession,
} from '../../../src/systems/scoring/listeningScorer';

describe('scoreListeningAnswer', () => {
  it('returns full score for correct answer with no replays', () => {
    const result = scoreListeningAnswer(2, 2, 0, 3);
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(30); // 10 * 3
    expect(result.maxScore).toBe(30);
  });

  it('returns full score for correct answer with 1 replay (free)', () => {
    const result = scoreListeningAnswer(0, 0, 1, 2);
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(20); // 10 * 2, no penalty for first replay
    expect(result.maxScore).toBe(20);
  });

  it('applies replay penalty for extra replays', () => {
    const result = scoreListeningAnswer(1, 1, 3, 2);
    expect(result.isCorrect).toBe(true);
    // maxScore = 20, penalty = (3-1)*2 = 4, score = 16
    expect(result.score).toBe(16);
    expect(result.replaysUsed).toBe(3);
  });

  it('never scores below 1 for correct answers', () => {
    const result = scoreListeningAnswer(0, 0, 20, 1);
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(1);
  });

  it('treats invalid replay counts as zero replays', () => {
    const negativeReplayResult = scoreListeningAnswer(0, 0, -3, 2);
    expect(negativeReplayResult.isCorrect).toBe(true);
    expect(negativeReplayResult.score).toBe(20);
    expect(negativeReplayResult.replaysUsed).toBe(0);

    const nonFiniteReplayResult = scoreListeningAnswer(0, 0, Number.NaN, 2);
    expect(nonFiniteReplayResult.isCorrect).toBe(true);
    expect(nonFiniteReplayResult.score).toBe(20);
    expect(nonFiniteReplayResult.replaysUsed).toBe(0);

    const infiniteReplayResult = scoreListeningAnswer(0, 0, Number.POSITIVE_INFINITY, 2);
    expect(infiniteReplayResult.isCorrect).toBe(true);
    expect(infiniteReplayResult.score).toBe(20);
    expect(infiniteReplayResult.replaysUsed).toBe(0);
  });

  it('rounds fractional replay counts down before scoring', () => {
    const result = scoreListeningAnswer(0, 0, 2.9, 2);
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(18);
    expect(result.replaysUsed).toBe(2);
  });

  it('returns 0 for incorrect answers', () => {
    const result = scoreListeningAnswer(1, 2, 0, 5);
    expect(result.isCorrect).toBe(false);
    expect(result.score).toBe(0);
    expect(result.maxScore).toBe(50);
  });

  it('treats malformed difficulty values as zero difficulty', () => {
    const invalidResults = [
      scoreListeningAnswer(0, 0, 0, Number.NaN),
      scoreListeningAnswer(0, 0, 0, Number.POSITIVE_INFINITY),
      scoreListeningAnswer(0, 0, 0, Number.NEGATIVE_INFINITY),
      scoreListeningAnswer(0, 0, 0, -2),
    ];

    for (const result of invalidResults) {
      expect(result.isCorrect).toBe(true);
      expect(result.score).toBe(0);
      expect(result.maxScore).toBe(0);
    }

    const incorrectResult = scoreListeningAnswer(0, 1, 0, Number.NaN);
    expect(incorrectResult.isCorrect).toBe(false);
    expect(incorrectResult.score).toBe(0);
    expect(incorrectResult.maxScore).toBe(0);
  });
});

describe('scoreListeningSession', () => {
  it('returns zeros for empty session', () => {
    const result = scoreListeningSession([]);
    expect(result.total).toBe(0);
    expect(result.correct).toBe(0);
    expect(result.accuracy).toBe(0);
    expect(result.averageDifficulty).toBe(0);
  });

  it('calculates session stats correctly', () => {
    const results = [
      { isCorrect: true, difficulty: 2 },
      { isCorrect: false, difficulty: 3 },
      { isCorrect: true, difficulty: 4 },
    ];
    const session = scoreListeningSession(results);
    expect(session.total).toBe(3);
    expect(session.correct).toBe(2);
    expect(session.accuracy).toBeCloseTo(2 / 3);
    expect(session.averageDifficulty).toBe(3);
  });

  it('handles all correct', () => {
    const results = [
      { isCorrect: true, difficulty: 5 },
      { isCorrect: true, difficulty: 5 },
    ];
    const session = scoreListeningSession(results);
    expect(session.accuracy).toBe(1);
  });

  it('excludes malformed difficulty values from the average difficulty denominator', () => {
    const session = scoreListeningSession([
      { isCorrect: true, difficulty: 2 },
      { isCorrect: false, difficulty: Number.NaN },
      { isCorrect: true, difficulty: Number.POSITIVE_INFINITY },
      { isCorrect: true, difficulty: -1 },
      { isCorrect: false, difficulty: 4 },
    ]);

    expect(session.total).toBe(5);
    expect(session.correct).toBe(3);
    expect(session.accuracy).toBe(0.6);
    expect(session.averageDifficulty).toBe(3);
  });

  it('keeps averageDifficulty at zero when no valid difficulties are present', () => {
    const session = scoreListeningSession([
      { isCorrect: true, difficulty: 0 },
      { isCorrect: false, difficulty: -1 },
      { isCorrect: true, difficulty: Number.NaN },
      { isCorrect: false, difficulty: Number.POSITIVE_INFINITY },
      { isCorrect: true, difficulty: Number.NEGATIVE_INFINITY },
    ]);

    expect(session.total).toBe(5);
    expect(session.correct).toBe(3);
    expect(session.accuracy).toBe(0.6);
    expect(session.averageDifficulty).toBe(0);
  });
});
