import { entry, food } from '../meals/mealsFixtures';
import { aiDraft, BREAD, EGGS } from './aiFoodFixtures';
import { canConfirm, confirmedRows, draftRows, foodRow, ingredientsOf, totalOf, warnsAbout, withFood, withGrams, type DraftRow } from './mealDraft';

function eggsAndBread(): [DraftRow, DraftRow] {
  return draftRows(aiDraft(), 'en') as [DraftRow, DraftRow];
}

describe('mealDraft', () => {
  it('AIL-g: a row and the total are worked out from the values per 100 g', () => {
    const chicken = { ...EGGS, grams: 200, estimate: { name: 'Pileće belo meso', per100g: { kcal: 165, proteinG: 31, fatG: 3.6, carbsG: 0 }, group: 'POULTRY' as const, allergens: [] } };

    const total = totalOf(draftRows(aiDraft({ rows: [chicken] }), 'en'));

    expect(total.kcal).toBeCloseTo(330);
    expect(total.proteinG).toBeCloseTo(62);
    expect(total.fatG).toBeCloseTo(7.2);
    expect(total.fiberG).toBe(0);
  });

  it('AIL-3: new grams change the total, and count as an amount the user stated', () => {
    const [eggs, bread] = eggsAndBread();
    const rows = [withGrams(eggs, '200'), bread];

    expect(totalOf(rows).kcal).toBeCloseTo(286 + 79.5);
    expect(confirmedRows(rows)).toEqual([
      { estimate: EGGS.estimate, grams: 200, amountSource: 'STATED' },
      { estimate: BREAD.estimate, grams: 30, amountSource: 'STATED' },
    ]);
  });

  it('AIL-3: a swapped row keeps its grams and logs the picked food', () => {
    const [eggs] = eggsAndBread();

    expect(confirmedRows([withFood(eggs, food({ id: 'egg-boiled' }))])).toEqual([{ foodId: 'egg-boiled', grams: 100, amountSource: 'ESTIMATED' }]);
  });

  it('AIL-3: a food added by search starts with one unit, or 100 g', () => {
    expect(foodRow(7, food(), 'en')).toMatchObject({ key: 7, gramsText: '50', amountSource: 'STATED' });
    expect(foodRow(8, food({ unit: undefined }), 'en')).toMatchObject({ gramsText: '100' });
  });

  it.each(['', '0', '2001', 'abc'])('AIL-5: grams "%s" cannot be confirmed', (grams) => {
    const [eggs] = eggsAndBread();

    expect(canConfirm([withGrams(eggs, grams)])).toBe(false);
  });

  it('AIL-4: a draft needs 1 to 30 rows to be confirmed', () => {
    const [eggs] = eggsAndBread();

    expect(canConfirm([])).toBe(false);
    expect(canConfirm(Array.from({ length: 30 }, () => eggs))).toBe(true);
    expect(canConfirm(Array.from({ length: 31 }, () => eggs))).toBe(false);
  });

  it('AIL-f: warns when a row has one of my allergens', () => {
    const [eggs, bread] = eggsAndBread();

    expect(warnsAbout(eggs, ['EGGS'])).toBe(true);
    expect(warnsAbout(bread, ['EGGS'])).toBe(false);
  });

  it('AIL-10: a food logged twice is one ingredient of the my meal', () => {
    const entries = [entry({ refId: 'my:1', amount: 100 }), entry({ refId: 'bread', amount: 30 }), entry({ refId: 'my:1', amount: 50 })];

    expect(ingredientsOf(entries)).toEqual([
      { foodId: 'my:1', grams: 150 },
      { foodId: 'bread', grams: 30 },
    ]);
  });
});
