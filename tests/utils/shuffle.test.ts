import { describe, expect, it } from 'vitest';
import { shuffle } from '../../src/utils/shuffle';

function sequenceRng(values: readonly number[]): () => number {
  let index = 0;
  return () => values[index++] ?? 0;
}

describe('shuffle', () => {
  it('returns a shuffled copy without mutating the input', () => {
    const values = ['alpha', 'beta', 'gamma', 'delta'];

    const shuffled = shuffle(values, sequenceRng([0, 0.5, 0]));

    expect(shuffled).toEqual(['gamma', 'delta', 'beta', 'alpha']);
    expect(values).toEqual(['alpha', 'beta', 'gamma', 'delta']);
    expect(shuffled).not.toBe(values);
  });

  it('handles empty and single-item arrays as new arrays', () => {
    const empty: readonly string[] = [];
    const single = ['only'] as const;

    expect(shuffle(empty, sequenceRng([0]))).toEqual([]);
    expect(shuffle(empty, sequenceRng([0]))).not.toBe(empty);
    expect(shuffle(single, sequenceRng([0]))).toEqual(['only']);
    expect(shuffle(single, sequenceRng([0]))).not.toBe(single);
  });

  it('clamps out-of-range random values to valid shuffle indices', () => {
    const values = ['alpha', 'beta', 'gamma', 'delta'];

    expect(shuffle(values, sequenceRng([1, Number.POSITIVE_INFINITY, -1]))).toEqual([
      'beta',
      'gamma',
      'alpha',
      'delta',
    ]);
  });
});
