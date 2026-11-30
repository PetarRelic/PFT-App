import { useTranslation } from 'react-i18next';
import { CheckIcon } from '../shell/icons';
import type { EntryChange, FoodEntry } from '../api/mealTypes';
import { amountText } from './amountText';
import { MacroLine } from './MacroLine';
import { localName, stepAmount } from './mealsText';

interface EntryListProps {
  entries: FoodEntry[];
  canEat: boolean;
  onChange: (entry: FoodEntry, change: EntryChange) => void;
  onRemove: (entry: FoodEntry) => void;
}

/** UI-6, MEAL-02c, MEAL-03a: what is in this meal, with Eaten, the amount and remove. */
export function EntryList({ entries, canEat, onChange, onRemove }: EntryListProps) {
  const { t, i18n } = useTranslation();
  if (entries.length === 0) {
    return null;
  }
  return (
    <ul aria-label={t('meals.entries')} className="flex flex-col gap-2">
      {entries.map((entry) => {
        const name = localName(entry, i18n.language);
        const change = (amount: number, eaten: boolean) => onChange(entry, { mealType: entry.mealType, amount, eaten });
        return (
          <li key={entry.id} className="flex flex-col gap-2 rounded-card border-2 border-line bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-[15px] font-semibold">{name}</span>
                <MacroLine nutrients={entry.nutrients} />
                {entry.allergenWarning && <span className="text-xs font-semibold text-link">{t('meals.allergenWarning')}</span>}
              </div>
              <button type="button" aria-label={t('meals.remove', { name })} onClick={() => onRemove(entry)} className="min-h-11 min-w-11 shrink-0 rounded-pill bg-surface-2 font-bold">
                ×
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 rounded-pill bg-surface-2 p-1">
                <button type="button" aria-label={t('meals.less', { name })} onClick={() => change(stepAmount(entry.kind, entry.amount, -1), entry.eaten)} className="min-h-11 min-w-11 rounded-pill bg-surface font-bold">
                  −
                </button>
                <span className="min-w-20 text-center text-sm font-semibold">{amountText(entry.kind, entry.amount, t, i18n.language)}</span>
                <button type="button" aria-label={t('meals.more', { name })} onClick={() => change(stepAmount(entry.kind, entry.amount, 1), entry.eaten)} className="min-h-11 min-w-11 rounded-pill bg-surface font-bold">
                  +
                </button>
              </div>
              <button
                type="button"
                aria-pressed={entry.eaten}
                disabled={!canEat && !entry.eaten}
                onClick={() => change(entry.amount, !entry.eaten)}
                className="motion-press inline-flex min-h-11 items-center gap-1.5 rounded-pill border-2 border-line px-4 text-sm font-semibold aria-pressed:border-good aria-pressed:text-good disabled:opacity-40"
              >
                {entry.eaten && <CheckIcon size={16} />}
                {entry.eaten ? t('meals.eaten') : t('meals.markEaten')}
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
