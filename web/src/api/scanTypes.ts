/** Types of the food scanning endpoints in contract/openapi.yaml (docs/specs/food-scanning.md). Keep in step with the contract. */
import type { Allergen } from './types';
import type { Food } from './mealTypes';

/** Values per 100 g (SCN-3, BAR-3). A missing field is unknown. */
export interface LabelValues {
  kcal?: number;
  proteinG?: number;
  fatG?: number;
  saturatedFatG?: number;
  carbsG?: number;
  sugarsG?: number;
  fiberG?: number;
  saltG?: number;
}

export type LabelField = keyof LabelValues;

/** UFD-1: the four values a my food must have. */
export type MyFoodValues = LabelValues & Required<Pick<LabelValues, 'kcal' | 'proteinG' | 'fatG' | 'carbsG'>>;

export type MyFoodSource = 'SCAN' | 'OFF' | 'MANUAL' | 'AI_ESTIMATE';

export type MyFoodGroup = Food['category'];

export interface MyFoodRequest {
  name: string;
  per100g: MyFoodValues;
  servingG?: number;
  barcode?: string;
  group: MyFoodGroup;
  allergens: Allergen[];
  source: MyFoodSource;
  /** UFD-2a: "The label says so" for values that don't add up. */
  confirmedOdd?: boolean;
}

export interface MyFood extends MyFoodRequest {
  id: string;
  /** my:<id>, used to log it and in my meals (UFD-3). */
  foodId: string;
}

/** BAR-3: what we keep of an Open Food Facts product. */
export interface ProductFacts {
  name: string;
  per100g: LabelValues;
  servingG?: number;
  allergens: Allergen[];
}

/** BAR-2: MINE has myFood; OFF has product and missing; NOT_FOUND has neither. */
export interface BarcodeLookup {
  result: 'MINE' | 'OFF' | 'NOT_FOUND';
  code: string;
  myFood?: MyFood;
  product?: ProductFacts;
  missing?: LabelField[];
}
