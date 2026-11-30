import { useTranslation } from 'react-i18next';
import type { FilterSummary } from '../api/mealTypes';
import { localName } from './mealsText';

/** PRF-04j: one line on what the suggestions leave out. */
export function FilterLine({ filters }: { filters: FilterSummary }) {
  const { t, i18n } = useTranslation();
  const lower = (text: string) => text.toLocaleLowerCase(i18n.language);
  const names = (items: { nameSr: string; nameEn: string }[]) => items.map((item) => lower(localName(item, i18n.language))).join(', ');
  const parts: string[] = [];
  if (filters.dietType === 'VEGETARIAN') {
    parts.push(t('meals.filters.vegetarian'));
  }
  const left = [
    ...filters.allergies.map((allergen) => lower(t(`onboarding.food.${allergen}`))),
    ...filters.dislikedGroups.map((group) => lower(t(`onboarding.food.groups.${group}`))),
  ];
  if (left.length > 0 || filters.dislikedFoods.length > 0) {
    parts.push(t('meals.filters.no', { what: [...left, names(filters.dislikedFoods)].filter(Boolean).join(', ') }));
  }
  if (parts.length === 0) {
    return null;
  }
  const exceptions = filters.exceptions.length > 0 ? ` ${t('meals.filters.except', { what: names(filters.exceptions) })}` : '';
  return <p className="text-sm text-muted">{t('meals.filters.line', { what: parts.join(', ') + exceptions })}</p>;
}
