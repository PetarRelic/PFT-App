import { useTranslation } from 'react-i18next';
import type { DinnerSuggestion } from '../api/mealTypes';
import { useLoaded } from '../today/useLoaded';
import { formatNumber } from '../ui/numbers';
import type { DinnerApi } from './dinnerApi';
import { DinnerOption, LightOption } from './DinnerOption';
import { useDinnerAdding } from './useDinnerAdding';

interface DinnerCardProps {
  api: DinnerApi;
  date: string;
  /** DIN-10c: See more dinners. */
  onOpen: () => void;
  /** DIN-9: the dinner was planned, so Today loads its meals again. */
  onAdded: () => void;
}

/**
 * DIN-10a: the short form of the Dinner suggestion on Today: what is left and the best dinner with Add. It shows only
 * when it has something to offer; while loading or after a failure it stays away, as it is a nice-to-have.
 */
export function DinnerCard({ api, date, onOpen, onAdded }: DinnerCardProps) {
  const { t, i18n } = useTranslation();
  const loaded = useLoaded(() => api.getDinnerSuggestion(date), [api, date]);
  const adding = useDinnerAdding(api, date, onAdded);
  if (loaded.state.status !== 'ready' || !hasOffer(loaded.state.value)) {
    return null;
  }
  const { left, dinners, light } = loaded.state.value;
  const whole = (value: number) => formatNumber(Math.max(0, value), i18n.language, 0);
  const firstDinner = dinners[0];
  const firstLight = light[0];
  return (
    <section aria-labelledby="dinner-card-title" className="flex flex-col gap-3 rounded-card bg-surface-2 p-4">
      <div className="flex flex-col">
        <h2 id="dinner-card-title" className="font-display text-lg font-bold">
          {t('dinner.title')}
        </h2>
        <span className="text-sm text-muted">{t('dinner.card.left', { kcal: whole(left.kcal), protein: whole(left.proteinG) })}</span>
      </div>
      <ul className="flex flex-col">
        {firstDinner && <DinnerOption dinner={firstDinner} adding={adding} />}
        {!firstDinner && firstLight && <LightOption food={firstLight} adding={adding} />}
      </ul>
      {adding.failed && <p className="text-sm font-semibold text-link">{t('dinner.addFailed')}</p>}
      <button type="button" onClick={onOpen} className="min-h-11 self-start text-sm font-semibold text-link">
        {t('dinner.card.more')}
      </button>
    </section>
  );
}

/** DIN-10a: the card is for suggestions and light dinners, while the dinner slot is empty. */
function hasOffer(suggestion: DinnerSuggestion): boolean {
  const offers = suggestion.status === 'SUGGESTIONS' || suggestion.status === 'LIGHT';
  return offers && !suggestion.dinnerPlanned;
}
