import { useTranslation } from 'react-i18next';
import type { Nutrients } from '../api/mealTypes';
import { formatNumber } from '../ui/numbers';

/** kcal with protein, fat and carbs in their colours, as on the mock-up's cards. */
export function MacroLine({ nutrients }: { nutrients: Nutrients }) {
  const { t, i18n } = useTranslation();
  const whole = (value: number) => formatNumber(value, i18n.language, 0);
  return (
    <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-xs font-semibold">
      <span className="font-display text-[15px] font-bold">
        {whole(nutrients.kcal)} {t('common.kcal')}
      </span>
      <span className="text-protein">{t('meals.macro.protein', { value: whole(nutrients.proteinG) })}</span>
      <span className="text-fat">{t('meals.macro.fat', { value: whole(nutrients.fatG) })}</span>
      <span className="text-carbs">{t('meals.macro.carbs', { value: whole(nutrients.carbsG) })}</span>
    </span>
  );
}
