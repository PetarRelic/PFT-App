import { useTranslation } from 'react-i18next';
import type { DinnerSuggestion } from '../api/mealTypes';
import type { DinnerApi } from './dinnerApi';
import { DinnerOption, LightOption } from './DinnerOption';
import { useDinnerAdding } from './useDinnerAdding';

interface DinnerIdeasProps {
  api: DinnerApi;
  date: string;
  suggestion: DinnerSuggestion;
  /** ORG-2c: Other top-up is on the Dinner tab only. */
  canSwapTopUp?: boolean;
  onAdded: () => void;
}

/** ORG-2: the one dinner list, the same on Today and on the Dinner tab: DIN-4, DIN-7, DIN-7a and DIN-8. */
export function DinnerIdeas({ api, date, suggestion, canSwapTopUp = false, onAdded }: DinnerIdeasProps) {
  const { t } = useTranslation();
  const adding = useDinnerAdding(api, date, suggestion, onAdded);
  const { status, dinners, light } = suggestion;

  if (status === 'AT_TARGET' || status === 'NOTHING_FITS') {
    return <p className="text-sm font-semibold">{t(status === 'AT_TARGET' ? 'dinner.atTarget' : 'dinner.nothingFits')}</p>;
  }
  return (
    <>
      {status === 'LIGHT' && <p className="text-sm font-semibold">{t('dinner.light')}</p>}
      <ul aria-label={t('dinner.listLabel')} className="flex flex-col gap-2.5">
        {status === 'LIGHT'
          ? light.map((food) => <LightOption key={food.foodId} food={food} adding={adding} />)
          : dinners.map((dinner) => <DinnerOption key={dinner.id} dinner={dinner} adding={adding} canSwapTopUp={canSwapTopUp} />)}
      </ul>
      {adding.failed && (
        <p role="alert" className="text-sm font-semibold text-link">
          {t('dinner.addFailed')}
        </p>
      )}
    </>
  );
}
