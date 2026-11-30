import { ApiError } from '../api/ApiError';
import type { PftApi } from '../api/apiClient';
import { belgradeToday } from '../workout/gymText';
import { merged, type SnapshotPart, type TodayCache, type TodaySnapshot } from './todayCache';

interface Owner {
  email: string;
  disclaimerVersion: number;
}

/**
 * PWA-5: while online, every Today read (today's plan, today's meals, the last 4 weeks of progress) is also kept on
 * this phone. Saving the copy never makes the read fail.
 */
export function rememberingApi(api: PftApi, cache: TodayCache, owner: Owner, now: () => Date = () => new Date()): PftApi {
  let writing = Promise.resolve();

  function remember(part: SnapshotPart) {
    const at = now();
    const base = { owner: owner.email, disclaimerVersion: owner.disclaimerVersion, savedAt: at.toISOString(), date: belgradeToday(at) };
    writing = writing
      .then(async () => cache.save(merged(await cache.load(), base, part)))
      .catch(() => undefined);
  }

  return {
    ...api,
    getToday: async () => {
      const today = await api.getToday();
      remember({ today });
      return today;
    },
    getMealDay: async (date) => {
      const mealDay = await api.getMealDay(date);
      if (date === belgradeToday(now())) remember({ mealDay });
      return mealDay;
    },
    getProgress: async (range) => {
      const progress = await api.getProgress(range);
      if (range === undefined || range === 'FOUR_WEEKS') remember({ progress });
      return progress;
    },
  };
}

/** PWA-5: offline, Today reads come from the copy on this phone; every other call goes out and fails as offline. */
export function offlineApi(api: PftApi, snapshot: TodaySnapshot): PftApi {
  const kept = <T>(value: T | undefined) => (value === undefined ? Promise.reject(new ApiError(0, 'NETWORK')) : Promise.resolve(value));
  return {
    ...api,
    getToday: () => kept(snapshot.today),
    getMealDay: (date) => kept(date === snapshot.date ? snapshot.mealDay : undefined),
    getProgress: (range) => kept(range === undefined || range === 'FOUR_WEEKS' ? snapshot.progress : undefined),
  };
}
