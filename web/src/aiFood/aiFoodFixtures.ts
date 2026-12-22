import type { AiDraft, AiDraftConfirmation, AiDraftRow } from '../api/aiFoodLogTypes';
import type { FoodEntry } from '../api/mealTypes';
import { entry } from '../meals/mealsFixtures';

/** AIL-a: "2 jaja i parce hleba za dorucak", as the AI estimates it. */
export const EGGS: AiDraftRow = {
  estimate: { name: 'Jaja', per100g: { kcal: 143, proteinG: 12.6, fatG: 9.5, carbsG: 0.7, fiberG: 0 }, group: 'EGGS', allergens: ['EGGS'] },
  grams: 100,
  amountSource: 'ESTIMATED',
  nutrients: { kcal: 143, proteinG: 12.6, fatG: 9.5, carbsG: 0.7, fiberG: 0 },
};

export const BREAD: AiDraftRow = {
  estimate: { name: 'Beli hleb', per100g: { kcal: 265, proteinG: 9, fatG: 3.2, carbsG: 49, fiberG: 2.7 }, group: 'GRAINS', allergens: ['GLUTEN'] },
  grams: 30,
  amountSource: 'STATED',
  nutrients: { kcal: 79.5, proteinG: 2.7, fatG: 1, carbsG: 14.7, fiberG: 0.8 },
};

export function aiDraft(overrides: Partial<AiDraft> = {}): AiDraft {
  return {
    mealType: 'BREAKFAST',
    date: '2026-12-01',
    rows: [EGGS, BREAD],
    total: { kcal: 222.5, proteinG: 15.3, fatG: 10.5, carbsG: 15.4, fiberG: 0.8 },
    couldNotWorkOut: [],
    ...overrides,
  };
}

/** AIL-11: what the API logs; an estimate comes back as one of my foods. */
export function loggedEntries({ rows, date, mealType }: AiDraftConfirmation): FoodEntry[] {
  return rows.map((row, index) =>
    entry({ id: `logged-${index}`, date, mealType, kind: 'FOOD', refId: row.foodId ?? `my:${row.estimate?.name}`, amount: row.grams, eaten: true }),
  );
}
