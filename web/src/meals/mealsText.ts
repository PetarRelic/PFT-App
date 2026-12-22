import type { EntryKind, Food, MealType, Named, Nutrients } from '../api/mealTypes';
import { addDays } from '../progress/progressText';
import { toInputText } from '../ui/numbers';

/** DAY-3: days can be planned from 7 days before today to 7 days after. */
export const DAYS_AROUND_TODAY = 7;

/** DAY-2: servings from 0.5 to 2 in steps of 0.25; grams from 1 to 2000. */
export const SERVINGS = { min: 0.5, max: 2, step: 0.25 } as const;
export const GRAMS = { min: 1, max: 2000, step: 25 } as const;

/** UI-14: the grams a food without a household unit starts with. */
const DEFAULT_GRAMS = 100;

/** FOOD-6: the search needs at least 2 letters. */
export const SEARCH_MIN_LETTERS = 2;

export function localName(item: Named, language: string): string {
  return language.startsWith('sr') ? item.nameSr : item.nameEn;
}

export function otherName(item: Named, language: string): string | undefined {
  const other = language.startsWith('sr') ? item.nameEn : item.nameSr;
  return other === localName(item, language) ? undefined : other;
}

export function canGoBack(date: string, today: string): boolean {
  return date > addDays(today, -DAYS_AROUND_TODAY);
}

export function canGoForward(date: string, today: string): boolean {
  return date < addDays(today, DAYS_AROUND_TODAY);
}

/** DAY-3: food is eaten only up to today. */
export function canEat(date: string, today: string): boolean {
  return date <= today;
}

/** The next amount of an entry, inside DAY-2's limits. */
export function stepAmount(kind: EntryKind, amount: number, direction: 1 | -1): number {
  const limits = kind === 'FOOD' ? GRAMS : SERVINGS;
  const next = amount + direction * limits.step;
  return Math.min(limits.max, Math.max(limits.min, next));
}

/** FOOD-6, UI-14: one household unit or serving when the food has one, else 100 g. */
export function startingGrams(food: Food, language: string): string {
  return toInputText(food.unit?.grams ?? DEFAULT_GRAMS, language);
}

/** FOOD-1: a food's nutrients for some grams. */
export function forGrams(food: Pick<Food, 'per100g'>, grams: number): Nutrients {
  const factor = grams / 100;
  const n = food.per100g;
  return { kcal: n.kcal * factor, proteinG: n.proteinG * factor, fatG: n.fatG * factor, carbsG: n.carbsG * factor, fiberG: n.fiberG * factor };
}

export function sum(values: Nutrients[]): Nutrients {
  return values.reduce(
    (total, n) => ({
      kcal: total.kcal + n.kcal,
      proteinG: total.proteinG + n.proteinG,
      fatG: total.fatG + n.fatG,
      carbsG: total.carbsG + n.carbsG,
      fiberG: total.fiberG + n.fiberG,
    }),
    { kcal: 0, proteinG: 0, fatG: 0, carbsG: 0, fiberG: 0 },
  );
}

export function times(n: Nutrients, factor: number): Nutrients {
  return { kcal: n.kcal * factor, proteinG: n.proteinG * factor, fatG: n.fatG * factor, carbsG: n.carbsG * factor, fiberG: n.fiberG * factor };
}

/** The meal type tab to open: the first one with nothing planned yet, else the first. */
export function firstOpenSlot(slots: MealType[], planned: MealType[]): MealType {
  return slots.find((slot) => !planned.includes(slot)) ?? slots[0] ?? 'BREAKFAST';
}
