/**
 * formatTime utility tests.
 */

import { describe, it, expect } from 'vitest';
import { formatTime } from '../../src/utils/formatTime';

describe('formatTime', () => {
  it('formats seconds only when under 1 minute', () => {
    expect(formatTime(5000)).toBe('5s');
    expect(formatTime(45000)).toBe('45s');
  });

  it('formats minutes and seconds', () => {
    expect(formatTime(65000)).toBe('1m 5s');
    expect(formatTime(125000)).toBe('2m 5s');
  });

  it('handles zero', () => {
    expect(formatTime(0)).toBe('0s');
  });

  it('handles exact minutes', () => {
    expect(formatTime(60000)).toBe('1m 0s');
    expect(formatTime(120000)).toBe('2m 0s');
  });

  it('floors partial seconds', () => {
    expect(formatTime(1500)).toBe('1s');
    expect(formatTime(999)).toBe('0s');
  });

  it('clamps negative and non-finite values to zero', () => {
    expect(formatTime(-1)).toBe('0s');
    expect(formatTime(-65000)).toBe('0s');
    expect(formatTime(Number.NaN)).toBe('0s');
    expect(formatTime(Number.POSITIVE_INFINITY)).toBe('0s');
  });
});
