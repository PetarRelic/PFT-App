// @vitest-environment node
import { draftFromLookup, draftFromMyFood, foodOf } from './myFoodText';
import { myFood } from './scanFixtures';

describe('UFD-3: a my food in the meals screens', () => {
  it('UFD-3: is logged like a catalogue food, by its my: id, with one serving as its unit', () => {
    const food = foodOf(myFood({ per100g: { kcal: 250, proteinG: 32, fatG: 12, carbsG: 3.2 } }));

    expect(food).toEqual({
      id: 'my:f1',
      nameSr: 'Protein tortilla',
      nameEn: 'Protein tortilla',
      category: 'GRAINS',
      per100g: { kcal: 250, proteinG: 32, fatG: 12, carbsG: 3.2, fiberG: 0 },
      allergens: ['GLUTEN'],
      unit: { nameSr: 'porcija', nameEn: 'serving', grams: 40 },
      source: 'mine:scan',
      mine: true,
    });
  });

  it('UFD-3: has no unit without a serving', () => {
    expect(foodOf(myFood({ servingG: undefined })).unit).toBeUndefined();
  });
});

describe('BAR-3, SCN-5: the Check form after a lookup', () => {
  it('BAR-3: an Open Food Facts product fills the name, values, serving and allergens, with source OFF', () => {
    const draft = draftFromLookup('8600043003055', { name: 'Ajvar (Podravka)', per100g: { kcal: 120, proteinG: 1.5 }, servingG: 30, allergens: ['SESAME'] }, 'en');

    expect(draft).toMatchObject({ name: 'Ajvar (Podravka)', servingText: '30', barcode: '8600043003055', allergens: ['SESAME'], source: 'OFF' });
    expect(draft.values).toMatchObject({ kcal: '120', proteinG: '1.5', fatG: '' });
  });

  it('SCN-5: without a product, it is a label scan with the barcode', () => {
    expect(draftFromLookup('8600043003055', undefined, 'en', { kcal: 250 })).toMatchObject({ name: '', barcode: '8600043003055', source: 'SCAN' });
  });

  it('UFD-4: an existing food opens with its own values', () => {
    const draft = draftFromMyFood(myFood(), 'sr-Latn');

    expect(draft).toMatchObject({ name: 'Protein tortilla', servingText: '40', group: 'GRAINS', allergens: ['GLUTEN'], source: 'SCAN', barcode: '8600043003055' });
    expect(draft.values.saturatedFatG).toBe('7,5');
  });
});
