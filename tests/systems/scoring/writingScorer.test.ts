import { describe, it, expect } from 'vitest';
import {
  scoreWritingAnswer,
  scoreWritingSession,
} from '@/systems/scoring/writingScorer';

describe('scoreWritingAnswer', () => {
  it('should return full score when all keywords matched and length met', () => {
    const result = scoreWritingAnswer(
      'The quick brown fox jumps over the lazy dog',
      ['quick', 'fox', 'dog'],
    );
    expect(result.matchedKeywords).toEqual(['quick', 'fox', 'dog']);
    expect(result.meetsLengthRequirement).toBe(true);
    expect(result.score).toBe(35); // 3*10 + 5
    expect(result.maxScore).toBe(35);
  });

  it('should return 0 for empty answer', () => {
    const result = scoreWritingAnswer('', ['keyword']);
    expect(result.score).toBe(0);
    expect(result.matchedKeywords).toEqual([]);
    expect(result.meetsLengthRequirement).toBe(false);
  });

  it('should return 0 for whitespace-only answer', () => {
    const result = scoreWritingAnswer('   ', ['keyword']);
    expect(result.score).toBe(0);
    expect(result.matchedKeywords).toEqual([]);
  });

  it('should match keywords case-insensitively', () => {
    const result = scoreWritingAnswer(
      'HELLO world this is a test sentence',
      ['hello', 'World'],
    );
    expect(result.matchedKeywords).toEqual(['hello', 'World']);
    expect(result.score).toBe(25); // 2*10 + 5
  });

  it('should not give length bonus when answer is too short', () => {
    const result = scoreWritingAnswer('hi fox', ['fox']);
    expect(result.matchedKeywords).toEqual(['fox']);
    expect(result.meetsLengthRequirement).toBe(false);
    expect(result.score).toBe(10); // 1*10 + 0 (no length bonus)
  });

  it('should give length bonus when answer meets minimum length', () => {
    const result = scoreWritingAnswer('this is exactly ten', ['this']);
    // 'this is exactly ten' trimmed = 19 chars >= 10
    expect(result.meetsLengthRequirement).toBe(true);
    expect(result.score).toBe(15); // 1*10 + 5
  });

  it('should support custom minLength parameter', () => {
    const result = scoreWritingAnswer('short', ['short'], 20);
    expect(result.meetsLengthRequirement).toBe(false);
    expect(result.score).toBe(10); // keyword match only, no length bonus
  });

  it('should preserve positive fractional minLength thresholds', () => {
    const tenCharacterAnswer = scoreWritingAnswer('1234567890', [], 10.5);
    expect(tenCharacterAnswer.meetsLengthRequirement).toBe(false);
    expect(tenCharacterAnswer.score).toBe(0);

    const elevenCharacterAnswer = scoreWritingAnswer('12345678901', [], 10.5);
    expect(elevenCharacterAnswer.meetsLengthRequirement).toBe(true);
    expect(elevenCharacterAnswer.score).toBe(5);
  });

  it('should use the default length requirement for malformed minLength values', () => {
    const shortWithNegativeLength = scoreWritingAnswer('short', ['short'], -1);
    expect(shortWithNegativeLength.meetsLengthRequirement).toBe(false);
    expect(shortWithNegativeLength.score).toBe(10);

    const longWithNanLength = scoreWritingAnswer(
      'this answer mentions keyword clearly',
      ['keyword'],
      Number.NaN,
    );
    expect(longWithNanLength.meetsLengthRequirement).toBe(true);
    expect(longWithNanLength.score).toBe(15);

    const longWithInfiniteLength = scoreWritingAnswer(
      'this answer mentions keyword clearly',
      ['keyword'],
      Number.POSITIVE_INFINITY,
    );
    expect(longWithInfiniteLength.meetsLengthRequirement).toBe(true);
    expect(longWithInfiniteLength.score).toBe(15);
  });

  it('should return partial score for partial keyword matches', () => {
    const result = scoreWritingAnswer(
      'the cat sat on the mat and it was fine',
      ['cat', 'dog', 'mat', 'bird'],
    );
    expect(result.matchedKeywords).toEqual(['cat', 'mat']);
    expect(result.totalKeywords).toBe(4);
    expect(result.score).toBe(25); // 2*10 + 5
    expect(result.maxScore).toBe(45); // 4*10 + 5
  });

  it('should handle no keyword matches', () => {
    const result = scoreWritingAnswer(
      'this sentence has no relevant words at all',
      ['unicorn', 'dragon'],
    );
    expect(result.matchedKeywords).toEqual([]);
    expect(result.score).toBe(5); // 0 keywords + 5 length bonus
  });

  it('should set totalKeywords from input keywords array', () => {
    const result = scoreWritingAnswer('some answer text here', ['a', 'b', 'c']);
    expect(result.totalKeywords).toBe(3);
  });

  it('should calculate maxScore correctly', () => {
    const result = scoreWritingAnswer('test', ['a', 'b', 'c', 'd', 'e']);
    expect(result.maxScore).toBe(55); // 5*10 + 5
  });

  it('should trim whitespace before matching', () => {
    const result = scoreWritingAnswer(
      '  hello world this is padded  ',
      ['hello', 'padded'],
    );
    expect(result.matchedKeywords).toEqual(['hello', 'padded']);
  });

  it('should ignore blank keywords when scoring', () => {
    const result = scoreWritingAnswer(
      'this answer mentions fox with enough detail',
      ['', '   ', 'fox'],
    );

    expect(result.totalKeywords).toBe(1);
    expect(result.matchedKeywords).toEqual(['fox']);
    expect(result.score).toBe(15);
    expect(result.maxScore).toBe(15);
  });
});

