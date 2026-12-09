import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useCurrentLocalDateKey } from '../../src/hooks/useCurrentLocalDateKey';

afterEach(() => {
  vi.useRealTimers();
});

describe('useCurrentLocalDateKey', () => {
  it('refreshes after the device crosses local midnight', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 3, 25, 23, 59, 59, 500));
    const { result } = renderHook(() => useCurrentLocalDateKey());

    expect(result.current).toBe('2026-04-25');

    act(() => {
      vi.advanceTimersByTime(1_000);
    });

    expect(result.current).toBe('2026-04-26');
  });

  it('refreshes when the window regains focus after sleep', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 3, 25, 12, 0, 0));
    const { result } = renderHook(() => useCurrentLocalDateKey());

    vi.setSystemTime(new Date(2026, 3, 26, 8, 0, 0));
    act(() => window.dispatchEvent(new Event('focus')));

    expect(result.current).toBe('2026-04-26');
  });
});
