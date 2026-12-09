import { useEffect, useState } from 'react';
import { getLocalDateKey } from '../utils/localDate';

const MIDNIGHT_SAFETY_DELAY_MS = 100;

function millisecondsUntilNextLocalDay(now: Date): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
  );
  return Math.max(1, nextMidnight.getTime() - now.getTime() + MIDNIGHT_SAFETY_DELAY_MS);
}

/** Keep day-scoped game state synchronized across midnight and device sleep. */
export function useCurrentLocalDateKey(): string {
  const [dateKey, setDateKey] = useState(() => getLocalDateKey());

  useEffect(() => {
    let timeoutId: number | undefined;

    const scheduleRefresh = () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }

      const now = new Date();
      setDateKey(getLocalDateKey(now));
      timeoutId = window.setTimeout(scheduleRefresh, millisecondsUntilNextLocalDay(now));
    };

    scheduleRefresh();
    window.addEventListener('focus', scheduleRefresh);
    document.addEventListener('visibilitychange', scheduleRefresh);

    return () => {
      if (timeoutId !== undefined) {
        window.clearTimeout(timeoutId);
      }
      window.removeEventListener('focus', scheduleRefresh);
      document.removeEventListener('visibilitychange', scheduleRefresh);
    };
  }, []);

  return dateKey;
}
