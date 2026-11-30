import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MealDay } from '../api/mealTypes';
import { Button } from '../ui/Button';
import { formatNumber } from '../ui/numbers';

interface TodayMealsCardProps {
  loadDay: (date: string) => Promise<MealDay>;
  today: string;
  onOpen: () => void;
}

/** UI-9: eaten and planned kcal against the target, protein eaten, and Open meals. */
export function TodayMealsCard({ loadDay, today, onOpen }: TodayMealsCardProps) {
  const { t, i18n } = useTranslation();
  const [day, setDay] = useState<MealDay>();
  const number = (value: number) => formatNumber(value, i18n.language, 0);

  useEffect(() => {
    let active = true;
    void loadDay(today)
      .then((result) => active && setDay(result))
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [loadDay, today]);

  return (
    <section aria-label={t('meals.today.title')} className="flex flex-col gap-3 rounded-card bg-surface p-5">
      <h2 className="text-[15px] font-semibold">{t('meals.today.title')}</h2>
      {day && (
        <dl className="flex flex-col gap-1.5 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{t('meals.today.eaten')}</dt>
            <dd className="font-semibold">{t('meals.today.ofTarget', { value: number(day.eaten.kcal), target: number(day.target.kcal) })}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{t('meals.today.planned')}</dt>
            <dd className="font-semibold">{t('meals.today.kcal', { value: number(day.planned.kcal) })}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">{t('meals.today.protein')}</dt>
            <dd className="font-semibold text-protein">{t('meals.today.grams', { value: number(day.eaten.proteinG), target: number(day.target.proteinG) })}</dd>
          </div>
        </dl>
      )}
      <Button variant="secondary" onClick={onOpen} className="self-start">
        {t('meals.today.open')}
      </Button>
    </section>
  );
}
