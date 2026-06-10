import { describe, expect, it } from 'vitest';

import {
  findFourItemIndex,
  findFourOptionIndex,
  toFourItems,
  shuffleFourOptions,
  toFourOptions,
} from '../../src/utils/optionTuple';

describe('optionTuple utilities', () => {
  it('keeps exactly four options as a typed tuple without mutating the input', () => {
    const options = ['alpha', 'beta', 'gamma', 'delta'];

    const tuple = toFourOptions(options, 'fallback');

    expect(tuple).toEqual(['alpha', 'beta', 'gamma', 'delta']);
    expect(options).toEqual(['alpha', 'beta', 'gamma', 'delta']);
  });

  it('pads short option lists with the provided fallback', () => {
    const tuple = toFourOptions(['answer', 'distractor'], 'placeholder');

    expect(tuple).toEqual(['answer', 'distractor', 'placeholder', 'placeholder']);
  });

  it('truncates extra options to the first four entries', () => {
    const tuple = toFourOptions(['answer', 'a', 'b', 'c', 'extra'], 'fallback');

    expect(tuple).toEqual(['answer', 'a', 'b', 'c']);
  });

  it('normalizes structured items without losing their metadata', () => {
    const fallback = { opt: 'fallback', isCorrect: false };
    const tuple = toFourItems(
      [
        { opt: 'answer', isCorrect: true },
        { opt: 'a', isCorrect: false },
      ],
      fallback,
    );

    expect(tuple).toEqual([
      { opt: 'answer', isCorrect: true },
      { opt: 'a', isCorrect: false },
      fallback,
      fallback,
    ]);
  });

  it('finds a matching four-option index', () => {
    const tuple = toFourOptions(['answer', 'a', 'b', 'c'], 'fallback');

    expect(findFourOptionIndex(tuple, (option) => option === 'b')).toBe(2);
  });

  it('finds a matching structured item index', () => {
    const tuple = toFourItems(
      [
        { opt: 'answer', isCorrect: false },
        { opt: 'a', isCorrect: false },
        { opt: 'b', isCorrect: true },
        { opt: 'c', isCorrect: false },
      ],
      { opt: 'fallback', isCorrect: false },
    );

    expect(findFourItemIndex(tuple, (item) => item.isCorrect)).toBe(2);
  });

  it('throws when no four-option index matches', () => {
    const tuple = toFourOptions(['answer', 'a', 'b', 'c'], 'fallback');

    expect(() => findFourOptionIndex(tuple, (option) => option === 'missing')).toThrow(
      'Expected one of four options to match',
    );
  });

  it('shuffles four options without changing the option count or input tuple', () => {
    const tuple = toFourOptions(['answer', 'a', 'b', 'c'], 'fallback');

    const shuffled = shuffleFourOptions(tuple);

    expect(shuffled).toHaveLength(4);
    expect([...shuffled].sort()).toEqual(['a', 'answer', 'b', 'c']);
    expect(tuple).toEqual(['answer', 'a', 'b', 'c']);
  });
});
