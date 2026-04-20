/**
 * useTypewriter hook tests.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTypewriter } from '../../src/hooks/useTypewriter';

describe('useTypewriter', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it('reveals text incrementally and calls onComplete at the end', () => {
    const onComplete = vi.fn();

    const { result } = renderHook(() =>
      useTypewriter({
        text: 'word',
        speed: 10,
        onComplete,
      }),
    );

    expect(result.current.displayedText).toBe('');
    expect(result.current.isComplete).toBe(false);

    act(() => {
      vi.advanceTimersByTime(10);
    });
    expect(result.current.displayedText).toBe('w');

    act(() => {
      vi.advanceTimersByTime(20);
    });
    expect(result.current.displayedText).toBe('wor');
    expect(result.current.isComplete).toBe(false);

    act(() => {
      vi.advanceTimersByTime(10);
    });

    expect(result.current.displayedText).toBe('word');
    expect(result.current.isComplete).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('skip reveals the full text immediately and triggers onComplete', () => {
    const onComplete = vi.fn();

    const { result } = renderHook(() =>
      useTypewriter({
        text: 'skip me',
        speed: 10,
        onComplete,
      }),
    );

    act(() => {
      vi.advanceTimersByTime(10);
      result.current.skip();
    });

    expect(result.current.displayedText).toBe('skip me');
    expect(result.current.isComplete).toBe(true);
    expect(onComplete).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(100);
    });

    expect(result.current.displayedText).toBe('skip me');
  });

  it('reset clears the text and stops the current reveal', () => {
    const { result } = renderHook(() =>
      useTypewriter({
        text: 'reset',
        speed: 10,
      }),
    );

    act(() => {
      vi.advanceTimersByTime(20);
    });

    expect(result.current.displayedText).toBe('re');

    act(() => {
      result.current.reset();
    });

    expect(result.current.displayedText).toBe('');
    expect(result.current.isComplete).toBe(false);

    act(() => {
      vi.advanceTimersByTime(50);
    });

    expect(result.current.displayedText).toBe('');
  });
});
