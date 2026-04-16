import { describe, it, expect } from 'vitest';
import {
  writingPromptSchema,
  writingFileSchema,
} from '@/data/schemas/writingSchema';

// ---------------------------------------------------------------------------
// Helpers: valid fixtures
// ---------------------------------------------------------------------------

function validWritingPrompt() {
  return {
    id: 'writing-001',
    type: 'rewrite' as const,
    prompt: 'Rewrite the following sentence using a passive voice.',
    referenceAnswer: 'The cake was eaten by the children.',
    keywords: ['was', 'eaten', 'by'],
    hints: ['Use past participle'],
    difficulty: 2,
    tags: ['passive-voice'],
  };
}

// ---------------------------------------------------------------------------
// writingPromptSchema
// ---------------------------------------------------------------------------

describe('writingPromptSchema', () => {
  it('accepts a valid writing prompt', () => {
    const result = writingPromptSchema.safeParse(validWritingPrompt());
    expect(result.success).toBe(true);
  });

  it('accepts prompt with type "compose"', () => {
    const result = writingPromptSchema.safeParse({
      ...validWritingPrompt(),
      type: 'compose',
    });
    expect(result.success).toBe(true);
  });

  it('applies default value for hints', () => {
    const { hints, ...noHints } = validWritingPrompt();
    const result = writingPromptSchema.safeParse(noHints);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.hints).toEqual([]);
    }
  });

  it('applies default value for tags', () => {
    const { tags, ...noTags } = validWritingPrompt();
    const result = writingPromptSchema.safeParse(noTags);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.tags).toEqual([]);
    }
  });

  it('rejects prompt with empty id', () => {
    const result = writingPromptSchema.safeParse({
      ...validWritingPrompt(),
      id: '',
    });
    expect(result.success).toBe(false);
  });

  it('rejects prompt with invalid type', () => {
    const result = writingPromptSchema.safeParse({
      ...validWritingPrompt(),
      type: 'translate',
    });
    expect(result.success).toBe(false);
  });

  it('rejects prompt with text too short', () => {
    const result = writingPromptSchema.safeParse({
      ...validWritingPrompt(),
      prompt: 'Too short',
    });
    expect(result.success).toBe(false);
  });

  it('rejects prompt with referenceAnswer too short', () => {
    const result = writingPromptSchema.safeParse({
      ...validWritingPrompt(),
      referenceAnswer: 'No',
    });
    expect(result.success).toBe(false);
  });

  it('rejects prompt with empty keywords array', () => {
    const result = writingPromptSchema.safeParse({
      ...validWritingPrompt(),
      keywords: [],
    });
    expect(result.success).toBe(false);
  });

  it('rejects prompt with difficulty out of range', () => {
    const tooLow = { ...validWritingPrompt(), difficulty: 0 };
    const tooHigh = { ...validWritingPrompt(), difficulty: 6 };
    expect(writingPromptSchema.safeParse(tooLow).success).toBe(false);
    expect(writingPromptSchema.safeParse(tooHigh).success).toBe(false);
  });

  it('rejects prompt with missing required fields', () => {
    const result = writingPromptSchema.safeParse({ id: 'writing-001' });
    expect(result.success).toBe(false);
  });

  it('accepts boundary difficulty values', () => {
    const d1 = { ...validWritingPrompt(), difficulty: 1 };
    const d5 = { ...validWritingPrompt(), difficulty: 5 };
    expect(writingPromptSchema.safeParse(d1).success).toBe(true);
    expect(writingPromptSchema.safeParse(d5).success).toBe(true);
  });

  it('rejects non-integer difficulty', () => {
    const result = writingPromptSchema.safeParse({
      ...validWritingPrompt(),
      difficulty: 2.5,
    });
    expect(result.success).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// writingFileSchema
// ---------------------------------------------------------------------------

describe('writingFileSchema', () => {
  it('accepts a valid writing file (array of prompts)', () => {
    const result = writingFileSchema.safeParse([validWritingPrompt()]);
    expect(result.success).toBe(true);
  });

  it('accepts empty array', () => {
    const result = writingFileSchema.safeParse([]);
    expect(result.success).toBe(true);
  });

  it('rejects non-array input', () => {
    const result = writingFileSchema.safeParse(validWritingPrompt());
    expect(result.success).toBe(false);
  });

  it('rejects array with invalid prompt', () => {
    const result = writingFileSchema.safeParse([{ id: 'bad' }]);
    expect(result.success).toBe(false);
  });
});
