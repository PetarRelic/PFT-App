import 'fake-indexeddb/auto';
import { indexedDbStore, memoryStore, type LocalWorkout } from './localWorkouts';
import { startOwn } from './draft';

function local(id: string, owner = 'petar@mail.com'): LocalWorkout {
  return { owner, state: 'open', draft: startOwn(id, '2026-12-01') };
}

describe.each([
  ['IndexedDB', () => indexedDbStore(`pft-test-${Math.random()}`)],
  ['memory', () => memoryStore()],
])('WRK-2: the %s store keeps workouts on the phone', (_, makeStore) => {
  it('keeps, replaces and removes a workout by id', async () => {
    const store = makeStore();

    await store.put(local('a'));
    await store.put(local('b'));
    await store.put({ ...local('a'), state: 'pending' });
    await store.remove('b');

    expect(await store.all('petar@mail.com')).toEqual([{ ...local('a'), state: 'pending' }]);
  });

  it('WRK-6: gives each user only their own workouts', async () => {
    const store = makeStore();

    await store.put(local('a'));
    await store.put(local('b', 'ana@mail.com'));

    expect((await store.all('ana@mail.com')).map((workout) => workout.draft.id)).toEqual(['b']);
  });
});
