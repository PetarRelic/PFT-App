import type { Food } from '../api/mealTypes';
import type { LabelValues, MyFood, ProductFacts } from '../api/scanTypes';
import { toInputText } from '../ui/numbers';
import { draftFor, fillGaps, type MyFoodDraft } from './myFoodForm';

/** UFD-3: the serving of a my food, shown like a household unit. */
const SERVING = { nameSr: 'porcija', nameEn: 'serving' } as const;

/** UFD-3: a my food as the meals screens log it, the same shape the food search returns. */
export function foodOf(myFood: MyFood): Food {
  const { kcal, proteinG, fatG, carbsG, fiberG = 0 } = myFood.per100g;
  return {
    id: myFood.foodId,
    nameSr: myFood.name,
    nameEn: myFood.name,
    category: myFood.group,
    per100g: { kcal, proteinG, fatG, carbsG, fiberG },
    allergens: myFood.allergens,
    ...(myFood.servingG !== undefined ? { unit: { ...SERVING, grams: myFood.servingG } } : {}),
    source: `mine:${myFood.source.toLowerCase()}`,
    mine: true,
  };
}

/** BAR-3, SCN-5: the Check form after a barcode, from the Open Food Facts product with the label filling its gaps, or from the label alone. */
export function draftFromLookup(code: string | undefined, product: ProductFacts | undefined, language: string, label: LabelValues = {}): MyFoodDraft {
  if (!product) {
    return { ...draftFor(label, language), barcode: code };
  }
  return {
    ...draftFor(fillGaps(product.per100g, label), language, 'OFF'),
    name: product.name,
    servingText: toInputText(product.servingG, language),
    allergens: product.allergens,
    barcode: code,
  };
}

/** UFD-4: the form for editing a saved food. */
export function draftFromMyFood(myFood: MyFood, language: string): MyFoodDraft {
  return {
    ...draftFor(myFood.per100g, language, myFood.source),
    name: myFood.name,
    servingText: toInputText(myFood.servingG, language),
    group: myFood.group,
    allergens: myFood.allergens,
    barcode: myFood.barcode,
  };
}
