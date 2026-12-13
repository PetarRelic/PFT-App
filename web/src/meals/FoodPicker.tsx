import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Food } from '../api/mealTypes';
import { formatNumber } from '../ui/numbers';
import { localName, otherName, SEARCH_MIN_LETTERS } from './mealsText';

interface FoodPickerProps {
  label: string;
  search: (query: string) => Promise<Food[]>;
  onPick: (food: Food) => void;
  /** Leaves out foods that may not be picked here, such as ones already chosen. */
  accept?: (food: Food) => boolean;
}

/** FOOD-6, UFD-3: type at least 2 letters, in Serbian or English, and pick a food; my foods come first, tagged Mine. */
export function FoodPicker({ label, search, onPick, accept = () => true }: FoodPickerProps) {
  const { t, i18n } = useTranslation();
  const id = useId();
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<Food[]>([]);
  const searching = query.trim().length >= SEARCH_MIN_LETTERS;

  useEffect(() => {
    if (!searching) {
      return;
    }
    let active = true;
    void search(query.trim())
      .then((foods) => active && setFound(foods))
      .catch(() => active && setFound([]));
    return () => {
      active = false;
    };
  }, [search, query, searching]);

  const shown = searching ? found.filter(accept) : [];

  function pick(food: Food) {
    onPick(food);
    setQuery('');
    setFound([]);
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-[15px] font-semibold">
        {label}
      </label>
      <input
        id={id}
        type="search"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t('meals.search.placeholder')}
        className="min-h-12 rounded-control border border-line bg-surface px-4 text-base"
      />
      {searching && shown.length === 0 && <p className="text-sm text-muted">{t('meals.search.none')}</p>}
      {shown.length > 0 && (
        <ul aria-label={t('meals.search.results')} className="flex flex-col gap-1.5">
          {shown.map((food) => (
            <li key={food.id}>
              <button type="button" onClick={() => pick(food)} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-control bg-surface px-4 py-2 text-left">
                <span className="flex flex-col">
                  <span className="flex items-center gap-2 text-[15px] font-semibold">
                    {localName(food, i18n.language)}
                    {food.mine && <span className="rounded-pill bg-tint px-2 py-0.5 text-[11px] font-bold tracking-wide text-link uppercase">{t('meals.search.mine')}</span>}
                  </span>
                  {otherName(food, i18n.language) && <span className="text-xs text-muted">{otherName(food, i18n.language)}</span>}
                </span>
                <span className="shrink-0 text-xs text-muted">{t('meals.search.per100g', { kcal: formatNumber(food.per100g.kcal, i18n.language, 0) })}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
