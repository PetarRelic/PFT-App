/** Types of the meals endpoints in contract/openapi.yaml (docs/specs/meals.md). Keep in step with the contract. */
import type { Allergen, DietType, FoodGroup } from './types';

export type MealType = 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';
export type DayKind = 'TRAINING' | 'REST';
/** DAY-1: RECIPE and MY_MEAL amounts are servings, FOOD amounts are grams. */
export type EntryKind = 'RECIPE' | 'MY_MEAL' | 'FOOD';
export type IntakeStatus = 'IN_WINDOW' | 'ROOM_LEFT' | 'OVER_TARGET' | 'UNDER_FLOOR';

/** Rounded to 0.1. Carbs are without fiber (FOOD-2). */
export interface Nutrients {
  kcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  fiberG: number;
}

export interface Macros {
  kcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
}

export interface Named {
  nameSr: string;
  nameEn: string;
}

export interface FoodName extends Named {
  id: string;
}

export interface HouseholdUnit extends Named {
  grams: number;
}

export interface Food extends FoodName {
  category: FoodGroup | 'GRAINS' | 'VEGETABLES' | 'FRUIT' | 'NUTS_SEEDS' | 'FATS_OILS' | 'SWEETS_SAUCES' | 'OTHER';
  per100g: Nutrients;
  allergens: Allergen[];
  unit?: HouseholdUnit;
  source: string;
  /** UFD-3: one of my foods. */
  mine?: boolean;
}

/** Grams in one serving. */
export interface IngredientAmount extends FoodName {
  grams: number;
}

export interface Recipe extends FoodName {
  mealTypes: MealType[];
  servings: number;
  prepMinutes: number;
  ingredients: IngredientAmount[];
  stepsSr: string[];
  stepsEn: string[];
  perServing: Nutrients;
  allergens: Allergen[];
}

export interface DayTarget {
  kcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  floorKcal: number;
  lowCarb: boolean;
}

/** MEAL-6 to MEAL-8: everything in the day, planned and eaten. */
export interface DayIntake extends Macros {
  status?: IntakeStatus;
  kcalLeft: number;
  kcalOver: number;
  proteinMissingG?: number;
}

export interface FoodEntry extends Named {
  id: string;
  date: string;
  mealType: MealType;
  kind: EntryKind;
  refId: string;
  amount: number;
  nutrients: Nutrients;
  eaten: boolean;
  allergenWarning: boolean;
}

/** PRF-04j. */
export interface FilterSummary {
  dietType: DietType;
  allergies: Allergen[];
  dislikedGroups: FoodGroup[];
  dislikedFoods: FoodName[];
  exceptions: FoodName[];
}

export interface MealDay {
  date: string;
  today: string;
  dayKind: DayKind;
  target: DayTarget;
  slots: MealType[];
  planned: DayIntake;
  eaten: Macros;
  entries: FoodEntry[];
  filledFromTemplate: boolean;
  hasTemplate: boolean;
  filters: FilterSummary;
}

export interface SuggestedMeal extends Named {
  id: string;
  origin: 'RECIPE' | 'MY_MEAL';
  perServing: Nutrients;
  allergens: Allergen[];
  prepMinutes?: number;
  fits: boolean;
  kcalOver: number;
  carbsOver: number;
}

export interface MealSuggestions {
  mealType: MealType;
  top: SuggestedMeal[];
  all: SuggestedMeal[];
  noMatch: boolean;
  closest: SuggestedMeal[];
  dislikesRemovedSome: boolean;
}

export interface EntryRequest {
  mealType: MealType;
  kind: EntryKind;
  refId: string;
  amount: number;
  eaten?: boolean;
}

export interface EntryChange {
  mealType: MealType;
  amount: number;
  eaten: boolean;
}

export interface MyMealRequest {
  name: string;
  mealTypes: MealType[];
  ingredients: { foodId: string; grams: number }[];
}

export interface MyMeal {
  id: string;
  name: string;
  mealTypes: MealType[];
  ingredients: IngredientAmount[];
  perServing: Nutrients;
  allergens: Allergen[];
}

export interface TemplateEntry extends Named {
  mealType: MealType;
  kind: EntryKind;
  refId: string;
  amount: number;
  nutrients: Nutrients;
}

export interface MealTemplate {
  dayKind: DayKind;
  entries: TemplateEntry[];
}

/** DIN-4, DIN-7, DIN-7a, DIN-8 (docs/specs/dinner-helper.md). */
export type DinnerStatus = 'SUGGESTIONS' | 'LIGHT' | 'AT_TARGET' | 'NOTHING_FITS';

/** DIN-1: today's targets minus every entry outside the dinner slot, rounded to 0.1. Can be below zero. */
export interface LeftForDinner {
  kcal: number;
  proteinG: number;
  carbsG: number;
}

/** DIN-6: a protein top-up food, added with kind FOOD in grams. */
export interface TopUp extends Named {
  foodId: string;
  grams: number;
  nutrients: Nutrients;
}

/** DIN-3 to DIN-6a: a dinner at its portion; topUps are the top-up and its alternatives, best first. */
export interface SuggestedDinner extends Named {
  kind: 'RECIPE' | 'MY_MEAL';
  id: string;
  servings: number;
  nutrients: Nutrients;
  carbsOver: number;
  topUps: TopUp[];
}

export interface DinnerSuggestion {
  status: DinnerStatus;
  /** DIN-9: the dinner slot already has an entry. */
  dinnerPlanned: boolean;
  lowCarb: boolean;
  left: LeftForDinner;
  dinners: SuggestedDinner[];
  /** DIN-7: top-up foods alone, when status is LIGHT. */
  light: TopUp[];
}
