import { useTranslation } from 'react-i18next';
import { formatNumber } from '../ui/numbers';
import type { DinnerSuggestion } from '../api/mealTypes';
import type { DinnerApi } from './dinnerApi';
import { DinnerIdeas } from './DinnerIdeas';

interface DinnerTodayProps {
  api: DinnerApi;
  date: string;
  suggestion: DinnerSuggestion;
  onAdded: () => void;
  onSeeAll: () => void;
}

/** ORG-2a: the dinner row of Today, opened: what is left, up to three sized dinners and See all dinners. */
export function DinnerToday({ api, date, suggestion, onAdded, onSeeAll }: DinnerTodayProps) {
  const { t, i18n } = useTranslation();
  const { left } = suggestion;
  const whole = (value: number) => formatNumber(Math.max(0, value), i18n.language, 0);
  return (
    <div className="flex flex-col gap-3 rounded-card bg-tint p-3">
      <div className="flex flex-col px-1.5 pt-1">
        <h3 className="text-[15px] font-semibold">{t('dinner.today.title')}</h3>
        <span className="text-[13px] text-muted">{t('dinner.today.left', { kcal: whole(left.kcal), protein: whole(left.proteinG) })}</span>
      </div>
      <DinnerIdeas api={api} date={date} suggestion={suggestion} onAdded={onAdded} />
      <button type="button" onClick={onSeeAll} className="min-h-12 self-start px-1.5 text-sm font-semibold text-link">
        {t('dinner.seeAll')}
      </button>
    </div>
  );
}
