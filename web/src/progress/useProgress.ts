import { useCallback, useEffect, useState } from 'react';
import type { ChartRange, Progress } from '../api/progressTypes';
import type { ProgressApi } from './progressApi';

/** Loads the progress for a range, and loads it again after a change; the version counts the changes. */
export function useProgress(api: ProgressApi, range: ChartRange, refreshKey = 0) {
  const [progress, setProgress] = useState<Progress>();
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    void api
      .getProgress(range)
      .then((result) => active && setProgress(result))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [api, range, version, refreshKey]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  return { progress, version, reload };
}
