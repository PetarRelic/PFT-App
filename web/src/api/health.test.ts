import { fetchApiStatus } from './health';

function respondWith(status: number, body: unknown): typeof fetch {
  return vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

describe('SKL-10: the API status comes from GET /api/health', () => {
  it('SKL-10: is UP when the API answers UP', async () => {
    const fetcher = respondWith(200, { status: 'UP', database: 'UP' });

    await expect(fetchApiStatus('https://api.example', fetcher)).resolves.toBe('UP');
    expect(fetcher).toHaveBeenCalledWith('https://api.example/api/health', expect.anything());
  });

  it('SKL-10: is DOWN when the API answers DOWN', async () => {
    await expect(fetchApiStatus('', respondWith(503, { status: 'DOWN', database: 'DOWN' }))).resolves.toBe('DOWN');
  });

  it('SKL-10: is DOWN when the call fails', async () => {
    const failing: typeof fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(fetchApiStatus('', failing)).resolves.toBe('DOWN');
  });

  it('SKL-10: is DOWN when the body is not a health report', async () => {
    await expect(fetchApiStatus('', respondWith(200, { hello: 'world' }))).resolves.toBe('DOWN');
  });
});
