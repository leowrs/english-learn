import { describe, it, expect } from 'vitest';
import {
  scoreGrammarAnswer,
  scoreGrammarSession,
} from '@/systems/scoring/grammarScorer';

describe('scoreGrammarAnswer', () => {
  it('should return full score for correct answer', () => {
    const result = scoreGrammarAnswer(2, 2, 10000, 1);
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(12); // 10*1 + 2*1 (time bonus)
    expect(result.maxScore).toBe(12);
  });

  it('should return 0 score for incorrect answer', () => {
    const result = scoreGrammarAnswer(1, 2, 5000, 1);
    expect(result.isCorrect).toBe(false);
    expect(result.score).toBe(0);
    expect(result.timeBonus).toBe(0);
  });

  it('should give time bonus for answer under 15 seconds', () => {
    const result = scoreGrammarAnswer(0, 0, 14999, 2);
    expect(result.isCorrect).toBe(true);
    expect(result.timeBonus).toBe(4); // 2 * difficulty(2)
    expect(result.score).toBe(24); // 10*2 + 4
  });

  it('should not give time bonus for answer at or over 15 seconds', () => {
    const result = scoreGrammarAnswer(0, 0, 15000, 2);
    expect(result.isCorrect).toBe(true);
    expect(result.timeBonus).toBe(0);
    expect(result.score).toBe(20); // 10*2 + 0
  });

  it('should scale score with difficulty', () => {
    const d1 = scoreGrammarAnswer(1, 1, 20000, 1);
    const d3 = scoreGrammarAnswer(1, 1, 20000, 3);
    expect(d1.score).toBe(10); // 10*1
    expect(d3.score).toBe(30); // 10*3
  });

  it('should scale time bonus with difficulty', () => {
    const d1 = scoreGrammarAnswer(1, 1, 5000, 1);
    const d3 = scoreGrammarAnswer(1, 1, 5000, 3);
    expect(d1.timeBonus).toBe(2); // 2*1
    expect(d3.timeBonus).toBe(6); // 2*3
  });

  it('should calculate maxScore correctly', () => {
    const result = scoreGrammarAnswer(0, 1, 5000, 3);
    expect(result.maxScore).toBe(36); // 10*3 + 2*3
  });

  it('should handle difficulty of 0', () => {
    const result = scoreGrammarAnswer(0, 0, 5000, 0);
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(0);
    expect(result.maxScore).toBe(0);
  });

  it('should treat malformed difficulty values as zero difficulty', () => {
    const invalidResults = [
      scoreGrammarAnswer(0, 0, 5000, Number.NaN),
      scoreGrammarAnswer(0, 0, 5000, Number.POSITIVE_INFINITY),
      scoreGrammarAnswer(0, 0, 5000, Number.NEGATIVE_INFINITY),
      scoreGrammarAnswer(0, 0, 5000, -2),
    ];

    for (const result of invalidResults) {
      expect(result.isCorrect).toBe(true);
      expect(result.score).toBe(0);
      expect(result.maxScore).toBe(0);
      expect(result.timeBonus).toBe(0);
    }
  });
});

describe('scoreGrammarSession', () => {
  it('should aggregate results correctly', () => {
    const results = [
      { isCorrect: true, difficulty: 1 },
      { isCorrect: false, difficulty: 2 },
      { isCorrect: true, difficulty: 3 },
    ];
    const session = scoreGrammarSession(results);
    expect(session.total).toBe(3);
    expect(session.correct).toBe(2);
    expect(session.accuracy).toBeCloseTo(2 / 3);
    expect(session.averageDifficulty).toBe(2); // (1+2+3)/3
  });

  it('should return zeros for empty array', () => {
    const session = scoreGrammarSession([]);
    expect(session.total).toBe(0);
    expect(session.correct).toBe(0);
    expect(session.accuracy).toBe(0);
    expect(session.averageDifficulty).toBe(0);
  });

  it('should handle all correct answers', () => {
    const results = [
      { isCorrect: true, difficulty: 2 },
      { isCorrect: true, difficulty: 2 },
    ];
    const session = scoreGrammarSession(results);
    expect(session.accuracy).toBe(1);
    expect(session.correct).toBe(2);
  });

  it('should handle all incorrect answers', () => {
    const results = [
      { isCorrect: false, difficulty: 1 },
      { isCorrect: false, difficulty: 3 },
    ];
    const session = scoreGrammarSession(results);
    expect(session.accuracy).toBe(0);
    expect(session.correct).toBe(0);
    expect(session.averageDifficulty).toBe(2);
  });

  it('should compute averageDifficulty correctly', () => {
    const results = [
      { isCorrect: true, difficulty: 1 },
      { isCorrect: true, difficulty: 5 },
    ];
    const session = scoreGrammarSession(results);
    expect(session.averageDifficulty).toBe(3);
  });

  it('should exclude malformed difficulty values from the average difficulty denominator', () => {
    const session = scoreGrammarSession([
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

  it('should keep averageDifficulty at zero when no valid difficulties are present', () => {
    const session = scoreGrammarSession([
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
