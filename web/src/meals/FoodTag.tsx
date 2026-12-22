import { useTranslation } from 'react-i18next';
import type { Food } from '../api/mealTypes';
import { Tag } from '../ui/Tag';

const AI_ESTIMATE_SOURCE = 'mine:ai_estimate';

/** UFD-3, AIL-11: marks one of my foods, or one whose values the AI estimated. */
export function FoodTag({ food }: { food: Food }) {
  const { t } = useTranslation();
  if (!food.mine) {
    return null;
  }
  return <Tag>{t(food.source === AI_ESTIMATE_SOURCE ? 'aiFood.aiEstimate' : 'meals.search.mine')}</Tag>;
}
