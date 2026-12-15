import { useEffect, useState } from 'react';
import { todayISO } from '../lib/date';

/** Returns today's local YYYY-MM-DD and rolls over at local midnight or tab wake. */
export function useToday(): string {
  const [today, setToday] = useState<string>(todayISO);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    function arm() {
      const now = new Date();
      const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const ms = Math.max(100, nextMidnight.getTime() - now.getTime() + 50);
      timer = setTimeout(() => {
        setToday(todayISO());
        arm();
      }, ms);
    }

    function onVisibility() {
      if (document.visibilityState === 'visible') {
        setToday(todayISO());
      }
    }

    arm();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      if (timer) clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return today;
}
