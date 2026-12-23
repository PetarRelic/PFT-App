import type { MealDay, MealType } from '../api/mealTypes';
import type { DinnerApi } from '../dinner/dinnerApi';
import { DinnerToday } from '../dinner/DinnerToday';
import { MealsList } from './MealsList';
import { useLoaded } from './useLoaded';

interface TodayMealsProps {
  day: MealDay;
  dinnerApi: DinnerApi;
  onOpenMeals: (mealType?: MealType) => void;
  onAdded: () => void;
}

/** ORG-2a: today's meals when it is time for dinner. The dinner row opens once the suggestion is there. */
export function TodayMeals({ day, dinnerApi, onOpenMeals, onAdded }: TodayMealsProps) {
  const { state } = useLoaded(() => dinnerApi.getDinnerSuggestion(day.date), [dinnerApi, day]);
  const suggestion = state.status === 'ready' && !state.value.dinnerPlanned ? state.value : undefined;
  return (
    <MealsList
      day={day}
      onOpenMeals={onOpenMeals}
      dinner={suggestion && <DinnerToday api={dinnerApi} date={day.date} suggestion={suggestion} onAdded={onAdded} onSeeAll={() => onOpenMeals('DINNER')} />}
    />
  );
}
