import { useCallback, useEffect, useState } from 'react';
import type { MealDay } from '../api/mealTypes';

/** Loads one day of meals, and loads it again after a change here or elsewhere (dataVersion). */
export function useMealDay(load: (date: string) => Promise<MealDay>, date: string, dataVersion = 0) {
  const [day, setDay] = useState<MealDay>();
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    void load(date)
      .then((result) => {
        if (active) {
          setDay(result);
          setFailed(false);
        }
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [load, date, version, dataVersion]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  return { day: day?.date === date ? day : undefined, failed, reload };
}
