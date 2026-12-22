import type { PftApi } from '../api/apiClient';

/** The API calls the Meals tab uses. */
export type MealsApi = Pick<
  PftApi,
  | 'searchFoods'
  | 'getFoods'
  | 'getRecipe'
  | 'getMealDay'
  | 'getMealSuggestions'
  | 'getDinnerSuggestion'
  | 'addFoodEntry'
  | 'changeFoodEntry'
  | 'deleteFoodEntry'
  | 'listMyMeals'
  | 'addMyMeal'
  | 'changeMyMeal'
  | 'deleteMyMeal'
  | 'listMealTemplates'
  | 'saveMealTemplate'
  | 'deleteMealTemplate'
  | 'listMyFoods'
  | 'addMyFood'
  | 'changeMyFood'
  | 'deleteMyFood'
  | 'lookUpBarcode'
  | 'parseLabel'
  | 'draftMealFromText'
  | 'confirmMealDraft'
>;

/** Food search and lookup by id, for the disliked foods (PRF-04e) and the my meal editor (MEAL-09a). */
export type FoodLookup = Pick<PftApi, 'searchFoods' | 'getFoods'>;
