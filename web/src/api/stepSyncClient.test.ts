import { createApiClient } from './apiClient';

type Call = { path: string; method?: string };

function recordingFetch(status: number, body = '{}') {
  const calls: Call[] = [];
  const fetcher = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push({ path: String(input), method: init.method });
    return status === 204 ? new Response(null, { status }) : new Response(body, { status, headers: { 'Content-Type': 'application/json' } });
  });
  return { api: createApiClient(fetcher as unknown as typeof fetch), calls };
}

describe('API-1: step sync key calls follow the contract paths', () => {
  it('UI-11: reads the key status', async () => {
    const { api, calls } = recordingFetch(200, '{"exists":false}');

    await expect(api.getStepSyncKey()).resolves.toEqual({ exists: false });

    expect(calls[0]).toEqual({ path: '/api/me/step-sync-key', method: 'GET' });
  });

  it('SYNC-01: creates a key', async () => {
    const { api, calls } = recordingFetch(201, '{"key":"pft_steps_abc","createdAt":"2026-12-12T14:00:00Z"}');

    await expect(api.createStepSyncKey()).resolves.toEqual({ key: 'pft_steps_abc', createdAt: '2026-12-12T14:00:00Z' });

    expect(calls[0]).toEqual({ path: '/api/me/step-sync-key', method: 'POST' });
  });

  it('SYNC-04: revokes the key', async () => {
    const { api, calls } = recordingFetch(204);

    await expect(api.revokeStepSyncKey()).resolves.toBeUndefined();

    expect(calls[0]).toEqual({ path: '/api/me/step-sync-key', method: 'DELETE' });
  });
});
