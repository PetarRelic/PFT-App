import { createApiClient } from './apiClient';

type Call = { path: string; method?: string; body?: unknown };

function recordingFetch(answer: unknown = {}) {
  const calls: Call[] = [];
  const fetcher = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push({ path: String(input), method: init.method, body: init.body ? JSON.parse(String(init.body)) : undefined });
    return new Response(JSON.stringify(answer), { status: 200, headers: { 'Content-Type': 'application/json' } });
  });
  return { api: createApiClient(fetcher as unknown as typeof fetch), calls };
}

describe('API-1: gym calls follow the contract paths', () => {
  it('GYM-01: reads this week, or the week of a given day', async () => {
    const { api, calls } = recordingFetch();

    await api.getWeekPlan();
    await api.getWeekPlan('2026-12-07');

    expect(calls.map((call) => call.path)).toEqual(['/api/plan/week', '/api/plan/week?date=2026-12-07']);
  });

  it('GYM-02: reads today', async () => {
    const { api, calls } = recordingFetch();

    await api.getToday();

    expect(calls[0]).toMatchObject({ path: '/api/plan/today', method: 'GET' });
  });

  it('GYM-06: saves moved days', async () => {
    const { api, calls } = recordingFetch();

    await api.moveTrainingDays(['MONDAY', 'WEDNESDAY', 'FRIDAY']);

    expect(calls[0]).toEqual({ path: '/api/plan/schedule', method: 'PUT', body: { trainingDays: ['MONDAY', 'WEDNESDAY', 'FRIDAY'] } });
  });

  it('GYM-07g: switches the plan off', async () => {
    const { api, calls } = recordingFetch();

    await api.setFollowPlan(false);

    expect(calls[0]).toEqual({ path: '/api/plan/follow', method: 'PUT', body: { followPlan: false } });
  });

  it('GYM-05a: reads the swap options of one planned exercise', async () => {
    const { api, calls } = recordingFetch([]);

    await api.getSwapOptions('2026-12-01', 2);

    expect(calls[0]?.path).toBe('/api/plan/sessions/2026-12-01/exercises/2/alternatives');
  });

  it('GYM-07b, GYM-07c: lists exercises and adds an own one', async () => {
    const { api, calls } = recordingFetch();

    await api.listExercises();
    await api.createOwnExercise({ name: 'Sled push', bodyweight: false });

    expect(calls[0]).toMatchObject({ path: '/api/exercises', method: 'GET' });
    expect(calls[1]).toEqual({ path: '/api/exercises', method: 'POST', body: { name: 'Sled push', bodyweight: false } });
  });

  it('GYM-03e: reads the last result, with the own exercise id made safe for the path', async () => {
    const { api, calls } = recordingFetch({ lastResult: { date: '2026-11-30', sets: [{ reps: 10 }] } });

    const result = await api.getLastResult('own:4f1c');

    expect(calls[0]?.path).toBe('/api/exercises/own%3A4f1c/last-result');
    expect(result).toEqual({ date: '2026-11-30', sets: [{ reps: 10 }] });
  });

  it('GYM-03e: a never logged exercise has no last result', async () => {
    const { api } = recordingFetch({});

    expect(await api.getLastResult('barbell-bench-press')).toBeUndefined();
  });

  it('GYM-07d: lists workouts between two days or the latest ones', async () => {
    const { api, calls } = recordingFetch([]);

    await api.listWorkouts({ from: '2026-11-30', to: '2026-12-06' });
    await api.listWorkouts({ latest: 10 });

    expect(calls.map((call) => call.path)).toEqual(['/api/workouts?from=2026-11-30&to=2026-12-06', '/api/workouts?latest=10']);
  });

  it('WRK-1: saves a workout by the id the browser made', async () => {
    const { api, calls } = recordingFetch();
    const workout = { date: '2026-12-01', finishedAt: '2026-12-01T18:00:00Z', exercises: [] };

    await api.saveWorkout('5b0e3a52-7c55-4b8a-9d0c-1f2e3d4c5b6a', workout);
    await api.getWorkout('5b0e3a52-7c55-4b8a-9d0c-1f2e3d4c5b6a');

    expect(calls[0]).toEqual({ path: '/api/workouts/5b0e3a52-7c55-4b8a-9d0c-1f2e3d4c5b6a', method: 'PUT', body: workout });
    expect(calls[1]).toMatchObject({ path: '/api/workouts/5b0e3a52-7c55-4b8a-9d0c-1f2e3d4c5b6a', method: 'GET' });
  });
});
