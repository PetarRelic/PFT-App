import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { DinnerSuggestion, MealDay } from '../api/mealTypes';
import { LoadedCard } from '../today/LoadedCard';
import { useLoaded } from '../today/useLoaded';
import type { DinnerApi } from './dinnerApi';
import { DinnerIdeas } from './DinnerIdeas';

interface DinnerTabProps {
  api: DinnerApi;
  day: MealDay;
  /** The day changed, so its totals and the suggestion load again. */
  onAdded: () => void;
  /** ORG-2b: all other dinners, without the ones shown on top. */
  others: (shownIds: string[]) => ReactNode;
}

/** ORG-2b, ORG-2d: the best dinners for what is left, then all the others. */
export function DinnerTab({ api, day, onAdded, others }: DinnerTabProps) {
  const { t } = useTranslation();
  const loaded = useLoaded(() => api.getDinnerSuggestion(day.date), [api, day]);
  const [shownAnyway, setShownAnyway] = useState(false);
  const suggestion = loaded.state.status === 'ready' ? loaded.state.value : undefined;
  const open = suggestion !== undefined && (!suggestion.dinnerPlanned || shownAnyway);

  const added = () => {
    setShownAnyway(false);
    onAdded();
  };
  return (
    <>
      <section aria-labelledby="best-dinners-title" className="flex flex-col gap-3 rounded-card bg-tint p-3">
        <h2 id="best-dinners-title" className="px-1.5 pt-1 font-display text-lg font-bold">
          {t(day.date === day.today ? 'dinner.bestTonight' : 'dinner.bestDay')}
        </h2>
        <LoadedCard loaded={loaded.state} onRetry={loaded.retry} skeletonClass="h-72">
          {(value) => (open ? <DinnerIdeas api={api} date={day.date} suggestion={value} canSwapTopUp onAdded={added} /> : <Planned onShow={() => setShownAnyway(true)} />)}
        </LoadedCard>
      </section>
      {loaded.state.status !== 'loading' && (
        <>
          <h2 className="font-display text-lg font-bold">{t('dinner.others')}</h2>
          {others(open ? shownIds(suggestion) : [])}
        </>
      )}
    </>
  );
}

function Planned({ onShow }: { onShow: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-card bg-surface px-4 py-2">
      <span className="font-semibold">{t('dinner.planned')}</span>
      <button type="button" onClick={onShow} className="min-h-12 text-sm font-semibold text-link">
        {t('dinner.showAnyway')}
      </button>
    </div>
  );
}

function shownIds({ status, dinners }: DinnerSuggestion): string[] {
  return status === 'SUGGESTIONS' ? dinners.map((dinner) => dinner.id) : [];
}
