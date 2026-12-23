import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Named, Nutrients, SuggestedDinner, TopUp } from '../api/mealTypes';
import { MacroLine } from '../meals/MacroLine';
import { localName } from '../meals/mealsText';
import { formatNumber } from '../ui/numbers';
import { dinnerEntries, topUpEntry, type DinnerAdding } from './useDinnerAdding';

interface DinnerOptionProps {
  dinner: SuggestedDinner;
  adding: DinnerAdding;
  canSwapTopUp: boolean;
}

/** DIN-3 to DIN-6a, ORG-2c: one suggested dinner with its portion, carbs over and top-up. */
export function DinnerOption({ dinner, adding, canSwapTopUp }: DinnerOptionProps) {
  const { t, i18n } = useTranslation();
  const [topUpIndex, setTopUpIndex] = useState(0);
  const topUp = dinner.topUps[topUpIndex];
  const whole = (value: number) => formatNumber(value, i18n.language, 0);
  return (
    <OptionCard
      item={dinner}
      portion={t('meals.servings', { value: formatNumber(dinner.servings, i18n.language, 2) })}
      nutrients={dinner.nutrients}
      disabled={adding.busy}
      onAdd={() => adding.add(dinnerEntries(dinner, topUp))}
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
          {canSwapTopUp && dinner.topUps.length > 1 && (
            <button type="button" onClick={() => setTopUpIndex((topUpIndex + 1) % dinner.topUps.length)} className="min-h-12 shrink-0 px-1 text-[13px] font-semibold text-link">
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
      disabled={adding.busy}
      onAdd={() => adding.add([topUpEntry(food)])}
    />
  );
}

interface OptionCardProps {
  item: Named;
  portion: string;
  nutrients: Nutrients;
  disabled: boolean;
  onAdd: () => void;
  tag?: string;
  children?: ReactNode;
}

/** The mock-up's dinner card: portion, name, values and Add, with the top-up line under it. */
function OptionCard({ item, portion, nutrients, disabled, onAdd, tag, children }: OptionCardProps) {
  const { t, i18n } = useTranslation();
  const name = localName(item, i18n.language);
  return (
    <li className="flex flex-col gap-2.5 rounded-card bg-surface px-4 py-3.5">
      <div className="flex items-start gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted">
            {portion}
            {tag && <span className="text-carbs">{tag}</span>}
          </span>
          <h3 className="text-base leading-snug font-semibold">{name}</h3>
          <MacroLine nutrients={nutrients} />
        </div>
        <button
          type="button"
          aria-label={t('dinner.addLabel', { name })}
          disabled={disabled}
          onClick={onAdd}
          className="min-h-12 shrink-0 rounded-pill bg-accent px-4 text-sm font-semibold text-accent-ink disabled:cursor-default disabled:opacity-60"
        >
          {t('dinner.add')}
        </button>
      </div>
      {children}
    </li>
  );
}
