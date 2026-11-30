import 'fake-indexeddb/auto';
import { today } from '../workout/gymFixtures';
import { indexedDbTodayCache } from './todayCache';

describe('indexedDbTodayCache', () => {
  it('PWA-6: keeps one copy that survives a reload, and clears it', async () => {
    const snapshot = { owner: 'petar@mail.com', disclaimerVersion: 1, savedAt: '2026-12-01T07:14:00.000Z', date: '2026-12-01', today: today() };
    await indexedDbTodayCache().save(snapshot);

    expect(await indexedDbTodayCache().load()).toEqual(snapshot);

    await indexedDbTodayCache().clear();
    expect(await indexedDbTodayCache().load()).toBeUndefined();
  });
});
