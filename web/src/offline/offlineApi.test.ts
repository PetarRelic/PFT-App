import { ApiError } from '../api/ApiError';
import { mealDay } from '../meals/mealsFixtures';
import { progress } from '../progress/progressFixtures';
import { fakeApi } from '../test/fakeApi';
import { today } from '../workout/gymFixtures';
import { offlineApi, rememberingApi } from './offlineApi';
import { memoryTodayCache, merged, type TodaySnapshot } from './todayCache';

const OWNER = { email: 'petar@mail.com', disclaimerVersion: 1 };
/** 08:14 in Belgrade on Tuesday 1 Dec 2026. */
const MORNING = new Date('2026-12-01T07:14:00Z');

function snapshot(overrides: Partial<TodaySnapshot> = {}): TodaySnapshot {
  return { owner: OWNER.email, disclaimerVersion: 1, savedAt: MORNING.toISOString(), date: '2026-12-01', today: today(), mealDay: mealDay(), progress: progress(), ...overrides };
}

async function settled() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe('PWA-5, PWA-6: the copy of Today on this phone', () => {
  it("PWA-5: today's plan, meals and progress are kept as they are read", async () => {
    const cache = memoryTodayCache();
    const api = rememberingApi(fakeApi(), cache, OWNER, () => MORNING);

    await api.getToday();
    await api.getMealDay('2026-12-01');
    await api.getProgress('FOUR_WEEKS');
    await settled();

    expect(await cache.load()).toEqual(snapshot());
  });

  it('PWA-6: other days and longer chart ranges are not kept', async () => {
    const cache = memoryTodayCache();
    const api = rememberingApi(fakeApi(), cache, OWNER, () => MORNING);

    await api.getMealDay('2026-12-02');
    await api.getProgress('ALL');
    await settled();

    expect(await cache.load()).toBeUndefined();
  });

  it('PWA-6: a new day or another account starts a fresh copy', () => {
    const base = { owner: OWNER.email, disclaimerVersion: 1, savedAt: MORNING.toISOString(), date: '2026-12-02' };

    expect(merged(snapshot(), base, { today: today() })).toEqual({ ...base, today: today() });
    expect(merged(snapshot(), { ...base, date: '2026-12-01', owner: 'ana@mail.com' }, {}).mealDay).toBeUndefined();
    expect(merged(snapshot(), { ...base, date: '2026-12-01' }, {}).mealDay).toEqual(mealDay());
  });

  it('PWA-5: a failing cache never makes the read fail', async () => {
    const cache = { load: vi.fn(async () => undefined), save: vi.fn(async () => Promise.reject(new Error('full'))), clear: vi.fn() };

    await expect(rememberingApi(fakeApi(), cache, OWNER, () => MORNING).getToday()).resolves.toEqual(today());
  });

  it('PWA-5: offline, Today reads come from the copy', async () => {
    const api = offlineApi(fakeApi(), snapshot());

    await expect(api.getToday()).resolves.toEqual(today());
    await expect(api.getMealDay('2026-12-01')).resolves.toEqual(mealDay());
    await expect(api.getProgress('FOUR_WEEKS')).resolves.toEqual(progress());
  });

  it('PWA-6: offline, anything not in the copy fails as offline', async () => {
    const api = offlineApi(fakeApi(), snapshot({ progress: undefined }));

    await expect(api.getMealDay('2026-12-02')).rejects.toEqual(new ApiError(0, 'NETWORK'));
    await expect(api.getProgress('FOUR_WEEKS')).rejects.toEqual(new ApiError(0, 'NETWORK'));
  });
});
