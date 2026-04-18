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

  it('returns 0 for incorrect answers', () => {
    const result = scoreListeningAnswer(1, 2, 0, 5);
    expect(result.isCorrect).toBe(false);
    expect(result.score).toBe(0);
    expect(result.maxScore).toBe(50);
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
});
