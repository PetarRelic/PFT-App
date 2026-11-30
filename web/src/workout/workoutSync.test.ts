import { ApiError } from '../api/ApiError';
import type { Workout, WorkoutRequest } from '../api/gymTypes';
import { addExercise, startOwn } from './draft';
import { PULL_UP_ITEM } from './gymFixtures';
import { memoryStore } from './localWorkouts';
import { WorkoutSync } from './workoutSync';

const OWNER = 'petar@mail.com';
const FINISHED = '2026-12-01T18:30:00.000Z';
const draft = addExercise(startOwn('w-1', '2026-12-01'), PULL_UP_ITEM, { date: '2026-11-28', sets: [{ reps: 8 }] }, 'en');

function serverThat(...answers: Array<'saves' | 'is offline' | 'refuses' | 'fails'>) {
  return vi.fn(async (id: string, request: WorkoutRequest): Promise<Workout> => {
    const answer = answers.shift() ?? 'saves';
    if (answer === 'is offline') throw new ApiError(0, 'NETWORK');
    if (answer === 'fails') throw new ApiError(503, 'UNKNOWN');
    if (answer === 'refuses') throw new ApiError(422, 'WORKOUT_INVALID', [{ rule: 'DATE_IN_FUTURE' }]);
    return { ...request, id, late: false, deload: false };
  });
}

async function startedSync(save = serverThat(), store = memoryStore()) {
  const sync = new WorkoutSync(store, save, OWNER);
  await sync.load();
  return { sync, save, store };
}

describe('WorkoutSync', () => {
  it('WRK-2: keeps an open workout on the phone after every change', async () => {
    const { sync, store } = await startedSync();

    await sync.keep(draft);

    expect(await store.all(OWNER)).toEqual([{ owner: OWNER, state: 'open', draft }]);
    expect(sync.status('w-1')).toBe('open');
  });

  it('WRK-1, WRK-4: sends a finished workout and forgets it once the server has it', async () => {
    const { sync, save, store } = await startedSync();

    await sync.finish(draft, FINISHED);

    expect(save).toHaveBeenCalledWith('w-1', { date: '2026-12-01', finishedAt: FINISHED, exercises: [{ exerciseId: 'pull-up', skipped: false, sets: [{ reps: 8 }] }] });
    expect(sync.status('w-1')).toBe('saved');
    expect(await store.all(OWNER)).toEqual([]);
  });

  it('WRK-3: offline, the finished workout stays on the phone as pending', async () => {
    const { sync, store } = await startedSync(serverThat('is offline'));

    await sync.finish(draft, FINISHED);

    expect(sync.status('w-1')).toBe('pending');
    expect((await store.all(OWNER))[0]).toMatchObject({ state: 'pending', finishedAt: FINISHED });
  });

  it('WRK-3: a server error keeps it pending too', async () => {
    const { sync } = await startedSync(serverThat('fails'));

    await sync.finish(draft, FINISHED);

    expect(sync.status('w-1')).toBe('pending');
  });

  it('WRK-4: pending workouts are sent again, also after the app was opened again', async () => {
    const store = memoryStore();
    const first = await startedSync(serverThat('is offline'), store);
    await first.sync.finish(draft, FINISHED);

    const reopened = await startedSync(serverThat('saves'), store);
    await reopened.sync.syncPending();

    expect(reopened.save).toHaveBeenCalledTimes(1);
    expect(reopened.sync.status('w-1')).toBe('saved');
    expect(await store.all(OWNER)).toEqual([]);
  });

  it('WRK-4: an open workout is not sent', async () => {
    const { sync, save } = await startedSync();
    await sync.keep(draft);

    await sync.syncPending();

    expect(save).not.toHaveBeenCalled();
  });

  it('WRK-5: a refused workout stays on the phone with the reason', async () => {
    const { sync, store } = await startedSync(serverThat('refuses'));

    await sync.finish(draft, FINISHED);

    expect(sync.status('w-1')).toBe('refused');
    expect((await store.all(OWNER))[0]).toMatchObject({ state: 'refused', problem: { code: 'WORKOUT_INVALID', errors: [{ rule: 'DATE_IN_FUTURE' }] } });
  });

  it('WRK-5: a refused workout can be corrected and kept open again, or discarded', async () => {
    const { sync, store } = await startedSync(serverThat('refuses'));
    await sync.finish(draft, FINISHED);

    await sync.keep(draft);
    expect((await store.all(OWNER))[0]).toEqual({ owner: OWNER, state: 'open', draft });

    await sync.discard('w-1');
    expect(await store.all(OWNER)).toEqual([]);
    expect(sync.status('w-1')).toBeUndefined();
  });

  it('tells listeners about every change, with a new snapshot', async () => {
    const { sync } = await startedSync(serverThat('is offline'));
    const listener = vi.fn();
    sync.subscribe(listener);
    const before = sync.snapshot();

    await sync.finish(draft, FINISHED);

    expect(listener).toHaveBeenCalled();
    expect(sync.snapshot()).not.toBe(before);
    expect(sync.snapshot().workouts.map((workout) => workout.state)).toEqual(['pending']);
  });

  it('WRK-4: sends a workout only once while a send is still running', async () => {
    const { sync, save } = await startedSync(serverThat('is offline'));
    await sync.finish(draft, FINISHED);

    await Promise.all([sync.syncPending(), sync.syncPending()]);

    expect(save).toHaveBeenCalledTimes(2);
  });
});
