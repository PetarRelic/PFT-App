import type { MealSuggestions, SuggestedMeal } from '../api/mealTypes';
import { withoutShown } from './shownSuggestions';

const meals = (...ids: string[]) => ids.map((id) => ({ id }) as SuggestedMeal);
const ids = (list: SuggestedMeal[]) => list.map((meal) => meal.id);
const suggestions = { top: meals('a', 'b', 'c'), all: meals('a', 'b', 'c', 'd', 'e', 'f') } as MealSuggestions;

describe('ORG-2b: the other dinners', () => {
  it('leaves out the shown ones and fills the top up from the rest', () => {
    const { top, all } = withoutShown(suggestions, ['a', 'e']);

    expect(ids(top)).toEqual(['b', 'c', 'd']);
    expect(ids(all)).toEqual(['b', 'c', 'd', 'f']);
  });

  it('changes nothing when none are shown', () => {
    expect(withoutShown(suggestions, [])).toEqual({ top: suggestions.top, all: suggestions.all });
  });
});
