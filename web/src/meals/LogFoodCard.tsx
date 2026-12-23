import { useTranslation } from 'react-i18next';
import type { MealType } from '../api/mealTypes';
import { WaysToLogFood, type WaysToLogFoodProps } from './WaysToLogFood';

interface LogFoodCardProps extends WaysToLogFoodProps {
  /** ORG-3b: the meal chosen in the tabs below. */
  mealType: MealType;
}

/** ORG-3a: the ways to log a food, at the top of Food. */
export function LogFoodCard({ mealType, onDescribe, onScan, onSearch }: LogFoodCardProps) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="log-food-title" className="flex flex-col gap-3 rounded-card bg-surface px-5 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="log-food-title" className="font-display text-lg font-bold">
          {t('meals.log.title')}
        </h2>
        <span className="text-[13px] text-muted">{t('meals.log.goesTo', { meal: t(`meals.types.${mealType}`) })}</span>
      </div>
      <WaysToLogFood onDescribe={onDescribe} onScan={onScan} onSearch={onSearch} />
    </section>
  );
}
