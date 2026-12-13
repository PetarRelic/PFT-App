import type { MyFood, MyFoodRequest } from '../api/scanTypes';

/** SCN-a: the protein tortilla label, saved as a my food. */
export function myFood(overrides: Partial<MyFood> & Partial<MyFoodRequest> = {}): MyFood {
  return {
    id: 'f1',
    foodId: 'my:f1',
    name: 'Protein tortilla',
    per100g: { kcal: 250, proteinG: 32, fatG: 12, saturatedFatG: 7.5, carbsG: 3.2, sugarsG: 3.2, saltG: 1.1 },
    servingG: 40,
    barcode: '8600043003055',
    group: 'GRAINS',
    allergens: ['GLUTEN'],
    source: 'SCAN',
    ...overrides,
  };
}
