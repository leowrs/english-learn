import { describe, it, expect } from 'vitest';
import {
  scoreClozeAnswer,
  scoreClozeSession,
  scoreMultiBlankCloze,
} from '@/systems/scoring/clozeScorer';

describe('scoreClozeAnswer', () => {
  it('should return full score for correct answer with time bonus', () => {
    const result = scoreClozeAnswer(1, 1, 10000, 1);
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(13); // 10*1 + 3*1
    expect(result.maxScore).toBe(13);
    expect(result.timeBonus).toBe(3);
  });

  it('should return 0 score for incorrect answer', () => {
    const result = scoreClozeAnswer(0, 2, 5000, 1);
    expect(result.isCorrect).toBe(false);
    expect(result.score).toBe(0);
    expect(result.timeBonus).toBe(0);
  });

  it('should give time bonus for answer under 20 seconds', () => {
    const result = scoreClozeAnswer(0, 0, 19999, 2);
    expect(result.isCorrect).toBe(true);
    expect(result.timeBonus).toBe(6); // 3 * 2
    expect(result.score).toBe(26); // 10*2 + 6
  });

  it('should not give time bonus for answer at exactly 20 seconds', () => {
    const result = scoreClozeAnswer(0, 0, 20000, 2);
    expect(result.isCorrect).toBe(true);
    expect(result.timeBonus).toBe(0);
    expect(result.score).toBe(20);
  });

  it('should not give time bonus for answer over 20 seconds', () => {
    const result = scoreClozeAnswer(1, 1, 30000, 3);
    expect(result.isCorrect).toBe(true);
    expect(result.timeBonus).toBe(0);
    expect(result.score).toBe(30);
  });

  it('should scale base score with difficulty', () => {
    const d1 = scoreClozeAnswer(0, 0, 25000, 1);
    const d5 = scoreClozeAnswer(0, 0, 25000, 5);
    expect(d1.score).toBe(10);
    expect(d5.score).toBe(50);
  });

  it('should scale time bonus with difficulty', () => {
    const d1 = scoreClozeAnswer(0, 0, 5000, 1);
    const d4 = scoreClozeAnswer(0, 0, 5000, 4);
    expect(d1.timeBonus).toBe(3);
    expect(d4.timeBonus).toBe(12);
  });

  it('should calculate maxScore correctly for incorrect answer', () => {
    const result = scoreClozeAnswer(1, 0, 5000, 3);
    expect(result.isCorrect).toBe(false);
    expect(result.maxScore).toBe(39); // 10*3 + 3*3
    expect(result.score).toBe(0);
  });

  it('should handle difficulty of 0', () => {
    const result = scoreClozeAnswer(0, 0, 5000, 0);
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(0);
    expect(result.maxScore).toBe(0);
    expect(result.timeBonus).toBe(0);
  });

  it('should treat malformed difficulty values as zero difficulty', () => {
    const invalidResults = [
      scoreClozeAnswer(0, 0, 5000, Number.NaN),
      scoreClozeAnswer(0, 0, 5000, Number.POSITIVE_INFINITY),
      scoreClozeAnswer(0, 0, 5000, Number.NEGATIVE_INFINITY),
      scoreClozeAnswer(0, 0, 5000, -2),
    ];

    for (const result of invalidResults) {
      expect(result.isCorrect).toBe(true);
      expect(result.score).toBe(0);
      expect(result.maxScore).toBe(0);
      expect(result.timeBonus).toBe(0);
    }
  });

  it('should return same maxScore regardless of correctness', () => {
    const correct = scoreClozeAnswer(1, 1, 5000, 3);
    const wrong = scoreClozeAnswer(0, 1, 5000, 3);
    expect(correct.maxScore).toBe(wrong.maxScore);
    expect(correct.maxScore).toBe(39); // 10*3 + 3*3
  });

  it('should give full score with time bonus at high difficulty', () => {
    const result = scoreClozeAnswer(2, 2, 1000, 5);
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(65); // 10*5 + 3*5
    expect(result.maxScore).toBe(65);
    expect(result.timeBonus).toBe(15);
  });
});

