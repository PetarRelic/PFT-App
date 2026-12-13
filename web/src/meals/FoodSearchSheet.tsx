import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Food, HouseholdUnit } from '../api/mealTypes';
import { Button } from '../ui/Button';
import { NumberField } from '../ui/fields';
import { formatNumber, parseDecimal, toInputText } from '../ui/numbers';
import { FoodPicker } from './FoodPicker';
import { MacroLine } from './MacroLine';
import { forGrams, GRAMS, localName } from './mealsText';
import { Sheet } from './Sheet';

const DEFAULT_GRAMS = 100;

interface FoodSearchSheetProps {
  search: (query: string) => Promise<Food[]>;
  canEat: boolean;
  onAdd: (food: Food, grams: number, eaten: boolean) => void;
  onClose: () => void;
  /** UI-14: opens Scan a food. */
  onScan?: () => void;
  /** UI-14: the food just scanned, chosen with one serving or 100 g. */
  initialFood?: Food;
}

/** UI-7, FOOD-6, MEAL-03b, UI-14: find or scan a single food and log it in grams or household units. */
export function FoodSearchSheet({ search, canEat, onAdd, onClose, onScan, initialFood }: FoodSearchSheetProps) {
  const { t, i18n } = useTranslation();
  const [food, setFood] = useState<Food | undefined>(initialFood);
  const [gramsText, setGramsText] = useState(() => (initialFood ? startingGrams(initialFood, i18n.language) : ''));
  const grams = parseDecimal(gramsText);
  const valid = grams !== undefined && grams >= GRAMS.min && grams <= GRAMS.max;

  function choose(picked: Food) {
    setFood(picked);
    setGramsText(startingGrams(picked, i18n.language));
  }

  return (
    <Sheet title={t('meals.logOther')} onClose={onClose}>
      {!food && onScan && (
        <Button variant="secondary" onClick={onScan}>
          {t('meals.search.scan')}
        </Button>
      )}
      {!food && <FoodPicker label={t('meals.search.label')} search={search} onPick={choose} />}
      {food && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-base font-semibold">{localName(food, i18n.language)}</span>
            <button type="button" onClick={() => setFood(undefined)} className="min-h-11 rounded-pill px-3 text-sm font-semibold text-link">
              {t('meals.search.change')}
            </button>
          </div>
          <NumberField label={t('meals.search.grams')} unit={t('common.g')} value={gramsText} onChange={setGramsText} error={gramsText && !valid ? t('meals.search.gramsRange') : undefined} />
          {food.unit && <UnitButtons unit={food.unit} onPick={(grams) => setGramsText(toInputText(grams, i18n.language))} />}
          {valid && <MacroLine nutrients={forGrams(food, grams)} />}
          <Button disabled={!valid} onClick={() => grams !== undefined && onAdd(food, grams, false)}>
            {t('meals.sheet.add')}
          </Button>
          <Button variant="secondary" disabled={!valid || !canEat} onClick={() => grams !== undefined && onAdd(food, grams, true)}>
            {t('meals.sheet.addEaten')}
          </Button>
        </div>
      )}
    </Sheet>
  );
}

/** FOOD-6, UI-14: one household unit or serving when the food has one, else 100 g. */
function startingGrams(food: Food, language: string): string {
  return toInputText(food.unit?.grams ?? DEFAULT_GRAMS, language);
}

/** FOOD-6: 1, 2 or 3 household units, such as eggs or slices. */
function UnitButtons({ unit, onPick }: { unit: HouseholdUnit; onPick: (grams: number) => void }) {
  const { t, i18n } = useTranslation();
  return (
    <div className="flex flex-wrap gap-2">
      {[1, 2, 3].map((count) => (
        <button key={count} type="button" onClick={() => onPick(count * unit.grams)} className="min-h-11 rounded-pill border-2 border-line bg-surface px-4 text-sm font-semibold">
          {count} × {localName(unit, i18n.language)} ({formatNumber(count * unit.grams, i18n.language, 0)} {t('common.g')})
        </button>
      ))}
    </div>
  );
}
