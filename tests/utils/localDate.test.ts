import { describe, expect, it } from 'vitest';
import { getLocalDateKey, shiftLocalDate } from '../../src/utils/localDate';

describe('local date utilities', () => {
  it('uses the device calendar date near local midnight', () => {
    const localTime = new Date(2026, 3, 25, 0, 30, 0);

    expect(getLocalDateKey(localTime)).toBe('2026-04-25');
  });

  it('shifts dates using calendar days without UTC boundary drift', () => {
    const localTime = new Date(2026, 0, 1, 0, 30, 0);

    expect(shiftLocalDate(localTime, -1)).toBe('2025-12-31');
  });
});