describe('scoreClozeSession', () => {
  it('should aggregate results correctly', () => {
    const results = [
      { isCorrect: true, difficulty: 2 },
      { isCorrect: false, difficulty: 3 },
      { isCorrect: true, difficulty: 4 },
    ];
    const session = scoreClozeSession(results);
    expect(session.total).toBe(3);
    expect(session.correct).toBe(2);
    expect(session.accuracy).toBeCloseTo(2 / 3);
    expect(session.averageDifficulty).toBe(3);
  });

  it('should return zeros for empty array', () => {
    const session = scoreClozeSession([]);
    expect(session.total).toBe(0);
    expect(session.correct).toBe(0);
    expect(session.accuracy).toBe(0);
    expect(session.averageDifficulty).toBe(0);
  });

  it('should handle all correct answers', () => {
    const results = [
      { isCorrect: true, difficulty: 1 },
      { isCorrect: true, difficulty: 3 },
    ];
    const session = scoreClozeSession(results);
    expect(session.accuracy).toBe(1);
    expect(session.correct).toBe(2);
  });

  it('should handle all incorrect answers', () => {
    const results = [
      { isCorrect: false, difficulty: 2 },
      { isCorrect: false, difficulty: 4 },
    ];
    const session = scoreClozeSession(results);
    expect(session.accuracy).toBe(0);
    expect(session.correct).toBe(0);
    expect(session.averageDifficulty).toBe(3);
  });

  it('should compute averageDifficulty correctly', () => {
    const results = [
      { isCorrect: true, difficulty: 1 },
      { isCorrect: true, difficulty: 2 },
      { isCorrect: false, difficulty: 3 },
      { isCorrect: true, difficulty: 4 },
    ];
    const session = scoreClozeSession(results);
    expect(session.averageDifficulty).toBe(2.5);
  });

  it('should handle single result', () => {
    const session = scoreClozeSession([{ isCorrect: false, difficulty: 5 }]);
    expect(session.total).toBe(1);
    expect(session.correct).toBe(0);
    expect(session.accuracy).toBe(0);
    expect(session.averageDifficulty).toBe(5);
  });

  it('should exclude malformed difficulty values from the average difficulty denominator', () => {
    const session = scoreClozeSession([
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
    const session = scoreClozeSession([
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

describe('scoreMultiBlankCloze', () => {
  it('should score all correct blanks with time bonus', () => {
    const result = scoreMultiBlankCloze([1, 2], [1, 2], 5000, 3);
    expect(result.isCorrect).toBe(true);
    // 2 blanks * (10*3) = 60 base + 2 * (3*3) = 18 time bonus = 78
    expect(result.score).toBe(78);
    expect(result.maxScore).toBe(78);
    expect(result.timeBonus).toBe(18);
  });

  it('should score partially correct blanks', () => {
    const result = scoreMultiBlankCloze([1, 0], [1, 2], 5000, 2);
    expect(result.isCorrect).toBe(false);
    // 1 correct blank: 10*2 = 20, no time bonus since not all correct
    expect(result.score).toBe(20);
    expect(result.timeBonus).toBe(0);
  });

  it('should score all incorrect blanks', () => {
    const result = scoreMultiBlankCloze([0, 0], [1, 2], 5000, 2);
    expect(result.isCorrect).toBe(false);
    expect(result.score).toBe(0);
    expect(result.timeBonus).toBe(0);
  });

  it('should not give time bonus for slow all-correct answers', () => {
    const result = scoreMultiBlankCloze([1, 2], [1, 2], 25000, 2);
    expect(result.isCorrect).toBe(true);
    expect(result.timeBonus).toBe(0);
    expect(result.score).toBe(40); // 2 * 10 * 2
  });

  it('should handle empty blanks', () => {
    const result = scoreMultiBlankCloze([], [], 5000, 3);
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(0);
    expect(result.maxScore).toBe(0);
  });

  it('should treat malformed difficulty values as zero difficulty for multi-blank scoring', () => {
    const invalidResults = [
      scoreMultiBlankCloze([0, 1], [0, 1], 5000, Number.NaN),
      scoreMultiBlankCloze([0, 1], [0, 1], 5000, Number.POSITIVE_INFINITY),
      scoreMultiBlankCloze([0, 1], [0, 1], 5000, Number.NEGATIVE_INFINITY),
      scoreMultiBlankCloze([0, 1], [0, 1], 5000, -2),
    ];

    for (const result of invalidResults) {
      expect(result.isCorrect).toBe(true);
      expect(result.score).toBe(0);
      expect(result.maxScore).toBe(0);
      expect(result.timeBonus).toBe(0);
    }
  });

  it('should scale with difficulty', () => {
    const d1 = scoreMultiBlankCloze([0, 1], [0, 1], 5000, 1);
    const d5 = scoreMultiBlankCloze([0, 1], [0, 1], 5000, 5);
    expect(d1.score).toBe(26); // 2*10*1 + 2*3*1
    expect(d5.score).toBe(130); // 2*10*5 + 2*3*5
  });
});
