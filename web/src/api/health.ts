export type ApiStatus = 'UP' | 'DOWN';

const HEALTH_PATH = '/api/health';
const TIMEOUT_MS = 10_000;

function isHealthReport(body: unknown): body is { status: ApiStatus } {
  return typeof body === 'object' && body !== null && 'status' in body && (body.status === 'UP' || body.status === 'DOWN');
}

/** SKL-10: UP only when GET /api/health answers a report with status UP. */
export async function fetchApiStatus(baseUrl: string, fetcher: typeof fetch = fetch): Promise<ApiStatus> {
  try {
    const response = await fetcher(`${baseUrl}${HEALTH_PATH}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    const body: unknown = await response.json();
    return isHealthReport(body) ? body.status : 'DOWN';
  } catch {
    return 'DOWN';
  }
}
