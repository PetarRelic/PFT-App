import { useTranslation } from 'react-i18next';
import type { MealDay } from '../api/mealTypes';
import { formatNumber } from '../ui/numbers';
import { calories } from './todayView';

const RADIUS = 58;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** HOME-01b, HOME-01c, A11Y-7: the calories ring with kcal left, and eaten against target for each macro. */
export function CaloriesCard({ day }: { day: MealDay }) {
  const { t, i18n } = useTranslation();
  const number = (value: number) => formatNumber(value, i18n.language, 0);
  const { share, left, over } = calories(day);
  const alt = over > 0
    ? t('today.calories.altOver', { eaten: number(day.eaten.kcal), target: number(day.target.kcal), over: number(over) })
    : t('today.calories.alt', { eaten: number(day.eaten.kcal), target: number(day.target.kcal), left: number(left) });

  return (
    <section aria-label={t('today.calories.label')} className="flex items-center gap-5 rounded-card bg-surface p-5">
      <div role="img" aria-label={alt} className="relative size-34 flex-none">
        <svg viewBox="0 0 136 136" className="size-full" aria-hidden="true">
          <circle cx="68" cy="68" r={RADIUS} fill="none" strokeWidth="14" className="stroke-surface-2" />
          {share > 0 && (
            <circle
              cx="68"
              cy="68"
              r={RADIUS}
              fill="none"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={`${(CIRCUMFERENCE * share).toFixed(1)} ${CIRCUMFERENCE.toFixed(1)}`}
              transform="rotate(-90 68 68)"
              className={`motion-ring ${over > 0 ? 'stroke-link' : 'stroke-accent'}`}
            />
          )}
        </svg>
        <div aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`font-display text-[32px] leading-none font-bold tracking-tight ${over > 0 ? 'text-link' : ''}`}>{number(over > 0 ? over : left)}</span>
          <span className="text-xs text-muted">{over > 0 ? t('today.calories.over') : t('today.calories.left')}</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-3">
        <MacroBar name={t('onboarding.summary.protein')} eaten={day.eaten.proteinG} target={day.target.proteinG} color="bg-protein" />
        <MacroBar name={t('onboarding.summary.fat')} eaten={day.eaten.fatG} target={day.target.fatG} color="bg-fat" />
        <MacroBar name={t('onboarding.summary.carbs')} eaten={day.eaten.carbsG} target={day.target.carbsG} color="bg-carbs" />
      </div>
    </section>
  );
}

function MacroBar({ name, eaten, target, color }: { name: string; eaten: number; target: number; color: string }) {
  const { t, i18n } = useTranslation();
  const number = (value: number) => formatNumber(value, i18n.language, 0);
  const shown = Math.round(Math.min(eaten, target));
  const share = target <= 0 ? 0 : shown / target;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between gap-2 text-[13px]">
        <span className="font-semibold">{name}</span>
        <span className="text-muted">{t('today.calories.grams', { eaten: number(eaten), target: number(target) })}</span>
      </div>
      <div role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={Math.round(target)} aria-valuenow={shown} className="h-2 overflow-hidden rounded-pill bg-surface-2">
        <div className={`motion-bar h-full w-full rounded-pill ${color}`} style={{ transform: `scaleX(${share})` }} />
      </div>
    </div>
  );
}
