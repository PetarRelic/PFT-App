import type { Food, FoodEntry, MealDay, MealSuggestions, MyMeal, Recipe, SuggestedMeal } from '../api/mealTypes';

/** Tuesday 1 Dec 2026: the CAL-A person, low carb, no fish except canned tuna, four meals a day. */
export function mealDay(overrides: Partial<MealDay> = {}): MealDay {
  return {
    date: '2026-12-01',
    today: '2026-12-01',
    dayKind: 'TRAINING',
    target: { kcal: 2210, proteinG: 162, fatG: 98, carbsG: 170, floorKcal: 1500, lowCarb: true },
    slots: ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'],
    planned: { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0, kcalLeft: 2210, kcalOver: 0 },
    eaten: { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0 },
    entries: [],
    filledFromTemplate: false,
    hasTemplate: false,
    filters: {
      dietType: 'OMNIVORE',
      allergies: [],
      dislikedGroups: ['FISH'],
      dislikedFoods: [],
      exceptions: [{ id: 'tuna-water', nameSr: 'Tunjevina u sopstvenom soku', nameEn: 'Canned tuna in water' }],
    },
    ...overrides,
  };
}

export function entry(overrides: Partial<FoodEntry> = {}): FoodEntry {
  return {
    id: 'e1',
    date: '2026-12-01',
    mealType: 'BREAKFAST',
    kind: 'RECIPE',
    refId: 'protein-tortilla-eggs',
    nameSr: 'Proteinska tortilja sa jajima',
    nameEn: 'Protein tortilla with eggs',
    amount: 1,
    nutrients: { kcal: 480, proteinG: 42, fatG: 22, carbsG: 24, fiberG: 6 },
    eaten: false,
    allergenWarning: false,
    ...overrides,
  };
}

export function suggested(overrides: Partial<SuggestedMeal> = {}): SuggestedMeal {
  return {
    id: 'tuna-bean-salad',
    origin: 'RECIPE',
    nameSr: 'Salata sa tunjevinom i pasuljem',
    nameEn: 'Canned tuna and white bean salad',
    perServing: { kcal: 520.4, proteinG: 48.2, fatG: 13.1, carbsG: 38.6, fiberG: 12 },
    allergens: ['FISH'],
    prepMinutes: 10,
    fits: true,
    kcalOver: 0,
    carbsOver: 0,
    ...overrides,
  };
}

export function suggestions(overrides: Partial<MealSuggestions> = {}): MealSuggestions {
  const turkey = suggested({ id: 'turkey-grill', nameSr: 'Ćuretina sa povrćem sa roštilja', nameEn: 'Grilled turkey with vegetables', prepMinutes: 25 });
  const goulash = suggested({ id: 'beef-goulash-mash', nameSr: 'Junetina u gulašu sa pireom', nameEn: 'Beef goulash with mash', fits: false, kcalOver: 140 });
  return {
    mealType: 'BREAKFAST',
    top: [suggested(), turkey],
    all: [suggested(), turkey, goulash],
    noMatch: false,
    closest: [],
    dislikesRemovedSome: false,
    ...overrides,
  };
}

export function recipe(overrides: Partial<Recipe> = {}): Recipe {
  return {
    id: 'tuna-bean-salad',
    nameSr: 'Salata sa tunjevinom i pasuljem',
    nameEn: 'Canned tuna and white bean salad',
    mealTypes: ['LUNCH', 'DINNER'],
    servings: 1,
    prepMinutes: 10,
    ingredients: [
      { id: 'tuna-water', nameSr: 'Tunjevina u sopstvenom soku', nameEn: 'Canned tuna in water', grams: 150 },
      { id: 'white-beans-canned', nameSr: 'Beli pasulj iz konzerve', nameEn: 'Canned white beans', grams: 150 },
    ],
    stepsSr: ['Ocedi tunjevinu i pasulj.', 'Sve izmešaj.'],
    stepsEn: ['Drain the tuna and beans.', 'Mix everything.'],
    perServing: { kcal: 520.4, proteinG: 48.2, fatG: 13.1, carbsG: 38.6, fiberG: 12 },
    allergens: ['FISH'],
    ...overrides,
  };
}

export function food(overrides: Partial<Food> = {}): Food {
  return {
    id: 'egg',
    nameSr: 'Jaje',
    nameEn: 'Egg',
    category: 'EGGS',
    per100g: { kcal: 143, proteinG: 12.6, fatG: 9.5, carbsG: 0.7, fiberG: 0 },
    allergens: ['EGGS'],
    unit: { nameSr: 'jaje', nameEn: 'egg', grams: 50 },
    source: 'usda:171287',
    ...overrides,
  };
}

export function myMeal(overrides: Partial<MyMeal> = {}): MyMeal {
  return {
    id: 'm1',
    name: 'Moja tortilja',
    mealTypes: ['BREAKFAST'],
    ingredients: [{ id: 'egg', nameSr: 'Jaje', nameEn: 'Egg', grams: 120 }],
    perServing: { kcal: 171.6, proteinG: 15.1, fatG: 11.4, carbsG: 0.8, fiberG: 0 },
    allergens: ['EGGS'],
    ...overrides,
  };
}
