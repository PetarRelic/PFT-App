import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { DinnerSuggestion, LeftForDinner } from '../api/mealTypes';
import { LoadedCard } from '../today/LoadedCard';
import { useLoaded } from '../today/useLoaded';
import { formatNumber } from '../ui/numbers';
import { dayLabel } from '../workout/gymText';
import type { DinnerApi } from './dinnerApi';
import { DinnerOption, LightOption } from './DinnerOption';
import { useDinnerAdding, type DinnerAdding } from './useDinnerAdding';

interface DinnerSuggestionScreenProps {
  api: DinnerApi;
  date: string;
  onBack: () => void;
  /** DIN-10c: See all dinners opens the Meals dinner tab. */
  onSeeAll: () => void;
  /** DIN-9: a dinner was planned, so the day's totals change. */
  onAdded: () => void;
}

/** DIN-10c: what is left for dinner and up to 3 dinners, as in the approved mock-up "Dinner suggestion". */
export function DinnerSuggestionScreen({ api, date, onBack, onSeeAll, onAdded }: DinnerSuggestionScreenProps) {
  const { t, i18n } = useTranslation();
  const loaded = useLoaded(() => api.getDinnerSuggestion(date), [api, date]);
  const adding = useDinnerAdding(api, date, onAdded);

  return (
    <section className="flex flex-col gap-4" aria-labelledby="dinner-title">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} aria-label={t('common.back')} className="flex size-11 flex-none items-center justify-center rounded-pill border border-line bg-surface">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <div className="flex flex-col">
          <h1 id="dinner-title" tabIndex={-1} className="font-display text-2xl leading-tight font-bold tracking-tight focus:outline-none">
            {t('dinner.title')}
          </h1>
          <span className="text-[13px] text-muted">{dayLabel(date, i18n.language)}</span>
        </div>
      </div>
      <LoadedCard loaded={loaded.state} onRetry={loaded.retry} skeletonClass="h-72">
        {(suggestion) => <DinnerBody suggestion={suggestion} adding={adding} />}
      </LoadedCard>
      <div aria-live="polite" className="text-center text-sm font-semibold">
        {adding.addedKey && <p className="text-good">{t('dinner.addedNote')}</p>}
        {adding.failed && <p className="text-link">{t('dinner.addFailed')}</p>}
      </div>
      <button type="button" onClick={onSeeAll} className="min-h-13 rounded-pill border border-line bg-surface text-[15px] font-semibold">
        {t('dinner.seeAll')}
      </button>
    </section>
  );
}

function DinnerBody({ suggestion, adding }: { suggestion: DinnerSuggestion; adding: DinnerAdding }) {
  const { t } = useTranslation();
  const [showAnyway, setShowAnyway] = useState(false);
  const hidden = suggestion.dinnerPlanned && !showAnyway && adding.addedKey === undefined;
  return (
    <>
      <LeftBox left={suggestion.left} lowCarb={suggestion.lowCarb} />
      {hidden ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-card bg-surface px-4 py-3">
          <span className="font-semibold">{t('dinner.planned')}</span>
          <button type="button" onClick={() => setShowAnyway(true)} className="min-h-11 text-sm font-semibold text-link">
            {t('dinner.showAnyway')}
          </button>
        </div>
      ) : (
        <Options suggestion={suggestion} adding={adding} />
      )}
    </>
  );
}

/** DIN-4, DIN-7, DIN-7a, DIN-8. */
function Options({ suggestion, adding }: { suggestion: DinnerSuggestion; adding: DinnerAdding }) {
  const { t } = useTranslation();
  switch (suggestion.status) {
    case 'AT_TARGET':
      return <Note text={t('dinner.atTarget')} />;
    case 'NOTHING_FITS':
      return <Note text={t('dinner.nothingFits')} />;
    case 'LIGHT':
      return (
        <>
          <Note text={t('dinner.light')} />
          <ul aria-label={t('dinner.listLabel')} className="flex flex-col gap-3">
            {suggestion.light.map((food) => (
              <LightOption key={food.foodId} food={food} adding={adding} />
            ))}
          </ul>
        </>
      );
    case 'SUGGESTIONS':
      return (
        <>
          <p className="text-[13px] text-muted">{t('dinner.bestThree')}</p>
          <ul aria-label={t('dinner.listLabel')} className="flex flex-col gap-3">
            {suggestion.dinners.map((dinner) => (
              <DinnerOption key={dinner.id} dinner={dinner} adding={adding} />
            ))}
          </ul>
        </>
      );
  }
}

function Note({ text }: { text: string }) {
  return <p className="rounded-card bg-tint px-4 py-3 text-sm font-semibold">{text}</p>;
}

/** DIN-1: the dark box of the mock-up with kcal, protein and carbs left. */
function LeftBox({ left, lowCarb }: { left: LeftForDinner; lowCarb: boolean }) {
  const { t, i18n } = useTranslation();
  const whole = (value: number) => formatNumber(Math.max(0, value), i18n.language, 0);
  const values = [
    { value: whole(left.kcal), label: t('dinner.kcal') },
    { value: t('dinner.grams', { grams: whole(left.proteinG) }), label: t('dinner.protein') },
    { value: t('dinner.grams', { grams: whole(left.carbsG) }), label: lowCarb ? t('dinner.carbsLowCarb') : t('dinner.carbs') },
  ];
  return (
    <section aria-label={t('dinner.leftLabel')} className="flex flex-col gap-2.5 rounded-card bg-ink px-4.5 py-4 text-bg">
      <span className="text-[13px] opacity-80">{t('dinner.leftLabel')}</span>
      <div className="grid grid-cols-3 gap-2">
        {values.map(({ value, label }) => (
          <div key={label} className="flex flex-col">
            <span className="font-display text-[28px] font-bold">{value}</span>
            <span className="text-xs opacity-80">{label}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
