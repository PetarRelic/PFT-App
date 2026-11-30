import { useTranslation } from 'react-i18next';
import type { MealDay } from '../api/mealTypes';
import { formatNumber } from '../ui/numbers';

const FULL = 100;

function percentOf(part: number, whole: number): number {
  return whole <= 0 ? 0 : Math.min(FULL, Math.max(0, (part / whole) * FULL));
}

/** UI-6, MEAL-6 to MEAL-8, MEAL-03c: kcal left, the eaten and planned bar, and the macros left. */
export function KcalCard({ day }: { day: MealDay }) {
  const { t, i18n } = useTranslation();
  const number = (value: number) => formatNumber(value, i18n.language, 0);
  const { planned, eaten, target } = day;
  const over = planned.kcalOver > 0;
  const eatenWidth = percentOf(eaten.kcal, target.kcal);
  const plannedWidth = Math.min(FULL - eatenWidth, percentOf(planned.kcal - eaten.kcal, target.kcal));
  const left = (targetValue: number, plannedValue: number) => number(Math.max(0, targetValue - plannedValue));

  return (
    <section aria-label={t('meals.card.label')} className="flex flex-col gap-2.5 rounded-card bg-ink p-5 text-bg">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="font-display text-3xl font-bold tracking-tight">
          {number(over ? planned.kcalOver : planned.kcalLeft)}{' '}
          <span className="text-base font-medium opacity-80">{over ? t('meals.card.over') : t('meals.card.left')}</span>
        </span>
        <span className="text-sm opacity-80">{t('meals.card.eatenPlanned', { eaten: number(eaten.kcal), planned: number(planned.kcal), target: number(target.kcal) })}</span>
      </div>
      <div className="flex h-2.5 overflow-hidden rounded-pill bg-bg/20" aria-hidden="true">
        <div className="bg-accent" style={{ width: `${eatenWidth}%` }} />
        <div className="bg-accent/50" style={{ width: `${plannedWidth}%` }} />
      </div>
      <span className="text-xs opacity-80">
        {t('meals.card.macrosLeft', {
          protein: left(target.proteinG, planned.proteinG),
          fat: left(target.fatG, planned.fatG),
          carbs: left(target.carbsG, planned.carbsG),
        })}
      </span>
      {planned.status && <span className="text-sm font-semibold">{t(`meals.status.${planned.status}`, { floor: number(target.floorKcal) })}</span>}
      {planned.proteinMissingG !== undefined && <span className="text-sm">{t('meals.status.LOW_PROTEIN', { grams: number(planned.proteinMissingG) })}</span>}
    </section>
  );
}
