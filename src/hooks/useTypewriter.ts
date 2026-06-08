/**
 * useTypewriter — gradually reveals text character by character.
 * Core visual novel effect for dialogue display.
 */

import { useState, useEffect, useCallback, useRef } from 'react';

export interface UseTypewriterOptions {
  readonly text: string;
  readonly speed?: number;
  readonly onComplete?: () => void;
}

export interface UseTypewriterResult {
  readonly displayedText: string;
  readonly isComplete: boolean;
  readonly skip: () => void;
  readonly reset: () => void;
}

export function useTypewriter({
  text,
  speed = 30,
  onComplete,
}: UseTypewriterOptions): UseTypewriterResult {
  const [displayedText, setDisplayedText] = useState('');
  const [isComplete, setIsComplete] = useState(false);
  const indexRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isCompleteRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const skip = useCallback(() => {
    clearTimer();
    setDisplayedText(text);
    if (isCompleteRef.current) {
      setIsComplete(true);
      return;
    }
    isCompleteRef.current = true;
    setIsComplete(true);
    onCompleteRef.current?.();
  }, [text, clearTimer]);

  const reset = useCallback(() => {
    clearTimer();
    indexRef.current = 0;
    isCompleteRef.current = false;
    setDisplayedText('');
    setIsComplete(false);
  }, [clearTimer]);

  useEffect(() => {
    indexRef.current = 0;
    isCompleteRef.current = false;
    setDisplayedText('');
    setIsComplete(false);

    if (text.length === 0) {
      isCompleteRef.current = true;
      setIsComplete(true);
      return;
    }

    timerRef.current = setInterval(() => {
      indexRef.current += 1;
      const nextText = text.slice(0, indexRef.current);
      setDisplayedText(nextText);

      if (indexRef.current >= text.length) {
        clearTimer();
        isCompleteRef.current = true;
        setIsComplete(true);
        onCompleteRef.current?.();
      }
    }, speed);

    return clearTimer;
  }, [text, speed, clearTimer]);

  return { displayedText, isComplete, skip, reset };
}
