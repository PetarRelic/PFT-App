// @vitest-environment node
import { draftFor, energyAddsUp, fillGaps, missingRequired, problemsOf, requestFrom, type MyFoodDraft } from './myFoodForm';

function draft(overrides: Partial<MyFoodDraft> = {}): MyFoodDraft {
  return {
    ...draftFor({ kcal: 250, proteinG: 32, fatG: 12, saturatedFatG: 7.5, carbsG: 3.2, sugarsG: 3.2, saltG: 1.1 }, 'en'),
    name: 'Protein tortilla',
    ...overrides,
  };
}

describe('UFD-1, UFD-2: the my food form', () => {
  it('SCN-5: fills the fields from the read values and leaves the not-found ones empty', () => {
    const form = draftFor({ kcal: 250, proteinG: 20.5 }, 'sr-Latn');

    expect(form.values.kcal).toBe('250');
    expect(form.values.proteinG).toBe('20,5');
    expect(form.values.fatG).toBe('');
    expect(form.source).toBe('SCAN');
  });

  it('SCN-5: names the required values that were not found', () => {
    expect(missingRequired({ kcal: 250, proteinG: 32 })).toEqual(['fatG', 'carbsG']);
  });

  it('UFD-1: a filled form has no problems', () => {
    expect(problemsOf(draft())).toEqual([]);
  });

  it('UFD-1: the name and the four main values are required; the others may stay empty', () => {
    const form = draft({ name: ' ' });
    form.values = { ...form.values, carbsG: '', fiberG: '', saltG: '' };

    expect(problemsOf(form)).toEqual(['name', 'carbsG']);
  });

  it('UFD-2: kcal at most 900, sugars at most carbs, saturated fat at most fat, serving 1 to 1000 g', () => {
    const form = draft({ servingText: '1001' });
    form.values = { ...form.values, kcal: '901', sugarsG: '4', saturatedFatG: '13' };

    expect(problemsOf(form)).toEqual(['kcal', 'saturatedFatG', 'sugarsG', 'servingG']);
  });

  it('UFD-2: protein, fat, carbs and fiber together at most 100 g', () => {
    const form = draft();
    form.values = { ...form.values, proteinG: '60', fatG: '30', carbsG: '20', sugarsG: '' };

    expect(problemsOf(form)).toContain('carbsG');
  });

  it('UFD-2: a value that is not a number is a problem', () => {
    const form = draft();
    form.values = { ...form.values, fatG: '12g' };

    expect(problemsOf(form)).toEqual(['fatG']);
  });

  it('UFD-1: the name is 80 characters at most', () => {
    expect(problemsOf(draft({ name: 'x'.repeat(81) }))).toEqual(['name']);
  });

  it.each([
    [{ kcal: 250, proteinG: 32, fatG: 12, carbsG: 3.2 }, true],
    [{ kcal: 400, proteinG: 32, fatG: 12, carbsG: 3.2 }, false],
    [{ kcal: 30, proteinG: 1, fatG: 0, carbsG: 5 }, true],
    [{ kcal: 30, proteinG: 0, fatG: 0, carbsG: 1 }, false],
  ])('UFD-2a: %o adds up: %s', (values, expected) => {
    expect(energyAddsUp(values)).toBe(expected);
  });

  it('UFD-1, UFD-2a: the request has the parsed values, the barcode and the confirm flag', () => {
    const request = requestFrom(draft({ servingText: '40', barcode: '8600043003055' }), true);

    expect(request).toEqual({
      name: 'Protein tortilla',
      per100g: { kcal: 250, proteinG: 32, fatG: 12, saturatedFatG: 7.5, carbsG: 3.2, sugarsG: 3.2, saltG: 1.1 },
      servingG: 40,
      barcode: '8600043003055',
      group: 'OTHER',
      allergens: [],
      source: 'SCAN',
      confirmedOdd: true,
    });
  });

  it('SCN-5: label values fill only the gaps an Open Food Facts product left', () => {
    expect(fillGaps({ kcal: 240, fatG: 11 }, { kcal: 250, fatG: 12, proteinG: 32 })).toEqual({ kcal: 240, fatG: 11, proteinG: 32 });
  });
});
