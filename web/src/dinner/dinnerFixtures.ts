import type { DinnerSuggestion, SuggestedDinner, TopUp } from '../api/mealTypes';

/** DIN-b of docs/specs/dinner-helper.md, with catalogue names: low carb, 650 kcal, 75 g protein and 25 g carbs left. */
export function topUp(overrides: Partial<TopUp> = {}): TopUp {
  return {
    foodId: 'cottage-cheese',
    nameSr: 'Posni sir',
    nameEn: 'Low-fat cottage cheese',
    grams: 60,
    nutrients: { kcal: 42, proteinG: 7.8, fatG: 0.3, carbsG: 1.8, fiberG: 0 },
    ...overrides,
  };
}

export const TUNA_TOP_UP = topUp({
  foodId: 'tuna-water',
  nameSr: 'Tunjevina u vodi (konzerva)',
  nameEn: 'Canned tuna in water',
  grams: 70,
  nutrients: { kcal: 60.2, proteinG: 13.6, fatG: 0.7, carbsG: 0, fiberG: 0 },
});

export function suggestedDinner(overrides: Partial<SuggestedDinner> = {}): SuggestedDinner {
  return {
    kind: 'RECIPE',
    id: 'grilled-turkey-vegetables',
    nameSr: 'Ćuretina sa povrćem sa roštilja',
    nameEn: 'Grilled turkey with vegetables',
    servings: 1.25,
    nutrients: { kcal: 487.5, proteinG: 60, fatG: 17.5, carbsG: 22.5, fiberG: 6 },
    carbsOver: 0,
    topUps: [TUNA_TOP_UP, topUp()],
    ...overrides,
  };
}

export function dinnerSuggestion(overrides: Partial<DinnerSuggestion> = {}): DinnerSuggestion {
  return {
    status: 'SUGGESTIONS',
    dinnerPlanned: false,
    lowCarb: true,
    left: { kcal: 650, proteinG: 75, carbsG: 25 },
    dinners: [
      suggestedDinner(),
      suggestedDinner({
        id: 'cauliflower-cheese-egg-bake',
        nameSr: 'Karfiol zapečen sa sirom i jajima',
        nameEn: 'Cauliflower, cheese and egg bake',
        servings: 1.5,
        nutrients: { kcal: 642, proteinG: 45, fatG: 42, carbsG: 21, fiberG: 8 },
        topUps: [],
      }),
      suggestedDinner({
        id: 'turkey-pasta',
        nameSr: 'Pasta sa ćuretinom',
        nameEn: 'Turkey pasta',
        servings: 1,
        nutrients: { kcal: 540, proteinG: 40, fatG: 12, carbsG: 68, fiberG: 4 },
        carbsOver: 43,
        topUps: [],
      }),
    ],
    light: [],
    ...overrides,
  };
}
