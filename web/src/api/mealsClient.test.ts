import { createApiClient } from './apiClient';

type Call = { path: string; method?: string; body?: unknown };

function recordingFetch(status = 200) {
  const calls: Call[] = [];
  const fetcher = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    calls.push({ path: String(input), method: init.method, body: init.body ? JSON.parse(String(init.body)) : undefined });
    return status === 204
      ? new Response(null, { status })
      : new Response('[]', { status, headers: { 'Content-Type': 'application/json' } });
  });
  return { api: createApiClient(fetcher as unknown as typeof fetch), calls };
}

describe('API-2: meals calls follow the contract paths', () => {
  it('FOOD-6: searches foods by name, reads them by id, and skips the call with no ids', async () => {
    const { api, calls } = recordingFetch();

    await api.searchFoods('tunj');
    await api.getFoods(['egg', 'oats']);
    await expect(api.getFoods([])).resolves.toEqual([]);

    expect(calls.map((call) => call.path)).toEqual(['/api/foods?query=tunj', '/api/foods?ids=egg%2Coats']);
  });

  it('MEAL-04a, UI-6, SUG: reads a recipe, a day and its suggestions', async () => {
    const { api, calls } = recordingFetch();

    await api.getRecipe('tuna-bean-salad');
    await api.getMealDay('2026-12-01');
    await api.getMealSuggestions('2026-12-01', 'LUNCH');
    await api.getDinnerSuggestion('2026-12-01');

    expect(calls.map((call) => call.path)).toEqual([
      '/api/recipes/tuna-bean-salad',
      '/api/meals/days/2026-12-01',
      '/api/meals/days/2026-12-01/suggestions?mealType=LUNCH',
      '/api/meals/days/2026-12-01/dinner-suggestion',
    ]);
  });

  it('MEAL-02, MEAL-03: adds, changes and removes entries', async () => {
    const { api, calls } = recordingFetch();
    const entry = { mealType: 'LUNCH', kind: 'FOOD', refId: 'egg', amount: 150, eaten: true } as const;

    await api.addFoodEntry('2026-12-01', entry);
    await api.changeFoodEntry('e1', { mealType: 'DINNER', amount: 1.5, eaten: false });

    expect(calls[0]).toEqual({ path: '/api/meals/days/2026-12-01/entries', method: 'POST', body: entry });
    expect(calls[1]).toEqual({ path: '/api/meals/entries/e1', method: 'PUT', body: { mealType: 'DINNER', amount: 1.5, eaten: false } });
  });

  it('MEAL-02c: deletes an entry', async () => {
    const { api, calls } = recordingFetch(204);

    await api.deleteFoodEntry('e1');

    expect(calls[0]).toMatchObject({ path: '/api/meals/entries/e1', method: 'DELETE' });
  });

  it('MEAL-09a: lists, adds and changes my meals', async () => {
    const { api, calls } = recordingFetch();
    const meal = { name: 'Jaja', mealTypes: ['BREAKFAST' as const], ingredients: [{ foodId: 'egg', grams: 150 }] };

    await api.listMyMeals();
    await api.addMyMeal(meal);
    await api.changeMyMeal('m1', meal);

    expect(calls).toEqual([
      { path: '/api/my-meals', method: 'GET', body: undefined },
      { path: '/api/my-meals', method: 'POST', body: meal },
      { path: '/api/my-meals/m1', method: 'PUT', body: meal },
    ]);
  });

  it('MEAL-10: reads, saves and deletes templates', async () => {
    const { api, calls } = recordingFetch();

    await api.listMealTemplates();
    await api.saveMealTemplate('TRAINING', '2026-12-01');

    expect(calls[0]).toMatchObject({ path: '/api/meal-templates', method: 'GET' });
    expect(calls[1]).toEqual({ path: '/api/meal-templates/TRAINING', method: 'PUT', body: { fromDate: '2026-12-01' } });
  });

  it('MEAL-10c, MEAL-09a: deletes a template and a my meal', async () => {
    const { api, calls } = recordingFetch(204);

    await api.deleteMealTemplate('REST');
    await api.deleteMyMeal('m1');

    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual(['DELETE /api/meal-templates/REST', 'DELETE /api/my-meals/m1']);
  });
});
