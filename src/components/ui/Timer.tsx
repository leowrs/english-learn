import { useState, useEffect, useCallback, useRef } from 'react';

export interface TimerProps {
  readonly mode: 'countup' | 'countdown';
  readonly initialSeconds?: number;
  readonly running?: boolean;
  readonly onTimeUp?: () => void;
  readonly className?: string;
}

export function Timer({
  mode,
  initialSeconds = 0,
  running = true,
  onTimeUp,
  className = '',
}: TimerProps) {
  const [seconds, setSeconds] = useState(
    mode === 'countdown' ? initialSeconds : 0,
  );
  const onTimeUpRef = useRef(onTimeUp);
  onTimeUpRef.current = onTimeUp;

  useEffect(() => {
    setSeconds(mode === 'countdown' ? initialSeconds : 0);
  }, [mode, initialSeconds]);

  useEffect(() => {
    if (!running) return;

    const interval = setInterval(() => {
      setSeconds((prev) => {
        if (mode === 'countdown') {
          const next = prev - 1;
          if (next <= 0) {
            clearInterval(interval);
            onTimeUpRef.current?.();
            return 0;
          }
          return next;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [running, mode, initialSeconds]);

  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  const display = minutes.toString().padStart(2, '0') + ':' + secs.toString().padStart(2, '0');

  const isLow = mode === 'countdown' && seconds <= 10 && seconds > 0;

  return (
    <div
      className={'font-mono text-lg ' + className}
      style={{
        color: isLow ? '#e74c3c' : 'var(--color-academy-text)',
      }}
    >
      {display}
    </div>
  );
}

export function useTimer(mode: 'countup' | 'countdown' = 'countup', initialSeconds = 0) {
  const [seconds, setSeconds] = useState(
    mode === 'countdown' ? initialSeconds : 0,
  );
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    setSeconds(mode === 'countdown' ? initialSeconds : 0);
  }, [mode, initialSeconds]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => {
      setSeconds((prev) => {
        if (mode === 'countdown') {
          if (prev <= 1) {
            setIsRunning(false);
            return 0;
          }
          return prev - 1;
        }
        return prev + 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning, mode, initialSeconds]);

  const start = useCallback(() => setIsRunning(true), []);
  const stop = useCallback(() => setIsRunning(false), []);
  const reset = useCallback(() => {
    setSeconds(mode === 'countdown' ? initialSeconds : 0);
    setIsRunning(false);
  }, [mode, initialSeconds]);

  return { seconds, isRunning, start, stop, reset, elapsedMs: seconds * 1000 };
}
