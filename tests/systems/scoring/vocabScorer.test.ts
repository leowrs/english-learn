import { describe, it, expect } from 'vitest';
import {
  scoreVocabAnswer,
  scoreVocabSession,
} from '@/systems/scoring/vocabScorer';

describe('scoreVocabAnswer', () => {
  it('should return full score for correct answer with time bonus', () => {
    const result = scoreVocabAnswer(2, 2, 5000, 1);
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(12); // 10*1 + 2*1
    expect(result.maxScore).toBe(12);
    expect(result.timeBonus).toBe(2);
  });

  it('should return 0 score for incorrect answer', () => {
    const result = scoreVocabAnswer(0, 2, 5000, 1);
    expect(result.isCorrect).toBe(false);
    expect(result.score).toBe(0);
    expect(result.timeBonus).toBe(0);
  });

  it('should give time bonus for answer under 10 seconds', () => {
    const result = scoreVocabAnswer(1, 1, 9999, 3);
    expect(result.isCorrect).toBe(true);
    expect(result.timeBonus).toBe(6); // 2 * 3
    expect(result.score).toBe(36); // 10*3 + 6
  });

  it('should not give time bonus for answer at exactly 10 seconds', () => {
    const result = scoreVocabAnswer(1, 1, 10000, 2);
    expect(result.isCorrect).toBe(true);
    expect(result.timeBonus).toBe(0);
    expect(result.score).toBe(20); // 10*2 + 0
  });

  it('should not give time bonus for answer over 10 seconds', () => {
    const result = scoreVocabAnswer(0, 0, 15000, 2);
    expect(result.isCorrect).toBe(true);
    expect(result.timeBonus).toBe(0);
    expect(result.score).toBe(20);
  });

  it('should scale base score with difficulty', () => {
    const d1 = scoreVocabAnswer(0, 0, 20000, 1);
    const d4 = scoreVocabAnswer(0, 0, 20000, 4);
    expect(d1.score).toBe(10);
    expect(d4.score).toBe(40);
  });

  it('should scale time bonus with difficulty', () => {
    const d1 = scoreVocabAnswer(0, 0, 3000, 1);
    const d5 = scoreVocabAnswer(0, 0, 3000, 5);
    expect(d1.timeBonus).toBe(2);
    expect(d5.timeBonus).toBe(10);
  });

  it('should calculate maxScore correctly for incorrect answer', () => {
    const result = scoreVocabAnswer(1, 0, 5000, 3);
    expect(result.isCorrect).toBe(false);
    expect(result.maxScore).toBe(36); // 10*3 + 2*3
    expect(result.score).toBe(0);
  });

  it('should handle difficulty of 0', () => {
    const result = scoreVocabAnswer(0, 0, 5000, 0);
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(0);
    expect(result.maxScore).toBe(0);
    expect(result.timeBonus).toBe(0);
  });

  it('should treat malformed difficulty values as zero difficulty', () => {
    const invalidResults = [
      scoreVocabAnswer(0, 0, 5000, Number.NaN),
      scoreVocabAnswer(0, 0, 5000, Number.POSITIVE_INFINITY),
      scoreVocabAnswer(0, 0, 5000, Number.NEGATIVE_INFINITY),
      scoreVocabAnswer(0, 0, 5000, -2),
    ];

    for (const result of invalidResults) {
      expect(result.isCorrect).toBe(true);
      expect(result.score).toBe(0);
      expect(result.maxScore).toBe(0);
      expect(result.timeBonus).toBe(0);
    }
  });

  it('should return correct maxScore regardless of correctness', () => {
    const correct = scoreVocabAnswer(1, 1, 5000, 2);
    const wrong = scoreVocabAnswer(0, 1, 5000, 2);
    expect(correct.maxScore).toBe(wrong.maxScore);
    expect(correct.maxScore).toBe(24); // 10*2 + 2*2
  });
});

describe('scoreVocabSession', () => {
  it('should aggregate results correctly', () => {
    const results = [
      { isCorrect: true, difficulty: 1 },
      { isCorrect: false, difficulty: 2 },
      { isCorrect: true, difficulty: 3 },
    ];
    const session = scoreVocabSession(results);
    expect(session.total).toBe(3);
    expect(session.correct).toBe(2);
    expect(session.accuracy).toBeCloseTo(2 / 3);
    expect(session.averageDifficulty).toBe(2);
  });

  it('should return zeros for empty array', () => {
    const session = scoreVocabSession([]);
    expect(session.total).toBe(0);
    expect(session.correct).toBe(0);
    expect(session.accuracy).toBe(0);
    expect(session.averageDifficulty).toBe(0);
  });

  it('should handle all correct answers', () => {
    const results = [
      { isCorrect: true, difficulty: 2 },
      { isCorrect: true, difficulty: 4 },
    ];
    const session = scoreVocabSession(results);
    expect(session.accuracy).toBe(1);
    expect(session.correct).toBe(2);
    expect(session.total).toBe(2);
  });

  it('should handle all incorrect answers', () => {
    const results = [
      { isCorrect: false, difficulty: 1 },
      { isCorrect: false, difficulty: 5 },
    ];
    const session = scoreVocabSession(results);
    expect(session.accuracy).toBe(0);
    expect(session.correct).toBe(0);
    expect(session.averageDifficulty).toBe(3);
  });

  it('should compute averageDifficulty correctly', () => {
    const results = [
      { isCorrect: true, difficulty: 1 },
      { isCorrect: false, difficulty: 3 },
      { isCorrect: true, difficulty: 5 },
    ];
    const session = scoreVocabSession(results);
    expect(session.averageDifficulty).toBe(3);
  });

  it('should handle single result', () => {
    const session = scoreVocabSession([{ isCorrect: true, difficulty: 4 }]);
    expect(session.total).toBe(1);
    expect(session.correct).toBe(1);
    expect(session.accuracy).toBe(1);
    expect(session.averageDifficulty).toBe(4);
  });

  it('should exclude malformed difficulty values from the average difficulty denominator', () => {
    const session = scoreVocabSession([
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
    const session = scoreVocabSession([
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
