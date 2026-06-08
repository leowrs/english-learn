import { describe, it, expect } from 'vitest';
import {
  scoreReadingAnswer,
  scoreReadingSession,
} from '@/systems/scoring/readingScorer';

describe('scoreReadingAnswer', () => {
  it('should return 10 points for a correct standard question', () => {
    const result = scoreReadingAnswer(1, 1, 'detail');
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(10);
    expect(result.maxScore).toBe(10);
  });

  it('should return 15 points for a correct inference question', () => {
    const result = scoreReadingAnswer(2, 2, 'inference');
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(15);
    expect(result.maxScore).toBe(15);
  });

  it('should return 0 for an incorrect answer', () => {
    const result = scoreReadingAnswer(0, 1, 'detail');
    expect(result.isCorrect).toBe(false);
    expect(result.score).toBe(0);
    expect(result.maxScore).toBe(10);
  });

  it('should return 0 for incorrect inference question', () => {
    const result = scoreReadingAnswer(0, 1, 'inference');
    expect(result.isCorrect).toBe(false);
    expect(result.score).toBe(0);
    expect(result.maxScore).toBe(15);
  });

  it('should score main-idea questions at higher weight (15 points)', () => {
    const result = scoreReadingAnswer(3, 3, 'main-idea');
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(15);
    expect(result.maxScore).toBe(15);
  });

  it('should normalize question type casing and whitespace before weighting', () => {
    expect(scoreReadingAnswer(1, 1, ' Inference ').maxScore).toBe(15);
    expect(scoreReadingAnswer(1, 1, ' MAIN-IDEA ').score).toBe(15);
    expect(scoreReadingAnswer(1, 1, ' Detail ').maxScore).toBe(10);
  });

  it('should treat unknown question types as standard (10 points)', () => {
    const result = scoreReadingAnswer(2, 2, 'some-future-type');
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(10);
    expect(result.maxScore).toBe(10);
  });

  it('should treat vocabulary question type as standard', () => {
    const result = scoreReadingAnswer(0, 0, 'vocabulary');
    expect(result.isCorrect).toBe(true);
    expect(result.score).toBe(10);
  });
});

describe('scoreReadingSession', () => {
  it('should aggregate results correctly', () => {
    const results = [
      { isCorrect: true, questionType: 'detail' },
      { isCorrect: false, questionType: 'inference' },
      { isCorrect: true, questionType: 'inference' },
    ];
    const session = scoreReadingSession(results);
    expect(session.total).toBe(3);
    expect(session.correct).toBe(2);
    expect(session.accuracy).toBeCloseTo(2 / 3);
  });

  it('should return zeros for empty array', () => {
    const session = scoreReadingSession([]);
    expect(session.total).toBe(0);
    expect(session.correct).toBe(0);
    expect(session.accuracy).toBe(0);
    expect(session.byType).toEqual({});
  });

  it('should group results by question type', () => {
    const results = [
      { isCorrect: true, questionType: 'detail' },
      { isCorrect: false, questionType: 'detail' },
      { isCorrect: true, questionType: 'inference' },
      { isCorrect: true, questionType: 'main-idea' },
    ];
    const session = scoreReadingSession(results);

    expect(session.byType['detail']).toEqual({ total: 2, correct: 1 });
    expect(session.byType['inference']).toEqual({ total: 1, correct: 1 });
    expect(session.byType['main-idea']).toEqual({ total: 1, correct: 1 });
  });

  it('should group equivalent question types under normalized keys', () => {
    const results = [
      { isCorrect: true, questionType: ' detail ' },
      { isCorrect: false, questionType: 'Detail' },
      { isCorrect: true, questionType: ' INFERENCE ' },
      { isCorrect: true, questionType: 'main-idea' },
      { isCorrect: false, questionType: 'MAIN-IDEA' },
    ];
    const session = scoreReadingSession(results);

    expect(session.byType).toEqual({
      detail: { total: 2, correct: 1 },
      inference: { total: 1, correct: 1 },
      'main-idea': { total: 2, correct: 1 },
    });
  });

  it('should handle all correct answers', () => {
    const results = [
      { isCorrect: true, questionType: 'detail' },
      { isCorrect: true, questionType: 'inference' },
    ];
    const session = scoreReadingSession(results);
    expect(session.accuracy).toBe(1);
    expect(session.correct).toBe(2);
  });

  it('should handle all incorrect answers', () => {
    const results = [
      { isCorrect: false, questionType: 'detail' },
      { isCorrect: false, questionType: 'detail' },
    ];
    const session = scoreReadingSession(results);
    expect(session.accuracy).toBe(0);
    expect(session.byType['detail']).toEqual({ total: 2, correct: 0 });
  });

  it('should handle single question type session', () => {
    const results = [
      { isCorrect: true, questionType: 'inference' },
      { isCorrect: false, questionType: 'inference' },
      { isCorrect: true, questionType: 'inference' },
    ];
    const session = scoreReadingSession(results);
    expect(Object.keys(session.byType)).toEqual(['inference']);
    expect(session.byType['inference']).toEqual({ total: 3, correct: 2 });
  });
});
