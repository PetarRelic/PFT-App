import type { AiDraft, AiDraftRow, AiEstimate, AmountSource, ConfirmedRow } from '../api/aiFoodLogTypes';
import type { Food, FoodEntry, MyMealRequest, Nutrients } from '../api/mealTypes';
import type { MyFoodValues } from '../api/scanTypes';
import type { Allergen } from '../api/types';
import { forGrams, GRAMS, localName, startingGrams, sum } from '../meals/mealsText';
import { parseDecimal, toInputText } from '../ui/numbers';

/** AIL-4: the most rows one confirmation takes. */
const MAX_ROWS = 30;

export type RowFood = { kind: 'food'; food: Food } | { kind: 'estimate'; estimate: AiEstimate };

/** AIL-3: one row while it is edited; grams stay text until confirmed. */
export interface DraftRow {
  key: number;
  content: RowFood;
  gramsText: string;
  amountSource: AmountSource;
}

export function draftRows(draft: AiDraft, language: string): DraftRow[] {
  return draft.rows.map((row, key) => ({ key, content: contentOf(row), gramsText: toInputText(row.grams, language), amountSource: row.amountSource }));
}

/** AIL-3: a row the user added by search. */
export function foodRow(key: number, food: Food, language: string): DraftRow {
  return { key, content: { kind: 'food', food }, gramsText: startingGrams(food, language), amountSource: 'STATED' };
}

/** AIL-5: an amount typed by the user is stated, not estimated. */
export function withGrams(row: DraftRow, gramsText: string): DraftRow {
  return { ...row, gramsText, amountSource: 'STATED' };
}

export function withFood(row: DraftRow, food: Food): DraftRow {
  return { ...row, content: { kind: 'food', food } };
}

export function withEstimate(row: DraftRow, estimate: AiEstimate): DraftRow {
  return { ...row, content: { kind: 'estimate', estimate } };
}

export function rowName({ content }: DraftRow, language: string): string {
  return content.kind === 'food' ? localName(content.food, language) : content.estimate.name;
}

/** AIL-5: the grams, when they are inside the limits. */
export function validGrams({ gramsText }: DraftRow): number | undefined {
  const grams = parseDecimal(gramsText);
  return grams !== undefined && grams >= GRAMS.min && grams <= GRAMS.max ? grams : undefined;
}

/** AIL-g: worked out from the values per 100 g; nothing while the grams are not valid. */
export function nutrientsOf(row: DraftRow): Nutrients {
  return forGrams({ per100g: per100gOf(row.content) }, validGrams(row) ?? 0);
}

export function totalOf(rows: DraftRow[]): Nutrients {
  return sum(rows.map(nutrientsOf));
}

/** AIL-f, PRF-04. */
export function warnsAbout({ content }: DraftRow, allergies: Allergen[]): boolean {
  const allergens = content.kind === 'food' ? content.food.allergens : content.estimate.allergens;
  return allergens.some((allergen) => allergies.includes(allergen));
}

export function canConfirm(rows: DraftRow[]): boolean {
  return rows.length > 0 && rows.length <= MAX_ROWS && rows.every((row) => validGrams(row) !== undefined);
}

/** AIL-4: the rows of a draft that can be confirmed. */
export function confirmedRows(rows: DraftRow[]): ConfirmedRow[] {
  return rows.map((row) => ({
    ...(row.content.kind === 'food' ? { foodId: row.content.food.id } : { estimate: row.content.estimate }),
    grams: validGrams(row) ?? 0,
    amountSource: row.amountSource,
  }));
}

/** AIL-10: what was logged, as the ingredients of a my meal; a food logged twice counts once. */
export function ingredientsOf(entries: FoodEntry[]): MyMealRequest['ingredients'] {
  const grams = new Map<string, number>();
  for (const { refId, amount } of entries) {
    grams.set(refId, (grams.get(refId) ?? 0) + amount);
  }
  return [...grams].map(([foodId, total]) => ({ foodId, grams: total }));
}

function contentOf(row: AiDraftRow): RowFood {
  if (row.food) {
    return { kind: 'food', food: row.food };
  }
  if (row.estimate) {
    return { kind: 'estimate', estimate: row.estimate };
  }
  throw new Error('A draft row has a food or an estimate');
}

function per100gOf(content: RowFood): Nutrients {
  return content.kind === 'food' ? content.food.per100g : withFiber(content.estimate.per100g);
}

function withFiber({ kcal, proteinG, fatG, carbsG, fiberG = 0 }: MyFoodValues): Nutrients {
  return { kcal, proteinG, fatG, carbsG, fiberG };
}
