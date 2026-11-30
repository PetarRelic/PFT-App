import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Food, MealType, MyMeal } from '../api/mealTypes';
import { Button } from '../ui/Button';
import { CheckboxList } from '../ui/fields';
import { parseDecimal, toInputText } from '../ui/numbers';
import { FoodPicker } from './FoodPicker';
import { MacroLine } from './MacroLine';
import type { MealsApi } from './mealsApi';
import { forGrams, GRAMS, localName, sum } from './mealsText';

const MEAL_TYPES: MealType[] = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'];
const DEFAULT_GRAMS = 100;
/** MEAL-09a. */
const MAX_NAME_LENGTH = 60;
const MAX_INGREDIENTS = 20;

interface Row {
  food: Food;
  gramsText: string;
}

interface MyMealEditorProps {
  api: Pick<MealsApi, 'searchFoods' | 'getFoods' | 'addMyMeal' | 'changeMyMeal'>;
  meal?: MyMeal;
  onDone: () => void;
  onCancel: () => void;
}

/** UI-8, MEAL-09a: a name, meal types and catalogue foods in grams for one serving, with live totals. */
export function MyMealEditor({ api, meal, onDone, onCancel }: MyMealEditorProps) {
  const { t, i18n } = useTranslation();
  const nameId = useId();
  const [name, setName] = useState(meal?.name ?? '');
  const [mealTypes, setMealTypes] = useState<MealType[]>(meal?.mealTypes ?? []);
  const [rows, setRows] = useState<Row[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!meal) {
      return;
    }
    let active = true;
    void api.getFoods(meal.ingredients.map((ingredient) => ingredient.id)).then((foods) => {
      if (active) {
        setRows(
          meal.ingredients.flatMap((ingredient) => {
            const food = foods.find((found) => found.id === ingredient.id);
            return food ? [{ food, gramsText: toInputText(ingredient.grams, i18n.language) }] : [];
          }),
        );
      }
    });
    return () => {
      active = false;
    };
  }, [api, meal, i18n.language]);

  const grams = rows.map((row) => parseDecimal(row.gramsText));
  const allGramsValid = grams.every((value) => value !== undefined && value >= GRAMS.min && value <= GRAMS.max);
  const valid = name.trim().length > 0 && name.trim().length <= MAX_NAME_LENGTH && mealTypes.length > 0 && rows.length > 0 && allGramsValid;
  const totals = sum(rows.map((row, index) => forGrams(row.food, grams[index] ?? 0)));

  function addFood(food: Food) {
    setRows([...rows, { food, gramsText: toInputText(food.unit?.grams ?? DEFAULT_GRAMS, i18n.language) }]);
  }

  async function save() {
    const request = {
      name: name.trim(),
      mealTypes,
      ingredients: rows.map((row, index) => ({ foodId: row.food.id, grams: grams[index] ?? 0 })),
    };
    try {
      await (meal ? api.changeMyMeal(meal.id, request) : api.addMyMeal(request));
      onDone();
    } catch {
      setFailed(true);
    }
  }

  return (
    <section className="flex flex-col gap-4" aria-labelledby="my-meal-editor-title">
      <h1 id="my-meal-editor-title" className="font-display text-3xl leading-tight font-bold tracking-tight">
        {meal ? t('meals.my.editTitle') : t('meals.my.new')}
      </h1>
      <div className="flex flex-col gap-2">
        <label htmlFor={nameId} className="text-[15px] font-semibold">
          {t('meals.my.name')}
        </label>
        <input
          id={nameId}
          value={name}
          maxLength={MAX_NAME_LENGTH}
          onChange={(event) => setName(event.target.value)}
          className="min-h-12 rounded-control border border-line bg-surface px-4 text-base outline-none focus-visible:border-accent"
        />
      </div>
      <CheckboxList legend={t('meals.my.mealTypes')} values={mealTypes} onChange={setMealTypes} choices={MEAL_TYPES.map((value) => ({ value, label: t(`meals.types.${value}`) }))} />
      {rows.length > 0 && (
        <ul aria-label={t('meals.my.ingredients')} className="flex flex-col gap-2">
          {rows.map((row, index) => {
            const foodName = localName(row.food, i18n.language);
            return (
              <li key={row.food.id} className="flex items-center justify-between gap-2 rounded-card bg-surface px-4 py-2.5">
                <span className="min-w-0 text-sm font-semibold">{foodName}</span>
                <span className="flex shrink-0 items-center gap-1.5">
                  <input
                    aria-label={t('meals.my.gramsOf', { name: foodName })}
                    inputMode="decimal"
                    value={row.gramsText}
                    onChange={(event) => setRows(rows.map((item, at) => (at === index ? { ...item, gramsText: event.target.value } : item)))}
                    className="h-11 w-20 rounded-control bg-surface-2 px-2 text-right font-semibold outline-none"
                  />
                  <span className="text-sm text-muted">{t('common.g')}</span>
                  <button type="button" aria-label={t('meals.remove', { name: foodName })} onClick={() => setRows(rows.filter((_, at) => at !== index))} className="min-h-11 min-w-11 rounded-pill bg-surface-2 font-bold">
                    ×
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {rows.length < MAX_INGREDIENTS && (
        <FoodPicker label={t('meals.my.addFood')} search={api.searchFoods} onPick={addFood} accept={(food) => !rows.some((row) => row.food.id === food.id)} />
      )}
      <div className="flex flex-col gap-1 rounded-card bg-surface p-4">
        <span className="text-xs font-semibold tracking-wider text-muted uppercase">{t('meals.my.perServing')}</span>
        <MacroLine nutrients={totals} />
      </div>
      {failed && <p className="text-sm font-semibold text-link">{t('common.unknownError')}</p>}
      <Button disabled={!valid} onClick={() => void save()}>
        {t('common.save')}
      </Button>
      <Button variant="secondary" onClick={onCancel}>
        {t('common.cancel')}
      </Button>
    </section>
  );
}
