/** Types of the AI food logging endpoints in contract/openapi.yaml (docs/specs/ai-food-logging.md). Keep in step with the contract. */
import type { Food, MealType, Nutrients } from './mealTypes';
import type { MyFoodGroup, MyFoodValues } from './scanTypes';
import type { Allergen } from './types';

/** AIL-5: the text gives the amount, or the AI worked it out. */
export type AmountSource = 'STATED' | 'ESTIMATED';

export interface AiDraftRequest {
  text: string;
  mealType: MealType;
  date: string;
  language: 'SR' | 'EN';
}

/** A food whose values per 100 g the AI estimated. */
export interface AiEstimate {
  name: string;
  per100g: MyFoodValues;
  group: MyFoodGroup;
  allergens: Allergen[];
  /** UFD-2a: only in a confirmation, for edited values that don't add up and are right all the same. */
  confirmedOdd?: boolean;
}

/** Has either food or estimate. */
export interface AiDraftRow {
  food?: Food;
  estimate?: AiEstimate;
  grams: number;
  amountSource: AmountSource;
  nutrients: Nutrients;
}

export interface AiDraft {
  mealType: MealType;
  date: string;
  rows: AiDraftRow[];
  total: Nutrients;
  /** AIL-13: foods left out because their numbers don't add up. */
  couldNotWorkOut: string[];
}

export interface ConfirmedRow {
  foodId?: string;
  estimate?: AiEstimate;
  grams: number;
  amountSource: AmountSource;
}

export interface AiDraftConfirmation extends AiDraftRequest {
  rows: ConfirmedRow[];
}
