import { useCallback, useEffect, useState, type DependencyList } from 'react';

/** PERF-7: after this long without an answer the API is probably waking up. */
export const SLOW_AFTER_MS = 3000;

export type Loaded<T> = { status: 'loading'; slow: boolean } | { status: 'ready'; value: T } | { status: 'failed' };

/**
 * HOME-01i: loads one card's data on its own, with a retry after a failure. A reload (new deps) keeps the last value
 * on screen until the new one arrives, so the card doesn't flash back to its skeleton.
 */
export function useLoaded<T>(load: () => Promise<T>, deps: DependencyList) {
  const [state, setState] = useState<Loaded<T>>({ status: 'loading', slow: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const slowTimer = setTimeout(() => {
      if (active) setState((current) => (current.status === 'loading' ? { status: 'loading', slow: true } : current));
    }, SLOW_AFTER_MS);
    load()
      .then((value) => active && setState({ status: 'ready', value }))
      .catch(() => active && setState((current) => (current.status === 'ready' ? current : { status: 'failed' })))
      .finally(() => clearTimeout(slowTimer));
    return () => {
      active = false;
      clearTimeout(slowTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the caller lists what the load depends on
  }, [...deps, attempt]);

  const retry = useCallback(() => {
    setState({ status: 'loading', slow: false });
    setAttempt((current) => current + 1);
  }, []);

  return { state, retry };
}
