import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Named, Nutrients, SuggestedDinner, TopUp } from '../api/mealTypes';
import { MacroLine } from '../meals/MacroLine';
import { localName } from '../meals/mealsText';
import { formatNumber } from '../ui/numbers';
import { dinnerEntries, topUpEntry, type DinnerAdding } from './useDinnerAdding';

/** DIN-3 to DIN-6a: one suggested dinner with its portion, carbs over, top-up and Other top-up. */
export function DinnerOption({ dinner, adding }: { dinner: SuggestedDinner; adding: DinnerAdding }) {
  const { t, i18n } = useTranslation();
  const [topUpIndex, setTopUpIndex] = useState(0);
  const topUp = dinner.topUps[topUpIndex];
  const whole = (value: number) => formatNumber(value, i18n.language, 0);
  return (
    <OptionCard
      item={dinner}
      portion={t('meals.servings', { value: formatNumber(dinner.servings, i18n.language, 2) })}
      nutrients={dinner.nutrients}
      added={adding.addedKey === dinner.id}
      disabled={adding.busy}
      onAdd={() => adding.add(dinner.id, dinnerEntries(dinner, topUp))}
      tag={dinner.carbsOver > 0 ? t('dinner.carbsOver', { grams: whole(dinner.carbsOver) }) : undefined}
    >
      {topUp && (
        <div className="flex items-center gap-2.5 rounded-control bg-tint px-2.5 py-2 text-[13px]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true" className="flex-none text-link">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span className="flex-1">
            {t('dinner.topUp', {
              grams: whole(topUp.grams),
              name: localName(topUp, i18n.language),
              kcal: whole(topUp.nutrients.kcal),
              protein: whole(topUp.nutrients.proteinG),
            })}
          </span>
          {dinner.topUps.length > 1 && (
            <button type="button" onClick={() => setTopUpIndex((topUpIndex + 1) % dinner.topUps.length)} className="min-h-11 shrink-0 px-1 text-[13px] font-semibold text-link">
              {t('dinner.otherTopUp')}
            </button>
          )}
        </div>
      )}
    </OptionCard>
  );
}

/** DIN-7: a top-up food alone, for a light dinner. */
export function LightOption({ food, adding }: { food: TopUp; adding: DinnerAdding }) {
  const { t, i18n } = useTranslation();
  return (
    <OptionCard
      item={food}
      portion={t('dinner.grams', { grams: formatNumber(food.grams, i18n.language, 0) })}
      nutrients={food.nutrients}
      added={adding.addedKey === food.foodId}
      disabled={adding.busy}
      onAdd={() => adding.add(food.foodId, [topUpEntry(food)])}
    />
  );
}

interface OptionCardProps {
  item: Named;
  portion: string;
  nutrients: Nutrients;
  added: boolean;
  disabled: boolean;
  onAdd: () => void;
  tag?: string;
  children?: ReactNode;
}

/** The mock-up's dinner card: portion, name, values and Add, with the top-up line under it. */
function OptionCard({ item, portion, nutrients, added, disabled, onAdd, tag, children }: OptionCardProps) {
  const { t, i18n } = useTranslation();
  const name = localName(item, i18n.language);
  return (
    <li className={`flex flex-col gap-2.5 rounded-card border-2 bg-surface px-4 py-3.5 ${added ? 'border-good' : 'border-transparent'}`}>
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted">
            {portion}
            {tag && <span className="text-carbs">{tag}</span>}
          </span>
          <h2 className="text-base leading-snug font-semibold">{name}</h2>
          <MacroLine nutrients={nutrients} />
        </div>
        <button
          type="button"
          aria-label={t('dinner.addLabel', { name })}
          disabled={disabled || added}
          onClick={onAdd}
          className={`min-h-11 shrink-0 rounded-pill px-4 text-sm font-semibold disabled:cursor-default ${added ? 'bg-good text-surface' : 'bg-accent text-accent-ink disabled:opacity-60'}`}
        >
          {added ? t('dinner.added') : t('dinner.add')}
        </button>
      </div>
      {children}
    </li>
  );
}
