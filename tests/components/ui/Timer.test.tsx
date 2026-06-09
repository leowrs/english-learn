import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { Timer, useTimer } from '../../../src/components/ui/Timer';

function TimerHookProbe({
  initialSeconds,
  mode = 'countdown',
}: {
  readonly initialSeconds: number;
  readonly mode?: 'countup' | 'countdown';
}) {
  const timer = useTimer(mode, initialSeconds);

  return (
    <div>
      <span data-testid="seconds">{timer.seconds}</span>
      <button type="button" onClick={timer.start}>start</button>
      <button type="button" onClick={timer.reset}>reset</button>
    </div>
  );
}

describe('Timer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resets countdown display and cadence when initialSeconds changes', () => {
    const { rerender } = render(<Timer mode="countdown" initialSeconds={5} />);

    expect(screen.getByText('00:05')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(screen.getByText('00:05')).toBeInTheDocument();

    rerender(<Timer mode="countdown" initialSeconds={10} />);

    expect(screen.getByText('00:10')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(99);
    });
    expect(screen.getByText('00:10')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByText('00:10')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(screen.getByText('00:09')).toBeInTheDocument();
  });

  it('resets useTimer countdown state to the latest initialSeconds prop', () => {
    const { rerender } = render(<TimerHookProbe initialSeconds={3} />);

    expect(screen.getByTestId('seconds')).toHaveTextContent('3');

    act(() => {
      screen.getByRole('button', { name: 'start' }).click();
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId('seconds')).toHaveTextContent('2');

    rerender(<TimerHookProbe initialSeconds={8} />);
    expect(screen.getByTestId('seconds')).toHaveTextContent('8');

    act(() => {
      vi.advanceTimersByTime(999);
    });
    expect(screen.getByTestId('seconds')).toHaveTextContent('8');

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(screen.getByTestId('seconds')).toHaveTextContent('7');
  });

  it('resets display and hook state when switching to countup mode', () => {
    const { rerender } = render(<Timer mode="countdown" initialSeconds={5} />);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByText('00:04')).toBeInTheDocument();

    rerender(<Timer mode="countup" initialSeconds={5} />);
    expect(screen.getByText('00:00')).toBeInTheDocument();

    const hook = render(<TimerHookProbe mode="countdown" initialSeconds={5} />);
    act(() => {
      hook.getByRole('button', { name: 'start' }).click();
    });
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(hook.getByTestId('seconds')).toHaveTextContent('4');

    hook.rerender(<TimerHookProbe mode="countup" initialSeconds={5} />);
    expect(hook.getByTestId('seconds')).toHaveTextContent('0');
  });
});
