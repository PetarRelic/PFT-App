import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { MealDay, MealType } from '../api/mealTypes';
import { formatNumber } from '../ui/numbers';
import { calories, mealRows, type MealRow } from './todayView';

interface MealsListProps {
  day: MealDay;
  /** Opens Meals on today, on a slot's suggestions when one is given. */
  onOpenMeals: (mealType?: MealType) => void;
  /** PWA-5: offline, meals can't be changed. */
  readOnly?: boolean;
  /** ORG-2a: takes the place of the dinner row when it is time for dinner. */
  dinner?: ReactNode;
}

/** HOME-01e: one row per meal slot with its state and kcal; an empty slot can be picked from the kcal left. */
export function MealsList({ day, onOpenMeals, readOnly = false, dinner }: MealsListProps) {
  const { t, i18n } = useTranslation();
  const kcalLeft = calories(day).left;
  return (
    <section aria-labelledby="today-meals-title" className="flex flex-col gap-1 rounded-card bg-surface px-5 pt-4 pb-2">
      <div className="flex items-center justify-between gap-3 pb-1.5">
        <h2 id="today-meals-title" className="font-display text-lg font-bold">
          {t('today.meals.title')}
        </h2>
        {readOnly ? (
          <span className="text-sm text-muted">{t('offline.needsConnection')}</span>
        ) : (
          <button type="button" onClick={() => onOpenMeals(undefined)} className="min-h-12 text-sm font-semibold text-link">
            {t('today.meals.add')}
          </button>
        )}
      </div>
      <ul className="flex flex-col">
        {mealRows(day, i18n.language).map((row) =>
          row.mealType === 'DINNER' && dinner ? (
            <li key={row.mealType} aria-label={t('meals.types.DINNER')} className="-mx-2 border-t border-line py-2">
              {dinner}
            </li>
          ) : (
            <Row key={row.mealType} row={row} kcalLeft={kcalLeft} onPick={readOnly ? undefined : () => onOpenMeals(row.mealType)} />
          ),
        )}
      </ul>
    </section>
  );
}

const DOTS = { eaten: 'bg-good', planned: 'bg-accent', empty: 'bg-line' } as const;

function Row({ row, kcalLeft, onPick }: { row: MealRow; kcalLeft: number; onPick?: () => void }) {
  const { t, i18n } = useTranslation();
  const mealName = t(`meals.types.${row.mealType}`);
  return (
    <li aria-label={mealName} className="flex min-h-14 items-center gap-3 border-t border-line py-2">
      <span aria-hidden="true" className={`size-2.5 flex-none rounded-full ${DOTS[row.state]}`} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-xs text-muted">{`${mealName} · ${t(`today.meals.state.${row.state}`)}`}</span>
        {row.state === 'empty' ? (
          <span className="text-[15px] font-medium">{t('today.meals.pickFrom', { kcal: formatNumber(kcalLeft, i18n.language, 0) })}</span>
        ) : (
          row.names.map((name, index) => (
            <span key={`${name}-${index}`} className="truncate text-[15px] font-medium">
              {name}
            </span>
          ))
        )}
      </div>
      {row.state !== 'empty' && <span className="text-sm font-semibold whitespace-nowrap">{`${formatNumber(row.kcal, i18n.language, 0)} ${t('common.kcal')}`}</span>}
      {row.state === 'empty' && onPick && (
        <button type="button" aria-label={t('today.meals.pickLabel', { meal: mealName })} onClick={onPick} className="min-h-12 px-1 text-sm font-semibold text-link">
          {t('today.meals.pick')}
        </button>
      )}
    </li>
  );
}