describe('scoreWritingSession', () => {
  it('should aggregate results correctly', () => {
    const results = [
      { score: 20, maxScore: 35 },
      { score: 10, maxScore: 25 },
      { score: 30, maxScore: 45 },
    ];
    const session = scoreWritingSession(results);
    expect(session.total).toBe(3);
    expect(session.totalScore).toBe(60);
    expect(session.maxTotalScore).toBe(105);
    expect(session.averageScore).toBe(20);
  });

  it('should return zeros for empty array', () => {
    const session = scoreWritingSession([]);
    expect(session.total).toBe(0);
    expect(session.totalScore).toBe(0);
    expect(session.maxTotalScore).toBe(0);
    expect(session.averageScore).toBe(0);
  });

  it('should handle single result', () => {
    const session = scoreWritingSession([{ score: 15, maxScore: 25 }]);
    expect(session.total).toBe(1);
    expect(session.totalScore).toBe(15);
    expect(session.maxTotalScore).toBe(25);
    expect(session.averageScore).toBe(15);
  });

  it('should handle all zero scores', () => {
    const results = [
      { score: 0, maxScore: 35 },
      { score: 0, maxScore: 25 },
    ];
    const session = scoreWritingSession(results);
    expect(session.totalScore).toBe(0);
    expect(session.averageScore).toBe(0);
    expect(session.maxTotalScore).toBe(60);
  });

  it('should handle all perfect scores', () => {
    const results = [
      { score: 35, maxScore: 35 },
      { score: 25, maxScore: 25 },
    ];
    const session = scoreWritingSession(results);
    expect(session.totalScore).toBe(60);
    expect(session.maxTotalScore).toBe(60);
    expect(session.averageScore).toBe(30);
  });

  it('should treat malformed session scores as zero without dropping attempts', () => {
    const session = scoreWritingSession([
      { score: 20, maxScore: 35 },
      { score: Number.NaN, maxScore: 25 },
      { score: Number.POSITIVE_INFINITY, maxScore: Number.POSITIVE_INFINITY },
      { score: -10, maxScore: -5 },
      { score: 10, maxScore: 20 },
    ]);

    expect(session.total).toBe(5);
    expect(session.totalScore).toBe(30);
    expect(session.maxTotalScore).toBe(80);
    expect(session.averageScore).toBe(6);
  });
});
