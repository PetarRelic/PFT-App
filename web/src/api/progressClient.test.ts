import { createApiClient } from './apiClient';

type Call = { path: string; method?: string; body?: unknown };

function recordingFetch(status = 200) {
  const calls: Call[] = [];
  const fetcher = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push({ path: String(input), method: init.method, body: init.body ? JSON.parse(String(init.body)) : undefined });
    return status === 204
      ? new Response(null, { status })
      : new Response('{}', { status, headers: { 'Content-Type': 'application/json' } });
  });
  return { api: createApiClient(fetcher as unknown as typeof fetch), calls };
}

describe('API-1: progress calls follow the contract paths', () => {
  it('PROG-02c: reads the overview, with a range when one is chosen', async () => {
    const { api, calls } = recordingFetch();

    await api.getProgress();
    await api.getProgress('THREE_MONTHS');

    expect(calls.map((call) => call.path)).toEqual(['/api/progress', '/api/progress?range=THREE_MONTHS']);
  });

  it('PROG-01a, LOG-1: saves one day', async () => {
    const { api, calls } = recordingFetch();

    await api.saveDayLog('2026-12-01', { weightKg: 94.5, steps: 8000 });

    expect(calls[0]).toEqual({ path: '/api/progress/days/2026-12-01', method: 'PUT', body: { weightKg: 94.5, steps: 8000 } });
  });

  it('PROG-01c: deletes one day', async () => {
    const { api, calls } = recordingFetch(204);

    await expect(api.deleteDayLog('2026-12-01')).resolves.toBeUndefined();

    expect(calls[0]).toMatchObject({ path: '/api/progress/days/2026-12-01', method: 'DELETE' });
  });

  it('PROG-03: reads one week', async () => {
    const { api, calls } = recordingFetch();

    await api.getWeekSummary('2026-11-23');

    expect(calls[0]).toMatchObject({ path: '/api/progress/weeks/2026-11-23', method: 'GET' });
  });

  it('PROG-04b: answers the check-in', async () => {
    const { api, calls } = recordingFetch();

    await api.answerCheckIn('2026-11-23', true);

    expect(calls[0]).toEqual({ path: '/api/progress/check-in', method: 'PUT', body: { weekStart: '2026-11-23', accept: true } });
  });

  it('LOG-6: changes some values of one day', async () => {
    const { api, calls } = recordingFetch();

    await api.changeDayLog('2026-12-01', { sleepHours: 7.5 });

    expect(calls[0]).toEqual({ path: '/api/progress/days/2026-12-01', method: 'PATCH', body: { sleepHours: 7.5 } });
  });
});
