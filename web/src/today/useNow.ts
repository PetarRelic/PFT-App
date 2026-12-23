import { useEffect, useState } from 'react';

/** ORG-1e: the time when Today was opened or last came back from the background. */
export function useNow(now: () => Date): Date {
  const [seenAt, setSeenAt] = useState(now);
  useEffect(() => {
    const look = () => {
      if (document.visibilityState === 'visible') {
        setSeenAt(now());
      }
    };
    document.addEventListener('visibilitychange', look);
    window.addEventListener('pageshow', look);
    return () => {
      document.removeEventListener('visibilitychange', look);
      window.removeEventListener('pageshow', look);
    };
  }, [now]);
  return seenAt;
}
