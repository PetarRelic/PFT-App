import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import type { MealType } from '../api/mealTypes';
import { DescribeIcon, ScanIcon, SearchIcon } from '../shell/icons';

interface LogFoodCardProps {
  /** ORG-3b: the meal chosen in the tabs below. */
  mealType: MealType;
  /** ORG-3d: missing without AI logging, and Describe with it. */
  onDescribe?: () => void;
  onScan: () => void;
  onSearch: () => void;
}

/** ORG-3a: the ways to log a food, side by side. */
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
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {onDescribe && <WayToLog Icon={DescribeIcon} text={t('meals.log.describe')} onClick={onDescribe} />}
        <WayToLog Icon={ScanIcon} text={t('meals.log.scan')} onClick={onScan} />
        <WayToLog Icon={SearchIcon} text={t('meals.log.search')} onClick={onSearch} />
      </div>
    </section>
  );
}

function WayToLog({ Icon, text, onClick }: { Icon: ComponentType; text: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="motion-press flex min-h-18 min-w-0 flex-col items-center justify-center gap-1.5 rounded-control bg-surface-2 px-1 py-2.5 text-sm font-semibold">
      <span className="text-link">
        <Icon />
      </span>
      {text}
    </button>
  );
}
