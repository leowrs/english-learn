import { describe, it, expect } from 'vitest';
import {
  clozeBlankSchema,
  clozeQuestionSchema,
  clozeFileSchema,
} from '@/data/schemas/clozeSchema';

// ---------------------------------------------------------------------------
// Helpers: valid fixtures
// ---------------------------------------------------------------------------

function validBlank() {
  return {
    index: 0,
    answer: 'were',
    distractors: ['was', 'is', 'be'],
  };
}

function validClozeQuestion() {
  return {
    id: 'cloze-001',
    sentence: 'If I ___ you, I would accept the offer.',
    blanks: [validBlank()],
    explanation: 'The subjunctive mood requires were.',
    difficulty: 2,
    tags: ['grammar'],
  };
}

// ---------------------------------------------------------------------------
// clozeBlankSchema
// ---------------------------------------------------------------------------

describe('clozeBlankSchema', () => {
  it('accepts a valid blank', () => {
    const result = clozeBlankSchema.safeParse(validBlank());
    expect(result.success).toBe(true);
  });

  it('rejects blank with negative index', () => {
    const result = clozeBlankSchema.safeParse({ ...validBlank(), index: -1 });
    expect(result.success).toBe(false);
  });

  it('rejects blank with non-integer index', () => {
    const result = clozeBlankSchema.safeParse({ ...validBlank(), index: 1.5 });
    expect(result.success).toBe(false);
  });

  it('rejects blank with empty answer', () => {
    const result = clozeBlankSchema.safeParse({ ...validBlank(), answer: '' });
    expect(result.success).toBe(false);
  });

  it('rejects blank with wrong number of distractors', () => {
    const tooFew = { ...validBlank(), distractors: ['a', 'b'] };
    const tooMany = { ...validBlank(), distractors: ['a', 'b', 'c', 'd'] };
    expect(clozeBlankSchema.safeParse(tooFew).success).toBe(false);
    expect(clozeBlankSchema.safeParse(tooMany).success).toBe(false);
  });

  it('rejects blank with missing answer field', () => {
    const { answer, ...noAnswer } = validBlank();
    const result = clozeBlankSchema.safeParse(noAnswer);
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// clozeQuestionSchema
// ---------------------------------------------------------------------------

describe('clozeQuestionSchema', () => {
  it('accepts a valid cloze question', () => {
    const result = clozeQuestionSchema.safeParse(validClozeQuestion());
    expect(result.success).toBe(true);
  });

  it('applies default value for tags', () => {
    const { tags, ...noTags } = validClozeQuestion();
    const result = clozeQuestionSchema.safeParse(noTags);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.tags).toEqual([]);
    }
  });

  it('rejects question with empty id', () => {
    const result = clozeQuestionSchema.safeParse({
      ...validClozeQuestion(),
      id: '',
    });
    expect(result.success).toBe(false);
  });

  it('rejects question with sentence too short', () => {
    const result = clozeQuestionSchema.safeParse({
      ...validClozeQuestion(),
      sentence: 'Too short',
    });
    expect(result.success).toBe(false);
  });

  it('rejects question with empty blanks array', () => {
    const result = clozeQuestionSchema.safeParse({
      ...validClozeQuestion(),
      blanks: [],
    });
    expect(result.success).toBe(false);
  });

  it('rejects question with explanation too short', () => {
    const result = clozeQuestionSchema.safeParse({
      ...validClozeQuestion(),
      explanation: 'No',
    });
    expect(result.success).toBe(false);
  });

  it('rejects question with difficulty out of range', () => {
    const tooLow = { ...validClozeQuestion(), difficulty: 0 };
    const tooHigh = { ...validClozeQuestion(), difficulty: 6 };
    expect(clozeQuestionSchema.safeParse(tooLow).success).toBe(false);
    expect(clozeQuestionSchema.safeParse(tooHigh).success).toBe(false);
  });

  it('rejects question with missing required fields', () => {
    const result = clozeQuestionSchema.safeParse({
      id: 'cloze-001',
    });
    expect(result.success).toBe(false);
  });

  it('accepts question with multiple blanks', () => {
    const question = {
      ...validClozeQuestion(),
      blanks: [
        validBlank(),
        { index: 1, answer: 'had', distractors: ['has', 'have', 'having'] },
      ],
    };
    const result = clozeQuestionSchema.safeParse(question);
    expect(result.success).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// clozeFileSchema
// ---------------------------------------------------------------------------

describe('clozeFileSchema', () => {
  it('accepts a valid cloze file (array of questions)', () => {
    const result = clozeFileSchema.safeParse([validClozeQuestion()]);
    expect(result.success).toBe(true);
  });

  it('accepts empty array', () => {
    const result = clozeFileSchema.safeParse([]);
    expect(result.success).toBe(true);
  });

  it('rejects non-array input', () => {
    const result = clozeFileSchema.safeParse(validClozeQuestion());
    expect(result.success).toBe(false);
  });

  it('rejects array with invalid question', () => {
    const result = clozeFileSchema.safeParse([{ id: 'bad' }]);
    expect(result.success).toBe(false);
  });
});
