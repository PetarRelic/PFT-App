// @vitest-environment node
import { entry, mealDay } from '../meals/mealsFixtures';
import { PULL_UP, plannedExercise, UPPER } from '../workout/gymFixtures';
import { calories, mealRows, weightIncrease } from './todayView';

describe('todayView', () => {
  describe('HOME-01b calories', () => {
    it('HOME-01b: the ring shows the share of the target eaten and the kcal left', () => {
      const result = calories(mealDay({ eaten: { kcal: 1240, proteinG: 96, fatG: 41, carbsG: 132 }, target: { ...mealDay().target, kcal: 2480 } }));

      expect(result).toEqual({ share: 0.5, left: 1240, over: 0 });
    });

    it('HOME-01b: over the target the ring is full and shows kcal over', () => {
      const result = calories(mealDay({ eaten: { kcal: 2400, proteinG: 0, fatG: 0, carbsG: 0 } }));

      expect(result).toEqual({ share: 1, left: 0, over: 190 });
    });

    it('HOME-01b: kcal left counts eaten food only, not planned food', () => {
      const day = mealDay({ planned: { kcal: 2000, proteinG: 0, fatG: 0, carbsG: 0, kcalLeft: 210, kcalOver: 0 } });

      expect(calories(day).left).toBe(2210);
    });
  });

  describe('HOME-01e meal rows', () => {
    it('HOME-01e: one row per slot with its state, meal names and kcal', () => {
      const day = mealDay({
        entries: [
          entry({ id: 'a', mealType: 'BREAKFAST', eaten: true }),
          entry({ id: 'b', mealType: 'LUNCH', nameEn: 'Chicken with rice', nutrients: { kcal: 520, proteinG: 0, fatG: 0, carbsG: 0, fiberG: 0 } }),
          entry({ id: 'c', mealType: 'LUNCH', nameEn: 'Yogurt', eaten: true, nutrients: { kcal: 100.4, proteinG: 0, fatG: 0, carbsG: 0, fiberG: 0 } }),
        ],
      });

      expect(mealRows(day, 'en')).toEqual([
        { mealType: 'BREAKFAST', state: 'eaten', names: ['Protein tortilla with eggs'], kcal: 480 },
        { mealType: 'LUNCH', state: 'planned', names: ['Chicken with rice', 'Yogurt'], kcal: 620 },
        { mealType: 'DINNER', state: 'empty', names: [], kcal: 0 },
        { mealType: 'SNACK', state: 'empty', names: [], kcal: 0 },
      ]);
    });

    it('HOME-01e: a slot that appears twice is one row', () => {
      expect(mealRows(mealDay({ slots: ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK', 'SNACK'] }), 'en')).toHaveLength(4);
    });

    it('SKL-06: meal names follow the language', () => {
      expect(mealRows(mealDay({ entries: [entry()] }), 'sr-Latn')[0]?.names).toEqual(['Proteinska tortilja sa jajima']);
    });
  });

  describe('HOME-01d weight badge', () => {
    it('HOME-01d: names the first exercise that adds weight and by how much over the last top set', () => {
      const bench = plannedExercise({ lastResult: { date: '2026-11-27', sets: [{ loadKg: 80, reps: 8 }, { loadKg: 77.5, reps: 8 }] } });

      expect(weightIncrease({ ...UPPER, exercises: [PULL_UP, bench] })).toEqual({ exercise: bench, kg: 2.5 });
    });

    it('HOME-01d: no badge without a last result or when nothing adds weight', () => {
      expect(weightIncrease(UPPER)).toBeUndefined();
      const holding = plannedExercise({
        suggestion: { loadKg: 80, targetReps: [8, 8, 8], reason: 'ADD_REPS' },
        lastResult: { date: '2026-11-27', sets: [{ loadKg: 80, reps: 7 }] },
      });
      expect(weightIncrease({ ...UPPER, exercises: [holding] })).toBeUndefined();
    });
  });
});
