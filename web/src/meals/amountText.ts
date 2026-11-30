import type { TFunction } from 'i18next';
import type { EntryKind } from '../api/mealTypes';
import { formatNumber } from '../ui/numbers';

/** "1.5 servings" or "150 g". */
export function amountText(kind: EntryKind, amount: number, t: TFunction, language: string): string {
  const value = formatNumber(amount, language, 2);
  return kind === 'FOOD' ? `${value} ${t('common.g')}` : t('meals.servings', { value });
}
