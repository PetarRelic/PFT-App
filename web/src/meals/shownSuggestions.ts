import type { MealSuggestions, SuggestedMeal } from '../api/mealTypes';

export interface ShownSuggestions {
  /** SUG-4: the first few, as many as the API's top. */
  top: SuggestedMeal[];
  all: SuggestedMeal[];
}

/** ORG-2b: the suggestions without those already shown above, with the top filled up again from the rest. */
export function withoutShown({ top, all }: MealSuggestions, shownIds: string[]): ShownSuggestions {
  const others = (meals: SuggestedMeal[]) => meals.filter((meal) => !shownIds.includes(meal.id));
  const otherTop = others(top);
  const topIds = otherTop.map((meal) => meal.id);
  const rest = others(all).filter((meal) => !topIds.includes(meal.id));
  return { top: [...otherTop, ...rest].slice(0, top.length), all: others(all) };
}
