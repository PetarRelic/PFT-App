import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { MealSuggestions, MealType, SuggestedMeal } from '../api/mealTypes';
import { formatNumber } from '../ui/numbers';
import { MacroLine } from './MacroLine';
import { localName, otherName } from './mealsText';
import { withoutShown } from './shownSuggestions';

interface SuggestionListProps {
  suggestions: MealSuggestions;
  mealType: MealType;
  lowCarb: boolean;
  /** ORG-2b: the dinners already shown above this list. */
  shownIds?: string[];
  onOpen: (meal: SuggestedMeal) => void;
  onAdd: (meal: SuggestedMeal) => void;
}

/** SUG-4 to SUG-6: the top meals, Show all with Fits or over, and the no-match help. */
export function SuggestionList({ suggestions, mealType, lowCarb, shownIds = [], onOpen, onAdd }: SuggestionListProps) {
  const { t } = useTranslation();
  const [showAll, setShowAll] = useState(false);
  const { top, all } = withoutShown(suggestions, shownIds);
  const meals = suggestions.noMatch ? suggestions.closest : showAll ? all : top;
  const hasMore = !suggestions.noMatch && all.length > top.length;

  return (
    <section aria-label={t('meals.suggestions.label')} className="flex flex-col gap-2.5">
      {suggestions.noMatch && (
        <div className="flex flex-col gap-1 rounded-card bg-tint p-4 text-sm">
          <span className="font-semibold">{t('meals.suggestions.noMatch')}</span>
          {suggestions.closest.length > 0 && <span>{t('meals.suggestions.closest')}</span>}
          {suggestions.dislikesRemovedSome && <span>{t('meals.suggestions.tooStrict')}</span>}
        </div>
      )}
      {meals.map((meal) => (
        <SuggestionCard key={meal.id} meal={meal} mealType={mealType} lowCarb={lowCarb} onOpen={() => onOpen(meal)} onAdd={() => onAdd(meal)} />
      ))}
      {hasMore && (
        <button type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className="min-h-12 self-center rounded-pill px-5 text-sm font-semibold text-link">
          {showAll ? t('meals.suggestions.showTop') : t('meals.suggestions.showAll', { count: all.length })}
        </button>
      )}
    </section>
  );
}

interface SuggestionCardProps {
  meal: SuggestedMeal;
  mealType: MealType;
  lowCarb: boolean;
  onOpen: () => void;
  onAdd: () => void;
}

function SuggestionCard({ meal, mealType, lowCarb, onOpen, onAdd }: SuggestionCardProps) {
  const { t, i18n } = useTranslation();
  const name = localName(meal, i18n.language);
  const other = meal.origin === 'MY_MEAL' ? undefined : otherName(meal, i18n.language);
  const number = (value: number) => formatNumber(value, i18n.language, 0);
  return (
    <article className="flex items-center gap-3 rounded-card bg-surface py-3.5 pr-3.5 pl-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-control px-2 py-0.5 text-xs font-semibold ${meal.fits ? 'bg-good/15 text-ink' : 'bg-tint text-link'}`}>
            {meal.fits ? t('meals.suggestions.fits') : t('meals.suggestions.over', { kcal: number(meal.kcalOver) })}
          </span>
          {lowCarb && meal.carbsOver > 0 && <span className="text-xs font-semibold text-carbs">{t('meals.suggestions.carbsOver', { grams: number(meal.carbsOver) })}</span>}
          {meal.prepMinutes !== undefined && <span className="text-xs text-muted">{t('meals.minutes', { minutes: meal.prepMinutes })}</span>}
          {meal.origin === 'MY_MEAL' && <span className="text-xs font-semibold text-muted">{t('meals.mine')}</span>}
        </div>
        <button type="button" onClick={onOpen} className="min-h-12 text-left">
          <h3 className="text-base leading-snug font-semibold">{name}</h3>
          {other && <span className="text-[13px] text-muted">{other}</span>}
        </button>
        <MacroLine nutrients={meal.perServing} />
      </div>
      <button
        type="button"
        aria-label={t('meals.addTo', { name, meal: t(`meals.types.${mealType}`).toLocaleLowerCase(i18n.language) })}
        onClick={onAdd}
        className={`flex size-12 shrink-0 items-center justify-center rounded-pill ${meal.fits ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-ink'}`}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
          <path d="M12 5v14M5 12h14" />
        </svg>
      </button>
    </article>
  );
}
