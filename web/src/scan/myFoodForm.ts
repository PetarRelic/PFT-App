import type { Allergen } from '../api/types';
import type { LabelField, LabelValues, MyFoodGroup, MyFoodRequest, MyFoodSource, MyFoodValues } from '../api/scanTypes';
import { parseDecimal, toInputText } from '../ui/numbers';

/** SCN-3: the values on a label, in the order the Check form shows them. */
export const LABEL_FIELDS: readonly LabelField[] = ['kcal', 'proteinG', 'fatG', 'saturatedFatG', 'carbsG', 'sugarsG', 'fiberG', 'saltG'];

/** UFD-1: a my food needs these four. */
export const REQUIRED_FIELDS: readonly LabelField[] = ['kcal', 'proteinG', 'fatG', 'carbsG'];

const MAX_NAME_LENGTH = 80;
const MAX_KCAL = 900;
const MAX_GRAMS_IN_100_G = 100;
const SERVING_G = { min: 1, max: 1000 } as const;

/** FOOD-4: how far the stated kcal may be from the kcal the macros give. */
const ENERGY = { tolerance: 0.15, smallFoodKcal: 50, smallFoodToleranceKcal: 10 } as const;

/** The form as typed: numbers stay text until saved. */
export interface MyFoodDraft {
  name: string;
  values: Record<LabelField, string>;
  servingText: string;
  barcode?: string;
  group: MyFoodGroup;
  allergens: Allergen[];
  source: MyFoodSource;
}

/** SCN-5: a form filled from the read values; a value not found stays empty. */
export function draftFor(values: LabelValues, language: string, source: MyFoodSource = 'SCAN'): MyFoodDraft {
  return {
    name: '',
    values: Object.fromEntries(LABEL_FIELDS.map((field) => [field, toInputText(values[field], language)])) as Record<LabelField, string>,
    servingText: '',
    group: 'OTHER',
    allergens: [],
    source,
  };
}

export function missingRequired(values: LabelValues): LabelField[] {
  return REQUIRED_FIELDS.filter((field) => values[field] === undefined);
}

/** SCN-5: an Open Food Facts product keeps its values; the label fills only what it lacks. */
export function fillGaps(product: LabelValues, label: LabelValues): LabelValues {
  return { ...label, ...product };
}

/** UFD-1, UFD-2: the fields that break a rule, in the order the API names them. */
export function problemsOf(draft: MyFoodDraft): string[] {
  const values = parsedValues(draft);
  const problems: string[] = [];
  const name = draft.name.trim();
  if (name === '' || name.length > MAX_NAME_LENGTH) {
    problems.push('name');
  }
  for (const field of ['kcal', 'proteinG', 'fatG', 'carbsG', 'fiberG', 'saltG'] as const) {
    if (!isValid(draft.values[field], values[field], REQUIRED_FIELDS.includes(field))) {
      problems.push(field);
    }
  }
  if (values.kcal !== undefined && values.kcal > MAX_KCAL && !problems.includes('kcal')) {
    problems.push('kcal');
  }
  if (problems.length === 0 && gramsIn100g(values) > MAX_GRAMS_IN_100_G) {
    problems.push('carbsG');
  }
  if (!isValid(draft.values.sugarsG, values.sugarsG, false) || exceeds(values.sugarsG, values.carbsG)) {
    problems.push('sugarsG');
  }
  if (!isValid(draft.values.saturatedFatG, values.saturatedFatG, false) || exceeds(values.saturatedFatG, values.fatG)) {
    problems.push('saturatedFatG');
  }
  if (draft.servingText.trim() !== '' && !inServingRange(parseDecimal(draft.servingText))) {
    problems.push('servingG');
  }
  return sortedLikeApi(problems);
}

/** UFD-2a, FOOD-4: the stated kcal against 4 × protein + 4 × carbs + 9 × fat + 2 × fiber. */
export function energyAddsUp(values: MyFoodValues): boolean {
  const computed = 4 * values.proteinG + 4 * values.carbsG + 9 * values.fatG + 2 * (values.fiberG ?? 0);
  const difference = Math.abs(computed - values.kcal);
  return values.kcal < ENERGY.smallFoodKcal ? difference <= ENERGY.smallFoodToleranceKcal : difference <= ENERGY.tolerance * values.kcal;
}

/** The values of a form that has no problems. */
export function valuesOf(draft: MyFoodDraft): MyFoodValues {
  return parsedValues(draft) as MyFoodValues;
}

/** UFD-1: the request for a form that has no problems. */
export function requestFrom(draft: MyFoodDraft, confirmedOdd: boolean): MyFoodRequest {
  const servingG = parseDecimal(draft.servingText);
  return {
    name: draft.name.trim(),
    per100g: valuesOf(draft),
    ...(servingG !== undefined ? { servingG } : {}),
    ...(draft.barcode ? { barcode: draft.barcode } : {}),
    group: draft.group,
    allergens: draft.allergens,
    source: draft.source,
    ...(confirmedOdd ? { confirmedOdd } : {}),
  };
}

function parsedValues(draft: MyFoodDraft): LabelValues {
  const values: LabelValues = {};
  for (const field of LABEL_FIELDS) {
    const value = parseDecimal(draft.values[field]);
    if (value !== undefined) {
      values[field] = value;
    }
  }
  return values;
}

function isValid(text: string, value: number | undefined, required: boolean): boolean {
  return text.trim() === '' ? !required : value !== undefined;
}

function exceeds(part: number | undefined, whole: number | undefined): boolean {
  return part !== undefined && whole !== undefined && part > whole;
}

function inServingRange(grams: number | undefined): boolean {
  return grams !== undefined && grams >= SERVING_G.min && grams <= SERVING_G.max;
}

function gramsIn100g(values: LabelValues): number {
  return (values.proteinG ?? 0) + (values.fatG ?? 0) + (values.carbsG ?? 0) + (values.fiberG ?? 0);
}

const API_ORDER = ['name', 'kcal', 'proteinG', 'fatG', 'carbsG', 'fiberG', 'saltG', 'saturatedFatG', 'sugarsG', 'servingG'];

function sortedLikeApi(problems: string[]): string[] {
  return API_ORDER.filter((field) => problems.includes(field));
}
