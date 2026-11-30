import { useTranslation } from 'react-i18next';
import { amountText } from './amountText';
import { stepAmount } from './mealsText';

/** DAY-2: servings from 0.5 to 2 in steps of 0.25. */
export function PortionStepper({ servings, onChange }: { servings: number; onChange: (servings: number) => void }) {
  const { t, i18n } = useTranslation();
  return (
    <div role="group" aria-label={t('meals.portion')} className="flex items-center justify-between gap-3 rounded-card bg-surface px-4 py-3">
      <span className="text-[15px] font-semibold">{t('meals.portion')}</span>
      <div className="flex items-center gap-1 rounded-pill bg-surface-2 p-1">
        <button type="button" aria-label={t('meals.lessPortion')} onClick={() => onChange(stepAmount('RECIPE', servings, -1))} className="min-h-11 min-w-11 rounded-pill bg-surface font-bold">
          −
        </button>
        <span className="min-w-24 text-center text-sm font-semibold">{amountText('RECIPE', servings, t, i18n.language)}</span>
        <button type="button" aria-label={t('meals.morePortion')} onClick={() => onChange(stepAmount('RECIPE', servings, 1))} className="min-h-11 min-w-11 rounded-pill bg-surface font-bold">
          +
        </button>
      </div>
    </div>
  );
}
