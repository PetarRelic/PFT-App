import { ApiError } from './ApiError';
import { createApiClient } from './apiClient';

type Call = { path: string; init: RequestInit };

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function fakeFetch(responses: Record<string, Response[]>) {
  const calls: Call[] = [];
  const fetcher = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const path = String(input);
    calls.push({ path, init });
    const next = responses[path]?.shift();
    if (!next) {
      throw new TypeError('network down');
    }
    return next;
  });
  return { fetcher: fetcher as unknown as typeof fetch, calls };
}

function authHeader(call: Call | undefined) {
  return (call?.init.headers as Record<string, string> | undefined)?.Authorization;
}

describe('apiClient', () => {
  it('AUT-1: sends the access token from sign-up as a bearer token', async () => {
    const { fetcher, calls } = fakeFetch({
      '/api/auth/sign-up': [json(201, { accessToken: 'token-1', expiresInSeconds: 900 })],
      '/api/me': [json(200, { email: 'petar@mail.com' })],
    });
    const api = createApiClient(fetcher);

    await api.signUp('petar@mail.com', 'squat-every-day');
    await api.getAccount();

    expect(calls[0]?.init.body).toBe('{"email":"petar@mail.com","password":"squat-every-day"}');
    expect(authHeader(calls[1])).toBe('Bearer token-1');
  });

  it('AUT-4: on a 401 it refreshes the session once and repeats the call', async () => {
    const { fetcher, calls } = fakeFetch({
      '/api/me': [json(401, { code: 'UNAUTHORIZED' }), json(200, { email: 'petar@mail.com' })],
      '/api/auth/refresh': [json(200, { accessToken: 'token-2', expiresInSeconds: 900 })],
    });
    const api = createApiClient(fetcher);

    const account = await api.getAccount();

    expect(account.email).toBe('petar@mail.com');
    expect(calls.map((call) => call.path)).toEqual(['/api/me', '/api/auth/refresh', '/api/me']);
    expect(authHeader(calls[2])).toBe('Bearer token-2');
  });

  it('AUT-4: when the refresh fails too, the call fails with UNAUTHORIZED', async () => {
    const { fetcher } = fakeFetch({
      '/api/me': [json(401, { code: 'UNAUTHORIZED' })],
      '/api/auth/refresh': [json(401, { code: 'SESSION_EXPIRED' })],
    });

    await expect(createApiClient(fetcher).getAccount()).rejects.toMatchObject({ status: 401, code: 'UNAUTHORIZED' });
  });

  it('AUT-3: two calls failing together share one refresh', async () => {
    const { fetcher, calls } = fakeFetch({
      '/api/me': [json(401, {}), json(200, { email: 'a' })],
      '/api/profile': [json(401, {}), json(200, { onboarding: {} })],
      '/api/auth/refresh': [json(200, { accessToken: 'token-3', expiresInSeconds: 900 })],
    });
    const api = createApiClient(fetcher);

    await Promise.all([api.getAccount(), api.getProfile()]);

    expect(calls.filter((call) => call.path === '/api/auth/refresh')).toHaveLength(1);
  });

  it('AUT-4: restoreSession answers whether a refresh cookie still works', async () => {
    const { fetcher } = fakeFetch({ '/api/auth/refresh': [json(401, {}), json(200, { accessToken: 't' })] });
    const api = createApiClient(fetcher);

    expect(await api.restoreSession()).toBe(false);
    expect(await api.restoreSession()).toBe(true);
  });

  it('ONB-2: a problem response becomes an ApiError with its code and field errors', async () => {
    const errors = [{ rule: 'OUT_OF_RANGE', field: 'heightCm', min: 100, max: 250 }];
    const { fetcher } = fakeFetch({ '/api/profile/body': [json(422, { code: 'RULE_VIOLATION', errors })] });

    const failure = createApiClient(fetcher).saveBody({
      sex: 'MALE', birthDate: '1991-06-15', heightCm: 99, weightKg: 95, activityLevel: 'MODERATE',
    });

    await expect(failure).rejects.toBeInstanceOf(ApiError);
    await failure.catch((error: ApiError) => {
      expect(error.code).toBe('RULE_VIOLATION');
      expect(error.errors).toEqual(errors);
    });
  });

  it('SKL-10: no answer at all becomes a NETWORK error', async () => {
    const { fetcher } = fakeFetch({});

    await expect(createApiClient(fetcher).logIn('a@b.rs', 'x')).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('ACC-02e: logging out forgets the access token even when the call fails', async () => {
    const { fetcher, calls } = fakeFetch({
      '/api/auth/login': [json(200, { accessToken: 'token-1' })],
      '/api/me': [json(401, {})],
      '/api/auth/refresh': [json(401, {})],
    });
    const api = createApiClient(fetcher);
    await api.logIn('petar@mail.com', 'squat-every-day');

    await api.logOut().catch(() => undefined);
    await api.getAccount().catch(() => undefined);

    expect(authHeader(calls.find((call) => call.path === '/api/me'))).toBeUndefined();
  });

  it('DAT-11, PRIV-01b: the export is downloaded as a file named by the server', async () => {
    const { fetcher, calls } = fakeFetch({
      '/api/auth/login': [json(200, { accessToken: 'token-1' })],
      '/api/me/export': [
        new Response('{"formatVersion":1}', {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Content-Disposition': 'attachment; filename="pft-export-2026-12-01.json"',
          },
        }),
      ],
    });
    const api = createApiClient(fetcher);
    await api.logIn('petar@mail.com', 'squat-every-day');

    const file = await api.exportMyData();

    expect(authHeader(calls[1])).toBe('Bearer token-1');
    expect(file.fileName).toBe('pft-export-2026-12-01.json');
    expect(await file.content.text()).toBe('{"formatVersion":1}');
  });

  it('PRIV-01b: without a file name from the server the export is still named pft-export.json', async () => {
    const { fetcher } = fakeFetch({ '/api/me/export': [json(200, { formatVersion: 1 })] });

    const file = await createApiClient(fetcher).exportMyData();

    expect(file.fileName).toBe('pft-export.json');
  });

  it('PRIV-01h: a failed export is an error, not a file', async () => {
    const { fetcher } = fakeFetch({});

    await expect(createApiClient(fetcher).exportMyData()).rejects.toMatchObject({ code: 'NETWORK' });
  });

  it('AIL-1, AIL-4: asks for a draft from text, and confirms one', async () => {
    const request = { text: '2 jaja', mealType: 'BREAKFAST' as const, date: '2026-12-01', language: 'SR' as const };
    const { fetcher, calls } = fakeFetch({
      '/api/food-log/ai-draft': [json(200, { rows: [] })],
      '/api/food-log/ai-draft/confirmation': [json(201, [])],
    });
    const api = createApiClient(fetcher);

    await api.draftMealFromText(request);
    await api.confirmMealDraft({ ...request, rows: [{ foodId: 'egg', grams: 100, amountSource: 'STATED' }] });

    expect(calls.map((call) => call.init.method)).toEqual(['POST', 'POST']);
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual(request);
    expect(JSON.parse(String(calls[1]?.init.body))).toMatchObject({ rows: [{ foodId: 'egg', grams: 100, amountSource: 'STATED' }] });
  });
});
