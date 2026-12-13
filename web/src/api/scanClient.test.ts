import { createApiClient } from './apiClient';
import { apiErrorFrom } from './ApiError';
import type { MyFoodRequest } from './scanTypes';

type Call = { path: string; method?: string; body?: unknown };

function recordingFetch(status = 200, answer: unknown = {}) {
  const calls: Call[] = [];
  const fetcher = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push({ path: String(input), method: init.method, body: init.body ? JSON.parse(String(init.body)) : undefined });
    return status === 204 ? new Response(null, { status }) : new Response(JSON.stringify(answer), { status, headers: { 'Content-Type': 'application/json' } });
  });
  return { api: createApiClient(fetcher as unknown as typeof fetch), calls };
}

const TORTILLA: MyFoodRequest = {
  name: 'Protein tortilla',
  per100g: { kcal: 250, proteinG: 32, fatG: 12, carbsG: 3.2 },
  barcode: '8600043003055',
  group: 'GRAINS',
  allergens: ['GLUTEN'],
  source: 'SCAN',
};

describe('API-2: food scanning calls follow the contract paths', () => {
  it('UFD-7, UFD-4: lists, adds and changes my foods', async () => {
    const { api, calls } = recordingFetch();

    await api.listMyFoods();
    await api.addMyFood(TORTILLA);
    await api.changeMyFood('f1', TORTILLA);

    expect(calls).toEqual([
      { path: '/api/my-foods', method: 'GET', body: undefined },
      { path: '/api/my-foods', method: 'POST', body: TORTILLA },
      { path: '/api/my-foods/f1', method: 'PUT', body: TORTILLA },
    ]);
  });

  it('UFD-4a: deletes a my food', async () => {
    const { api, calls } = recordingFetch(204);

    await api.deleteMyFood('f1');

    expect(calls[0]).toMatchObject({ path: '/api/my-foods/f1', method: 'DELETE' });
  });

  it('BAR-2: looks up a barcode', async () => {
    const { api, calls } = recordingFetch(200, { result: 'NOT_FOUND', code: '8600043003055' });

    await expect(api.lookUpBarcode('8600043003055')).resolves.toEqual({ result: 'NOT_FOUND', code: '8600043003055' });
    expect(calls[0]).toMatchObject({ path: '/api/barcodes/8600043003055', method: 'GET' });
  });

  it('SCN-3: sends only the read text and gets the values per 100 g', async () => {
    const { api, calls } = recordingFetch(200, { per100g: { kcal: 250 } });

    await expect(api.parseLabel('Energija 250 kcal')).resolves.toEqual({ kcal: 250 });
    expect(calls[0]).toEqual({ path: '/api/foods/label-parse', method: 'POST', body: { text: 'Energija 250 kcal' } });
  });

  it('UFD-4a: a refused delete keeps the detail that names the meals', async () => {
    const response = new Response(JSON.stringify({ code: 'MY_FOOD_IN_USE', detail: 'Breakfast wrap' }), { status: 409 });

    const error = await apiErrorFrom(response);

    expect(error.code).toBe('MY_FOOD_IN_USE');
    expect(error.detail).toBe('Breakfast wrap');
  });
});
