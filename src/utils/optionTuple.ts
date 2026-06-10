import { shuffle } from './shuffle';

export type FourOptions = readonly [string, string, string, string];
export type FourItems<T> = readonly [T, T, T, T];
export type FourOptionIndex = 0 | 1 | 2 | 3;

const FOUR_OPTION_INDICES = [0, 1, 2, 3] as const;

export function toFourItems<T>(items: readonly T[], fallback: T): FourItems<T> {
  return [
    items[0] ?? fallback,
    items[1] ?? fallback,
    items[2] ?? fallback,
    items[3] ?? fallback,
  ];
}

export function toFourOptions(options: readonly string[], fallback: string): FourOptions {
  return toFourItems(options, fallback);
}

export function findFourItemIndex<T>(
  items: FourItems<T>,
  predicate: (item: T, index: FourOptionIndex) => boolean,
): FourOptionIndex {
  for (const index of FOUR_OPTION_INDICES) {
    if (predicate(items[index], index)) {
      return index;
    }
  }

  throw new Error('Expected one of four options to match');
}

export function findFourOptionIndex(
  options: FourOptions,
  predicate: (option: string, index: FourOptionIndex) => boolean,
): FourOptionIndex {
  return findFourItemIndex(options, predicate);
}

export function shuffleFourOptions(options: FourOptions): FourOptions {
  return toFourOptions(shuffle(options), options[0]);
}
